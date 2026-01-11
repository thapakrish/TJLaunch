"""Session CRUD endpoints."""

import uuid
import json
import asyncio
from datetime import datetime
from typing import Optional, AsyncGenerator

from fastapi import APIRouter, HTTPException, BackgroundTasks
from fastapi.responses import StreamingResponse

from app.db.mongodb import get_database
from app.schemas.session import (
    SessionCreate,
    SessionResponse,
    SessionDetail,
    SessionListResponse,
    SessionStatus,
    TargetLocation,
    SiteDetails,
    PipelineState,
    FinalDecision,
)
from app.schemas.research import ResearchData, ResearchResponse
from app.agents.research_agent import run_research

router = APIRouter()


def parse_address(address: str) -> TargetLocation:
    """Parse address string into components."""
    # Simple parsing - could be enhanced with geocoding API
    parts = [p.strip() for p in address.split(",")]

    city = None
    state = None
    zip_code = None

    if len(parts) >= 2:
        city = parts[-2] if len(parts) >= 2 else None
    if len(parts) >= 1:
        # Try to extract state and zip from last part
        last_part = parts[-1].strip()
        state_zip = last_part.split()
        if len(state_zip) >= 1:
            state = state_zip[0]
        if len(state_zip) >= 2:
            zip_code = state_zip[1]

    return TargetLocation(
        address=address,
        city=city,
        state=state,
        zip_code=zip_code,
    )


@router.post("", response_model=SessionResponse)
async def create_session(session: SessionCreate):
    """Create a new evaluation session."""
    db = get_database()

    session_id = f"sess_{uuid.uuid4().hex[:12]}"
    now = datetime.utcnow()

    target_location = parse_address(session.address)

    doc = {
        "session_id": session_id,
        "status": SessionStatus.DRAFT.value,
        "created_at": now,
        "updated_at": now,
        "target_location": target_location.model_dump(),
        "site_details": {
            "square_footage": session.square_footage,
            "parking_spaces": session.parking_spaces,
            "lease_rate_sqft": session.lease_rate_sqft,
        },
        "additional_context": session.additional_context,
        "pipeline": {
            "research_completed_at": None,
            "voting_completed_at": None,
            "resolution_completed_at": None,
            "decision_completed_at": None,
            "conflicts_detected": False,
            "current_stage": None,
        },
        "final_decision": None,
    }

    await db.sessions.insert_one(doc)

    return SessionResponse(
        session_id=session_id,
        status=SessionStatus.DRAFT,
        created_at=now,
        target_location=target_location,
    )


@router.get("", response_model=SessionListResponse)
async def list_sessions(
    status: Optional[str] = None,
    limit: int = 20,
    skip: int = 0,
):
    """List all sessions with optional filtering."""
    db = get_database()

    query = {}
    if status:
        query["status"] = status

    cursor = db.sessions.find(query).sort("created_at", -1).skip(skip).limit(limit)

    sessions = []
    async for doc in cursor:
        sessions.append(
            SessionResponse(
                session_id=doc["session_id"],
                status=SessionStatus(doc["status"]),
                created_at=doc["created_at"],
                target_location=TargetLocation(**doc["target_location"]),
            )
        )

    total = await db.sessions.count_documents(query)

    return SessionListResponse(sessions=sessions, total=total)


@router.get("/{session_id}", response_model=SessionDetail)
async def get_session(session_id: str):
    """Get session details by ID."""
    db = get_database()

    doc = await db.sessions.find_one({"session_id": session_id})

    if not doc:
        raise HTTPException(status_code=404, detail="Session not found")

    # Parse final_decision if it exists
    final_decision = None
    if doc.get("final_decision"):
        try:
            final_decision = FinalDecision(**doc["final_decision"])
        except Exception as e:
            print(f"Error parsing final_decision: {e}")
            # Fall back to raw dict with required fields
            fd = doc["final_decision"]
            final_decision = FinalDecision(
                decision=fd.get("decision", "CONDITIONAL"),
                score=fd.get("score", 50),
                confidence=fd.get("confidence", 50),
                summary=fd.get("summary", ""),
            )

    return SessionDetail(
        session_id=doc["session_id"],
        status=SessionStatus(doc["status"]),
        created_at=doc["created_at"],
        updated_at=doc.get("updated_at"),
        target_location=TargetLocation(**doc["target_location"]),
        site_details=SiteDetails(**doc["site_details"]),
        additional_context=doc.get("additional_context"),
        pipeline=PipelineState(**doc.get("pipeline", {})),
        final_decision=final_decision,
    )


