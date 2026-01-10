"""Stakeholder agents implementation using Google Gemini."""

import asyncio
import json
import re
from datetime import datetime
from typing import Optional, Callable, List, AsyncGenerator

from google import genai
from google.genai import types

from app.config import GOOGLE_API_KEY, FAST_MODEL
from app.schemas.vote import StakeholderVote, VoteType, AgentEvent, AgentEventType
from app.agents.stakeholders.prompts import (
    MARTHA_CHEN_PROMPT,
    DEREK_THOMPSON_PROMPT,
    PRIYA_SHARMA_PROMPT,
    MARCUS_WILLIAMS_PROMPT,
)


# Stakeholder metadata
STAKEHOLDER_INFO = {
    "martha_chen": {
        "name": "Martha Chen",
        "role": "VP of Real Estate & Site Selection",
        "prompt": MARTHA_CHEN_PROMPT,
        "color": "blue",
        "avatar": "M",
    },
    "derek_thompson": {
        "name": "Derek Thompson",
        "role": "Chief Operations Officer",
        "prompt": DEREK_THOMPSON_PROMPT,
        "color": "green",
        "avatar": "D",
    },
    "priya_sharma": {
        "name": "Priya Sharma",
        "role": "Director of Finance & Strategic Planning",
        "prompt": PRIYA_SHARMA_PROMPT,
        "color": "amber",
        "avatar": "P",
    },
    "marcus_williams": {
        "name": "Marcus Williams",
        "role": "VP of Brand & Community Relations",
        "prompt": MARCUS_WILLIAMS_PROMPT,
        "color": "purple",
        "avatar": "M",
    },
}


def create_gemini_client():
    """Create a Gemini client."""
    if not GOOGLE_API_KEY:
        raise ValueError("GOOGLE_API_KEY not set in environment")
    return genai.Client(api_key=GOOGLE_API_KEY)


def extract_json_from_response(text: str) -> dict:
    """Extract JSON from agent response, handling markdown code blocks."""
    # Try to find JSON in code blocks first
    json_match = re.search(r'```(?:json)?\s*([\s\S]*?)\s*```', text)
    if json_match:
        try:
            return json.loads(json_match.group(1))
        except json.JSONDecodeError:
            pass

    # Try to find raw JSON object
    json_match = re.search(r'\{[\s\S]*\}', text)
    if json_match:
        try:
            return json.loads(json_match.group(0))
        except json.JSONDecodeError:
            pass

    raise ValueError(f"Could not extract valid JSON from response: {text[:200]}...")


