"""Session CRUD endpoints."""

import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException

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
)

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

    return SessionDetail(
        session_id=doc["session_id"],
        status=SessionStatus(doc["status"]),
        created_at=doc["created_at"],
        updated_at=doc.get("updated_at"),
        target_location=TargetLocation(**doc["target_location"]),
        site_details=SiteDetails(**doc["site_details"]),
        additional_context=doc.get("additional_context"),
        pipeline=PipelineState(**doc.get("pipeline", {})),
        final_decision=doc.get("final_decision"),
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