@router.delete("/{session_id}")
async def delete_session(session_id: str):
    """Delete a session and all related data."""
    db = get_database()

    # Check if session exists
    doc = await db.sessions.find_one({"session_id": session_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Session not found")

    # Delete session and related data
    await db.sessions.delete_one({"session_id": session_id})
    await db.agent_events.delete_many({"session_id": session_id})
    await db.stakeholder_votes.delete_many({"session_id": session_id})
    await db.human_interventions.delete_many({"session_id": session_id})
    await db.research_data.delete_one({"session_id": session_id})

    return {"message": "Session deleted", "session_id": session_id}


# ============================================================================
# Research Endpoints (Phase 2)
# ============================================================================


async def _run_research_task(session_id: str, session_doc: dict):
    """Background task to run research for a session."""
    db = get_database()

    try:
        # Extract location info
        location = session_doc.get("target_location", {})
        site = session_doc.get("site_details", {})

        # Run research agent
        research = await run_research(
            session_id=session_id,
            address=location.get("address", ""),
            city=location.get("city"),
            state=location.get("state"),
            square_footage=site.get("square_footage"),
        )

        # Store research results
        research_doc = research.model_dump()
        research_doc["_id"] = session_id  # Use session_id as _id for upsert

        await db.research_data.replace_one(
            {"session_id": session_id},
            research_doc,
            upsert=True,
        )

        # Update session status and pipeline
        now = datetime.utcnow()
        await db.sessions.update_one(
            {"session_id": session_id},
            {
                "$set": {
                    "status": SessionStatus.RESEARCHING.value,
                    "updated_at": now,
                    "pipeline.research_completed_at": now,
                    "pipeline.current_stage": "research_complete",
                }
            },
        )

    except Exception as e:
        # Log error and update session
        print(f"Research failed for session {session_id}: {e}")
        await db.sessions.update_one(
            {"session_id": session_id},
            {
                "$set": {
                    "status": SessionStatus.DRAFT.value,
                    "pipeline.current_stage": "research_failed",
                    "pipeline.research_error": str(e),
                }
            },
        )


@router.post("/{session_id}/start-research")
async def start_research(session_id: str, background_tasks: BackgroundTasks):
    """Start the research phase for a session."""
    db = get_database()

    # Get session
    doc = await db.sessions.find_one({"session_id": session_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Session not found")

    # Check if research already exists
    existing_research = await db.research_data.find_one({"session_id": session_id})
    if existing_research:
        return {
            "status": "already_completed",
            "message": "Research already completed for this session",
            "session_id": session_id,
        }

    # Update session status to researching
    await db.sessions.update_one(
        {"session_id": session_id},
        {
            "$set": {
                "status": SessionStatus.RESEARCHING.value,
                "updated_at": datetime.utcnow(),
                "pipeline.current_stage": "researching",
            }
        },
    )

    # Run research in background
    background_tasks.add_task(_run_research_task, session_id, doc)

    return {
        "status": "started",
        "message": "Research phase started",
        "session_id": session_id,
    }


@router.get("/{session_id}/research", response_model=ResearchResponse)
async def get_research(session_id: str):
    """Get research data for a session."""
    db = get_database()

    # Check session exists
    session_doc = await db.sessions.find_one({"session_id": session_id})
    if not session_doc:
        raise HTTPException(status_code=404, detail="Session not found")

    # Get research data
    research_doc = await db.research_data.find_one({"session_id": session_id})

    if not research_doc:
        # Check if research is in progress
        pipeline = session_doc.get("pipeline", {})
        current_stage = pipeline.get("current_stage")

        if current_stage == "researching":
            return ResearchResponse(
                session_id=session_id,
                status="in_progress",
                research=None,
            )
        elif current_stage == "research_failed":
            return ResearchResponse(
                session_id=session_id,
                status="failed",
                research=None,
                error=pipeline.get("research_error", "Research failed"),
            )
        else:
            return ResearchResponse(
                session_id=session_id,
                status="pending",
                research=None,
            )

    # Remove MongoDB _id field for Pydantic
    research_doc.pop("_id", None)

    return ResearchResponse(
        session_id=session_id,
        status="completed",
        research=ResearchData(**research_doc),
    )


# ============================================================================
# SSE Research Streaming Endpoint
# ============================================================================


async def _research_event_generator(session_id: str) -> AsyncGenerator[str, None]:
    """Generate SSE events for research progress."""
    db = get_database()

    # Initial check
    session_doc = await db.sessions.find_one({"session_id": session_id})
    if not session_doc:
        yield f"data: {json.dumps({'type': 'error', 'message': 'Session not found'})}\n\n"
        return

    # Simulate research phases with events
    phases = [
        {"phase": "demographics", "message": "Gathering demographic data...", "progress": 10},
        {"phase": "demographics", "message": "Analyzing population metrics...", "progress": 20},
        {"phase": "competitors", "message": "Mapping competitor locations...", "progress": 30},
        {"phase": "competitors", "message": "Analyzing market saturation...", "progress": 45},
        {"phase": "demand", "message": "Researching demand signals...", "progress": 55},
        {"phase": "demand", "message": "Analyzing petition data...", "progress": 65},
        {"phase": "labor", "message": "Evaluating labor market...", "progress": 75},
        {"phase": "supply_chain", "message": "Calculating supply chain logistics...", "progress": 85},
        {"phase": "final", "message": "Compiling research report...", "progress": 95},
    ]

    # Check if research already completed
    research_doc = await db.research_data.find_one({"session_id": session_id})
    if research_doc:
        # Send completion immediately
        yield f"data: {json.dumps({'type': 'progress', 'phase': 'complete', 'message': 'Research complete', 'progress': 100})}\n\n"
        research_doc.pop("_id", None)
        yield f"data: {json.dumps({'type': 'complete', 'research': research_doc})}\n\n"
        return

    # Send started event
    yield f"data: {json.dumps({'type': 'started', 'message': 'Research started'})}\n\n"

    # Poll for completion while sending progress events
    phase_idx = 0
    max_polls = 60  # Max 60 seconds
    poll_interval = 1.0

    for poll_count in range(max_polls):
        # Check if research completed
        research_doc = await db.research_data.find_one({"session_id": session_id})
        if research_doc:
            # Research complete - send final events
            yield f"data: {json.dumps({'type': 'progress', 'phase': 'complete', 'message': 'Research complete', 'progress': 100})}\n\n"
            research_doc.pop("_id", None)
            yield f"data: {json.dumps({'type': 'complete', 'research': research_doc})}\n\n"
            return

        # Check for failure
        session_doc = await db.sessions.find_one({"session_id": session_id})
        if session_doc:
            pipeline = session_doc.get("pipeline", {})
            if pipeline.get("current_stage") == "research_failed":
                yield f"data: {json.dumps({'type': 'error', 'message': pipeline.get('research_error', 'Research failed')})}\n\n"
                return

        # Send progress event
        if phase_idx < len(phases):
            phase = phases[phase_idx]
            yield f"data: {json.dumps({'type': 'progress', 'phase': phase['phase'], 'message': phase['message'], 'progress': phase['progress']})}\n\n"
            phase_idx += 1
        else:
            # Loop back through phases with adjusted progress
            yield f"data: {json.dumps({'type': 'progress', 'phase': 'processing', 'message': 'Processing data...', 'progress': 90 + (poll_count % 5)})}\n\n"

        await asyncio.sleep(poll_interval)

    # Timeout
    yield f"data: {json.dumps({'type': 'error', 'message': 'Research timeout'})}\n\n"


@router.get("/{session_id}/research/stream")
async def stream_research(session_id: str):
    """Stream research progress via SSE."""
    db = get_database()

    # Check session exists
    session_doc = await db.sessions.find_one({"session_id": session_id})
    if not session_doc:
        raise HTTPException(status_code=404, detail="Session not found")

    return StreamingResponse(
        _research_event_generator(session_id),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
