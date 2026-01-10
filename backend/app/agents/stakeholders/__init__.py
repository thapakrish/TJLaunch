"""Stakeholder agents for TJ Launch Advisor."""

from app.agents.stakeholders.prompts import (
    MARTHA_CHEN_PROMPT,
    DEREK_THOMPSON_PROMPT,
    PRIYA_SHARMA_PROMPT,
    MARCUS_WILLIAMS_PROMPT,
)
from app.agents.stakeholders.agents import (
    create_stakeholder_agents,
    run_stakeholder_voting,
    detect_conflicts,
    STAKEHOLDER_INFO,
)

__all__ = [
    "MARTHA_CHEN_PROMPT",
    "DEREK_THOMPSON_PROMPT",
    "PRIYA_SHARMA_PROMPT",
    "MARCUS_WILLIAMS_PROMPT",
    "create_stakeholder_agents",
    "run_stakeholder_voting",
    "detect_conflicts",
    "STAKEHOLDER_INFO",
]
