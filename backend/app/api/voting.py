"""Voting endpoints and WebSocket handler for stakeholder review."""

import asyncio
import json
from datetime import datetime
from typing import List, Dict, Any, Optional

from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect

from pydantic import BaseModel, Field

from app.db.mongodb import get_database
from app.schemas.session import SessionStatus
from app.schemas.vote import (
    StakeholderVote,
    StakeholderVoteDocument,
    AgentEvent,
    VotingStatus,
)
from app.agents.stakeholders import run_stakeholder_voting, detect_conflicts, STAKEHOLDER_INFO
from app.agents.synthesis_agent import generate_final_decision


class StartReviewRequest(BaseModel):
    """Request body for starting a review with optional human context."""
    human_context: Optional[Dict[str, str]] = Field(
        None,
        description="Optional context to inject per agent. Keys: 'all' for global, or agent_id for specific agent."
    )


class HumanInterventionRequest(BaseModel):
    """Request body for human intervention/context injection."""
    agent_id: Optional[str] = Field(None, description="Specific agent to target, or None for all")
    context: str = Field(..., description="Context to inject into the agent's analysis")
    intervention_type: str = Field("context", description="Type: context, override, or clarification")

router = APIRouter()

# Store active WebSocket connections per session
active_connections: Dict[str, List[WebSocket]] = {}


class ConnectionManager:
    """Manage WebSocket connections per session."""

    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, session_id: str):
        await websocket.accept()
        if session_id not in self.active_connections:
            self.active_connections[session_id] = []
        self.active_connections[session_id].append(websocket)

    def disconnect(self, websocket: WebSocket, session_id: str):
        if session_id in self.active_connections:
            if websocket in self.active_connections[session_id]:
                self.active_connections[session_id].remove(websocket)
            if not self.active_connections[session_id]:
                del self.active_connections[session_id]

    async def broadcast(self, session_id: str, message: dict):
        if session_id in self.active_connections:
            disconnected = []
            for connection in self.active_connections[session_id]:
                try:
                    await connection.send_json(message)
                except Exception:
                    disconnected.append(connection)
            # Clean up disconnected
            for conn in disconnected:
                self.disconnect(conn, session_id)


manager = ConnectionManager()


@router.websocket("/{session_id}/stream")
async def websocket_endpoint(websocket: WebSocket, session_id: str):
    """WebSocket endpoint for streaming agent events."""
    await manager.connect(websocket, session_id)
    try:
        while True:
            # Keep connection alive, wait for messages
            data = await websocket.receive_text()
            # Echo back or handle commands if needed
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        manager.disconnect(websocket, session_id)


async def broadcast_agent_event(event: AgentEvent):
    """Broadcast an agent event to all connected clients."""
    event_data = {
        "agent_id": event.agent_id,
        "agent_name": event.agent_name,
        "agent_role": event.agent_role,
        "event_type": event.event_type.value,
        "content": event.content,
        "timestamp": event.timestamp.isoformat(),
        "completion": event.completion,
        "progress": event.progress,
    }

    # Include reasoning if present
    if event.reasoning:
        event_data["reasoning"] = {
            "step": event.reasoning.step,
            "observation": event.reasoning.observation,
            "assessment": event.reasoning.assessment,
            "sentiment": event.reasoning.sentiment,
        }

    await manager.broadcast(
        event.session_id,
        {
            "type": "agent_event",
            "data": event_data,
        },
    )

    # Also store event in MongoDB for replay
    db = get_database()
    event_doc = {
        "session_id": event.session_id,
        "agent_id": event.agent_id,
        "agent_name": event.agent_name,
        "agent_role": event.agent_role,
        "event_type": event.event_type.value,
        "content": event.content,
        "timestamp": event.timestamp,
        "completion": event.completion,
        "progress": event.progress,
    }
    if event.reasoning:
        event_doc["reasoning"] = event.reasoning.model_dump()

    await db.agent_events.insert_one(event_doc)


