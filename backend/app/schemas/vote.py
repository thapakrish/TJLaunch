"""Pydantic schemas for stakeholder votes."""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field
from enum import Enum


class VoteType(str, Enum):
    """Vote type enum."""
    STRONG_APPROVE = "STRONG_APPROVE"
    APPROVE = "APPROVE"
    CONDITIONAL = "CONDITIONAL"
    REJECT = "REJECT"


class Concern(BaseModel):
    """A concern raised by a stakeholder."""
    issue: str = Field(..., description="Brief description of the concern")
    severity: str = Field(..., description="HIGH, MEDIUM, or LOW")
    evidence: str = Field(..., description="Data supporting this concern")
    mitigation: Optional[str] = Field(None, description="Proposed mitigation")


class Requirement(BaseModel):
    """A requirement for approval."""
    requirement: str = Field(..., description="What must be true for approval")
    owner: str = Field(..., description="Who is responsible")
    deadline: Optional[str] = Field(None, description="When this must be resolved")


class StakeholderVote(BaseModel):
    """A stakeholder's vote on the location."""
    stakeholder_name: str
    stakeholder_role: str
    agent_id: str
    vote: VoteType
    score: int = Field(..., ge=0, le=100)
    confidence: int = Field(..., ge=0, le=100)
    summary: str = Field(..., description="2-3 sentence summary")
    key_strengths: List[str] = Field(default_factory=list)
    key_concerns: List[Concern] = Field(default_factory=list)
    requirements: List[Requirement] = Field(default_factory=list)
    recommendation: str = Field(..., description="Final recommendation text")


class StakeholderVoteDocument(StakeholderVote):
    """Vote document for MongoDB storage."""
    session_id: str
    round: int = 1
    created_at: datetime
    updated_at: Optional[datetime] = None
    overridden: bool = False
    override_details: Optional[dict] = None


class AgentEventType(str, Enum):
    """Types of agent events."""
    STARTED = "started"
    THINKING = "thinking"
    REASONING = "reasoning"  # Detailed reasoning step
    ANALYZING = "analyzing"  # Analyzing specific data
    TOOL_CALL = "tool_call"
    TOOL_RESULT = "tool_result"
    COMPLETED = "completed"
    ERROR = "error"


class ReasoningStep(BaseModel):
    """A single reasoning step from an agent."""
    step: str = Field(..., description="What the agent is analyzing")
    observation: str = Field(..., description="What the agent observed")
    assessment: Optional[str] = Field(None, description="Agent's assessment")
    sentiment: Optional[str] = Field(None, description="positive, negative, neutral, or mixed")


class AgentEvent(BaseModel):
    """An event from an agent during evaluation."""
    session_id: str
    agent_id: str
    agent_name: str
    agent_role: str
    event_type: AgentEventType
    content: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    tool_call: Optional[dict] = None
    completion: Optional[dict] = None
    reasoning: Optional[ReasoningStep] = None  # Detailed reasoning for this step
    progress: Optional[float] = None  # 0-100 progress percentage


class VotingStatus(BaseModel):
    """Status of the voting phase."""
    session_id: str
    status: str = Field(..., description="pending, in_progress, completed, or failed")
    votes: List[StakeholderVote] = Field(default_factory=list)
    conflicts_detected: bool = False
    error: Optional[str] = None
