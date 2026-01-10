"""Pydantic schemas for sessions."""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field
from enum import Enum


class SessionStatus(str, Enum):
    """Session status enum."""
    DRAFT = "draft"
    RESEARCHING = "researching"
    REVIEWING = "reviewing"
    DELIBERATING = "deliberating"
    DECIDED = "decided"
    COMPLETED = "completed"


class TargetLocation(BaseModel):
    """Location details for evaluation."""
    address: str = Field(..., description="Full street address")
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None


class SiteDetails(BaseModel):
    """Physical site details."""
    square_footage: int = Field(..., ge=1000, le=50000, description="Store square footage")
    parking_spaces: int = Field(..., ge=0, description="Number of parking spaces")
    lease_rate_sqft: float = Field(..., ge=0, description="Lease rate per square foot")


class SessionCreate(BaseModel):
    """Request body for creating a new session."""
    address: str = Field(..., description="Full street address to evaluate")
    square_footage: int = Field(..., ge=1000, le=50000)
    parking_spaces: int = Field(..., ge=0)
    lease_rate_sqft: float = Field(..., ge=0)
    additional_context: Optional[str] = Field(None, description="Any additional context")


class SessionResponse(BaseModel):
    """Response for session list/create."""
    session_id: str
    status: SessionStatus
    created_at: datetime
    target_location: TargetLocation


class PipelineState(BaseModel):
    """Current state of the evaluation pipeline."""
    research_completed_at: Optional[datetime] = None
    voting_completed_at: Optional[datetime] = None
    resolution_completed_at: Optional[datetime] = None
    decision_completed_at: Optional[datetime] = None
    conflicts_detected: bool = False
    current_stage: Optional[str] = None


class StakeholderAlignment(BaseModel):
    """Stakeholder alignment summary."""
    aligned: List[str] = Field(default_factory=list)
    conditional: List[str] = Field(default_factory=list)
    opposed: List[str] = Field(default_factory=list)


class FinalDecision(BaseModel):
    """Final decision output."""
    decision: str = Field(..., description="GO, NO_GO, or CONDITIONAL")
    score: float = Field(..., ge=0, le=100)
    confidence: float = Field(..., ge=0, le=100)
    summary: str = Field(..., description="Decision summary")
    rationale: str = Field(default="", description="Detailed reasoning")
    conditions: List[str] = Field(default_factory=list)
    next_steps: List[str] = Field(default_factory=list)
    risks_accepted: List[str] = Field(default_factory=list)
    stakeholder_alignment: Optional[StakeholderAlignment] = None


class SessionDetail(BaseModel):
    """Full session detail response."""
    session_id: str
    status: SessionStatus
    created_at: datetime
    updated_at: Optional[datetime] = None
    target_location: TargetLocation
    site_details: SiteDetails
    additional_context: Optional[str] = None
    pipeline: PipelineState
    final_decision: Optional[FinalDecision] = None


class SessionListResponse(BaseModel):
    """Response for listing sessions."""
    sessions: List[SessionResponse]
    total: int