async def _run_voting_task(session_id: str, session_doc: dict, human_context: dict = None):
    """Background task to run stakeholder voting."""
    db = get_database()

    try:
        # Extract context
        location = session_doc.get("target_location", {})
        site = session_doc.get("site_details", {})

        # Get research data
        research_doc = await db.research_data.find_one({"session_id": session_id})
        if not research_doc:
            raise ValueError("Research not completed for this session")

        # Format context for agents
        target_location = f"{location.get('address', 'Unknown')}, {location.get('city', '')}, {location.get('state', '')}"

        site_details = json.dumps({
            "square_footage": site.get("square_footage"),
            "parking_spaces": site.get("parking_spaces"),
            "lease_rate_sqft": site.get("lease_rate_sqft"),
            "additional_context": session_doc.get("additional_context", ""),
        }, indent=2)

        # Simplify research data for context
        research_doc.pop("_id", None)
        research_data = json.dumps(research_doc, indent=2, default=str)

        # Run all stakeholders in parallel
        votes = await run_stakeholder_voting(
            session_id=session_id,
            target_location=target_location,
            site_details=site_details,
            research_data=research_data,
            human_context=human_context,
            on_event=broadcast_agent_event,
        )

        # Store votes in MongoDB
        now = datetime.utcnow()
        for vote in votes:
            vote_doc = {
                "session_id": session_id,
                "stakeholder_name": vote.stakeholder_name,
                "stakeholder_role": vote.stakeholder_role,
                "agent_id": vote.agent_id,
                "round": 1,
                "vote": vote.vote.value,
                "score": vote.score,
                "confidence": vote.confidence,
                "summary": vote.summary,
                "key_strengths": vote.key_strengths,
                "key_concerns": [c.model_dump() if hasattr(c, 'model_dump') else c for c in vote.key_concerns],
                "requirements": [r.model_dump() if hasattr(r, 'model_dump') else r for r in vote.requirements],
                "recommendation": vote.recommendation,
                "created_at": now,
                "overridden": False,
            }
            await db.stakeholder_votes.replace_one(
                {"session_id": session_id, "agent_id": vote.agent_id, "round": 1},
                vote_doc,
                upsert=True,
            )

        # Check for conflicts
        conflicts_detected = detect_conflicts(votes)

        # Update session status
        await db.sessions.update_one(
            {"session_id": session_id},
            {
                "$set": {
                    "status": SessionStatus.REVIEWING.value,
                    "updated_at": now,
                    "pipeline.voting_completed_at": now,
                    "pipeline.current_stage": "voting_complete",
                    "pipeline.conflicts_detected": conflicts_detected,
                }
            },
        )

        # Broadcast completion
        await manager.broadcast(session_id, {
            "type": "voting_complete",
            "data": {
                "votes": [
                    {
                        "agent_id": v.agent_id,
                        "vote": v.vote.value,
                        "score": v.score,
                    }
                    for v in votes
                ],
                "conflicts_detected": conflicts_detected,
            },
        })

    except Exception as e:
        print(f"Voting failed for session {session_id}: {e}")
        import traceback
        traceback.print_exc()

        await db.sessions.update_one(
            {"session_id": session_id},
            {
                "$set": {
                    "pipeline.current_stage": "voting_failed",
                    "pipeline.voting_error": str(e),
                }
            },
        )

        # Broadcast error
        await manager.broadcast(session_id, {
            "type": "voting_error",
            "data": {"error": str(e)},
        })