async def run_single_stakeholder(
    agent_id: str,
    session_id: str,
    target_location: str,
    site_details: str,
    research_data: str,
    on_event: Optional[Callable[[AgentEvent], None]] = None,
) -> StakeholderVote:
    """Run a single stakeholder agent and return their vote."""

    info = STAKEHOLDER_INFO[agent_id]

    # Emit started event
    if on_event:
        await on_event(AgentEvent(
            session_id=session_id,
            agent_id=agent_id,
            agent_name=info["name"],
            agent_role=info["role"],
            event_type=AgentEventType.STARTED,
            content=f"Starting {info['role'].lower()} analysis...",
        ))

    # Format the prompt with context
    prompt = info["prompt"].format(
        target_location=target_location,
        site_details=site_details,
        research_data=research_data,
    )

    try:
        # Create Gemini client and generate response
        client = create_gemini_client()

        # Emit thinking event
        if on_event:
            await on_event(AgentEvent(
                session_id=session_id,
                agent_id=agent_id,
                agent_name=info["name"],
                agent_role=info["role"],
                event_type=AgentEventType.THINKING,
                content=f"Analyzing location data and research findings...",
            ))

        # Generate content with Gemini
        response = client.models.generate_content(
            model=FAST_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.7,
                max_output_tokens=2048,
            ),
        )

        response_text = response.text

        # Emit thinking with partial response
        if on_event:
            # Extract a summary for thinking display
            thinking_preview = response_text[:200] + "..." if len(response_text) > 200 else response_text
            await on_event(AgentEvent(
                session_id=session_id,
                agent_id=agent_id,
                agent_name=info["name"],
                agent_role=info["role"],
                event_type=AgentEventType.THINKING,
                content=thinking_preview,
            ))

        # Parse the JSON response
        vote_data = extract_json_from_response(response_text)

        # Validate and create vote object
        vote = StakeholderVote(
            stakeholder_name=vote_data.get("stakeholder_name", info["name"]),
            stakeholder_role=vote_data.get("stakeholder_role", info["role"]),
            agent_id=agent_id,
            vote=VoteType(vote_data.get("vote", "CONDITIONAL")),
            score=vote_data.get("score", 50),
            confidence=vote_data.get("confidence", 70),
            summary=vote_data.get("summary", "Analysis complete."),
            key_strengths=vote_data.get("key_strengths", []),
            key_concerns=vote_data.get("key_concerns", []),
            requirements=vote_data.get("requirements", []),
            recommendation=vote_data.get("recommendation", "See detailed analysis."),
        )

        # Emit completed event
        if on_event:
            await on_event(AgentEvent(
                session_id=session_id,
                agent_id=agent_id,
                agent_name=info["name"],
                agent_role=info["role"],
                event_type=AgentEventType.COMPLETED,
                content=vote.summary,
                completion={
                    "vote": vote.vote.value,
                    "score": vote.score,
                    "confidence": vote.confidence,
                },
            ))

        return vote

    except Exception as e:
        # Emit error event
        if on_event:
            await on_event(AgentEvent(
                session_id=session_id,
                agent_id=agent_id,
                agent_name=info["name"],
                agent_role=info["role"],
                event_type=AgentEventType.ERROR,
                content=f"Error during analysis: {str(e)}",
            ))
        raise


async def run_stakeholder_voting(
    session_id: str,
    target_location: str,
    site_details: str,
    research_data: str,
    on_event: Optional[Callable[[AgentEvent], None]] = None,
) -> List[StakeholderVote]:
    """
    Run all 4 stakeholder agents in parallel and return their votes.

    This implements the ParallelAgent pattern - all agents run simultaneously
    and independently evaluate the location.
    """

    # Create tasks for all stakeholders
    tasks = []
    for agent_id in STAKEHOLDER_INFO.keys():
        task = run_single_stakeholder(
            agent_id=agent_id,
            session_id=session_id,
            target_location=target_location,
            site_details=site_details,
            research_data=research_data,
            on_event=on_event,
        )
        tasks.append(task)

    # Run all agents in parallel
    results = await asyncio.gather(*tasks, return_exceptions=True)

    # Filter out exceptions and collect successful votes
    votes = []
    for result in results:
        if isinstance(result, StakeholderVote):
            votes.append(result)
        elif isinstance(result, Exception):
            print(f"Stakeholder voting error: {result}")

    return votes


def create_stakeholder_agents():
    """Create stakeholder agent instances (for ADK integration)."""
    # This function would create LlmAgent instances if using full ADK
    # For now, we use the simpler direct Gemini integration above
    return STAKEHOLDER_INFO


def detect_conflicts(votes: List[StakeholderVote]) -> bool:
    """
    Detect if there are significant conflicts between stakeholders.

    Conflicts are detected when:
    - Score gap > 25 points between any two stakeholders
    - One stakeholder REJECTS while another APPROVES/STRONG_APPROVES
    """
    if len(votes) < 2:
        return False

    scores = [v.score for v in votes]
    vote_types = [v.vote for v in votes]

    # Check for score gap > 25
    max_gap = max(scores) - min(scores)
    if max_gap > 25:
        return True

    # Check for REJECT vs APPROVE conflict
    has_reject = VoteType.REJECT in vote_types
    has_approve = VoteType.APPROVE in vote_types or VoteType.STRONG_APPROVE in vote_types

    if has_reject and has_approve:
        return True

    return False