@router.post("/{session_id}/start-review")
async def start_review(session_id: str, request: StartReviewRequest = None):
    """Start the stakeholder review phase with optional human context."""
    db = get_database()

    # Get session
    doc = await db.sessions.find_one({"session_id": session_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Session not found")

    # Check if research is complete
    research = await db.research_data.find_one({"session_id": session_id})
    if not research:
        raise HTTPException(
            status_code=400,
            detail="Research must be completed before starting review"
        )

    # Check if voting already done
    existing_votes = await db.stakeholder_votes.count_documents({"session_id": session_id})
    if existing_votes > 0:
        return {
            "status": "already_completed",
            "message": "Voting already completed for this session",
            "session_id": session_id,
        }

    # Extract human context if provided
    human_context = request.human_context if request else None

    # Store human context in session if provided
    if human_context:
        await db.sessions.update_one(
            {"session_id": session_id},
            {"$set": {"human_context_injection": human_context}}
        )

    # Update session status
    await db.sessions.update_one(
        {"session_id": session_id},
        {
            "$set": {
                "status": SessionStatus.REVIEWING.value,
                "updated_at": datetime.utcnow(),
                "pipeline.current_stage": "voting",
            }
        },
    )

    # Start voting in background with human context
    asyncio.create_task(_run_voting_task(session_id, doc, human_context))

    return {
        "status": "started",
        "message": "Stakeholder review started",
        "session_id": session_id,
        "stakeholders": list(STAKEHOLDER_INFO.keys()),
        "human_context_applied": human_context is not None,
    }


@router.get("/{session_id}/votes", response_model=VotingStatus)
async def get_votes(session_id: str):
    """Get voting status and results for a session."""
    db = get_database()

    # Check session exists
    session_doc = await db.sessions.find_one({"session_id": session_id})
    if not session_doc:
        raise HTTPException(status_code=404, detail="Session not found")

    # Get votes
    votes_cursor = db.stakeholder_votes.find({"session_id": session_id, "round": 1})
    votes = []
    async for vote_doc in votes_cursor:
        votes.append(StakeholderVote(
            stakeholder_name=vote_doc["stakeholder_name"],
            stakeholder_role=vote_doc["stakeholder_role"],
            agent_id=vote_doc["agent_id"],
            vote=vote_doc["vote"],
            score=vote_doc["score"],
            confidence=vote_doc["confidence"],
            summary=vote_doc["summary"],
            key_strengths=vote_doc.get("key_strengths", []),
            key_concerns=vote_doc.get("key_concerns", []),
            requirements=vote_doc.get("requirements", []),
            recommendation=vote_doc.get("recommendation", ""),
        ))

    # Determine status
    pipeline = session_doc.get("pipeline", {})
    current_stage = pipeline.get("current_stage", "")

    if current_stage == "voting":
        status = "in_progress"
    elif current_stage == "voting_failed":
        status = "failed"
    elif len(votes) == 4:
        status = "completed"
    elif len(votes) > 0:
        status = "in_progress"
    else:
        status = "pending"

    return VotingStatus(
        session_id=session_id,
        status=status,
        votes=votes,
        conflicts_detected=pipeline.get("conflicts_detected", False),
        error=pipeline.get("voting_error"),
    )


@router.get("/{session_id}/stakeholders")
async def get_stakeholders():
    """Get stakeholder information."""
    return {
        "stakeholders": [
            {
                "agent_id": agent_id,
                "name": info["name"],
                "role": info["role"],
                "color": info["color"],
                "avatar": info["avatar"],
            }
            for agent_id, info in STAKEHOLDER_INFO.items()
        ]
    }


@router.post("/{session_id}/generate-decision")
async def generate_decision(session_id: str):
    """Generate the final GO/NO-GO decision based on stakeholder votes."""
    db = get_database()

    # Check session exists
    session_doc = await db.sessions.find_one({"session_id": session_id})
    if not session_doc:
        raise HTTPException(status_code=404, detail="Session not found")

    # Check if votes exist
    votes_cursor = db.stakeholder_votes.find({"session_id": session_id, "round": 1})
    votes = []
    async for vote_doc in votes_cursor:
        votes.append(StakeholderVote(
            stakeholder_name=vote_doc["stakeholder_name"],
            stakeholder_role=vote_doc["stakeholder_role"],
            agent_id=vote_doc["agent_id"],
            vote=vote_doc["vote"],
            score=vote_doc["score"],
            confidence=vote_doc["confidence"],
            summary=vote_doc["summary"],
            key_strengths=vote_doc.get("key_strengths", []),
            key_concerns=vote_doc.get("key_concerns", []),
            requirements=vote_doc.get("requirements", []),
            recommendation=vote_doc.get("recommendation", ""),
        ))

    if len(votes) < 4:
        raise HTTPException(
            status_code=400,
            detail="All stakeholders must vote before generating decision"
        )

    # Check if decision already exists
    if session_doc.get("final_decision"):
        return {
            "status": "already_completed",
            "decision": session_doc["final_decision"],
        }

    # Update status to generating
    await db.sessions.update_one(
        {"session_id": session_id},
        {
            "$set": {
                "pipeline.current_stage": "generating_decision",
                "updated_at": datetime.utcnow(),
            }
        },
    )

    # Broadcast that decision generation started
    await manager.broadcast(session_id, {
        "type": "decision_started",
        "data": {"message": "Generating final decision..."},
    })

    # Extract location context
    location = session_doc.get("target_location", {})
    site = session_doc.get("site_details", {})

    target_location = f"{location.get('address', 'Unknown')}, {location.get('city', '')}, {location.get('state', '')}"
    site_details = f"Square footage: {site.get('square_footage')}, Parking: {site.get('parking_spaces')}, Lease rate: ${site.get('lease_rate_sqft')}/sqft"

    try:
        # Generate the final decision
        decision = await generate_final_decision(
            votes=votes,
            target_location=target_location,
            site_details=site_details,
        )

        # Store decision in session
        now = datetime.utcnow()
        await db.sessions.update_one(
            {"session_id": session_id},
            {
                "$set": {
                    "status": SessionStatus.DECIDED.value,
                    "updated_at": now,
                    "final_decision": decision,
                    "pipeline.decision_completed_at": now,
                    "pipeline.current_stage": "decision_complete",
                }
            },
        )

        # Broadcast decision complete
        await manager.broadcast(session_id, {
            "type": "decision_complete",
            "data": decision,
        })

        return {
            "status": "completed",
            "decision": decision,
        }

    except Exception as e:
        print(f"Decision generation failed for session {session_id}: {e}")
        import traceback
        traceback.print_exc()

        await db.sessions.update_one(
            {"session_id": session_id},
            {
                "$set": {
                    "pipeline.current_stage": "decision_failed",
                    "pipeline.decision_error": str(e),
                }
            },
        )

        # Broadcast error
        await manager.broadcast(session_id, {
            "type": "decision_error",
            "data": {"error": str(e)},
        })

        raise HTTPException(status_code=500, detail=f"Failed to generate decision: {e}")


@router.get("/{session_id}/decision")
async def get_decision(session_id: str):
    """Get the final decision for a session."""
    db = get_database()

    session_doc = await db.sessions.find_one({"session_id": session_id})
    if not session_doc:
        raise HTTPException(status_code=404, detail="Session not found")

    final_decision = session_doc.get("final_decision")

    if not final_decision:
        pipeline = session_doc.get("pipeline", {})
        current_stage = pipeline.get("current_stage", "")

        if current_stage == "generating_decision":
            return {"status": "in_progress", "decision": None}
        elif current_stage == "decision_failed":
            return {
                "status": "failed",
                "decision": None,
                "error": pipeline.get("decision_error"),
            }
        else:
            return {"status": "pending", "decision": None}

    return {
        "status": "completed",
        "decision": final_decision,
    }
