"""Synthesis Agent for generating final GO/NO-GO decisions."""

import json
import re
from datetime import datetime
from typing import List, Optional

from google import genai
from google.genai import types

from app.config import GOOGLE_API_KEY, FAST_MODEL
from app.schemas.vote import StakeholderVote, VoteType


SYNTHESIS_PROMPT = """You are the Chief Strategy Officer at Trader Joe's, responsible for making the final GO/NO-GO decision on new store locations.

You have received evaluations from four stakeholders:

## STAKEHOLDER VOTES

{stakeholder_votes}

## LOCATION CONTEXT

Location: {target_location}
Site Details: {site_details}

## YOUR TASK

Synthesize all stakeholder inputs into a final recommendation. Consider:

1. **Vote Distribution**: How many approved, conditionally approved, or rejected?
2. **Score Variance**: Is there significant disagreement (>25 point gaps)?
3. **Critical Concerns**: Are there any deal-breakers identified?
4. **Conditions Alignment**: What conditions must be met across stakeholders?
5. **Strategic Value**: Does this location serve important strategic goals?

## DECISION FRAMEWORK

- **GO** (75+ average score, no REJECT votes): Proceed with standard process
- **CONDITIONAL** (60-74 average OR has conditions): Proceed only if conditions met
- **NO_GO** (below 60 average OR multiple REJECTs OR critical blockers): Do not proceed

## OUTPUT FORMAT

You MUST output valid JSON matching this exact structure:

{{
    "decision": "GO",
    "score": 75,
    "confidence": 85,
    "summary": "A 2-3 sentence executive summary of the decision",
    "rationale": "Detailed explanation of how you reached this decision, referencing specific stakeholder inputs",
    "conditions": [
        "Condition 1 that must be met",
        "Condition 2 that must be met"
    ],
    "next_steps": [
        "Immediate action item 1",
        "Immediate action item 2"
    ],
    "risks_accepted": [
        "Risk 1 we are accepting",
        "Risk 2 we are accepting"
    ],
    "stakeholder_alignment": {{
        "aligned": ["martha_chen", "derek_thompson"],
        "conditional": ["priya_sharma"],
        "opposed": []
    }}
}}

Think through your analysis carefully, then output ONLY the JSON response."""


def format_stakeholder_votes(votes: List[StakeholderVote]) -> str:
    """Format stakeholder votes for the synthesis prompt."""
    formatted = []
    for vote in votes:
        concerns_text = "\n".join([
            f"  - [{c.severity}] {c.issue}: {c.evidence}"
            for c in vote.key_concerns
        ]) if vote.key_concerns else "  None identified"

        requirements_text = "\n".join([
            f"  - {r.requirement} (Owner: {r.owner})"
            for r in vote.requirements
        ]) if vote.requirements else "  None"

        formatted.append(f"""
### {vote.stakeholder_name} ({vote.stakeholder_role})
**Vote**: {vote.vote.value if isinstance(vote.vote, VoteType) else vote.vote} | **Score**: {vote.score}/100 | **Confidence**: {vote.confidence}%

**Summary**: {vote.summary}

**Key Strengths**:
{chr(10).join([f"  - {s}" for s in vote.key_strengths]) if vote.key_strengths else "  None listed"}

**Key Concerns**:
{concerns_text}

**Requirements for Approval**:
{requirements_text}

**Recommendation**: {vote.recommendation}
""")

    return "\n---\n".join(formatted)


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


async def generate_final_decision(
    votes: List[StakeholderVote],
    target_location: str,
    site_details: str,
) -> dict:
    """
    Generate the final GO/NO-GO decision based on stakeholder votes.

    Returns a decision dict with:
    - decision: GO, NO_GO, or CONDITIONAL
    - score: 0-100 composite score
    - confidence: 0-100 confidence level
    - summary: Executive summary
    - rationale: Detailed reasoning
    - conditions: List of conditions for approval
    - next_steps: Recommended actions
    - risks_accepted: Risks being accepted
    - stakeholder_alignment: Who agreed/disagreed
    """

    if not GOOGLE_API_KEY:
        # Fallback to rule-based decision if no API key
        return generate_fallback_decision(votes)

    # Format the prompt
    stakeholder_votes_text = format_stakeholder_votes(votes)

    prompt = SYNTHESIS_PROMPT.format(
        stakeholder_votes=stakeholder_votes_text,
        target_location=target_location,
        site_details=site_details,
    )

    try:
        # Create Gemini client and generate response
        client = genai.Client(api_key=GOOGLE_API_KEY)

        response = client.models.generate_content(
            model=FAST_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.5,
                max_output_tokens=2048,
            ),
        )

        response_text = response.text
        decision_data = extract_json_from_response(response_text)

        # Validate required fields
        required_fields = ["decision", "score", "confidence", "summary"]
        for field in required_fields:
            if field not in decision_data:
                raise ValueError(f"Missing required field: {field}")

        # Normalize decision value
        decision = decision_data["decision"].upper().replace("-", "_")
        if decision not in ["GO", "NO_GO", "CONDITIONAL"]:
            decision = "CONDITIONAL"

        return {
            "decision": decision,
            "score": decision_data.get("score", 50),
            "confidence": decision_data.get("confidence", 70),
            "summary": decision_data.get("summary", "Decision generated."),
            "rationale": decision_data.get("rationale", ""),
            "conditions": decision_data.get("conditions", []),
            "next_steps": decision_data.get("next_steps", []),
            "risks_accepted": decision_data.get("risks_accepted", []),
            "stakeholder_alignment": decision_data.get("stakeholder_alignment", {}),
        }

    except Exception as e:
        print(f"Synthesis agent error: {e}")
        # Fallback to rule-based decision
        return generate_fallback_decision(votes)


def generate_fallback_decision(votes: List[StakeholderVote]) -> dict:
    """Generate a rule-based decision when AI synthesis fails."""

    if not votes:
        return {
            "decision": "NO_GO",
            "score": 0,
            "confidence": 0,
            "summary": "No stakeholder votes available.",
            "rationale": "Cannot make a decision without stakeholder input.",
            "conditions": [],
            "next_steps": ["Complete stakeholder review"],
            "risks_accepted": [],
            "stakeholder_alignment": {},
        }

    # Calculate average score
    avg_score = sum(v.score for v in votes) / len(votes)

    # Count vote types
    vote_counts = {
        "STRONG_APPROVE": 0,
        "APPROVE": 0,
        "CONDITIONAL": 0,
        "REJECT": 0,
    }
    for v in votes:
        vote_type = v.vote.value if isinstance(v.vote, VoteType) else v.vote
        if vote_type in vote_counts:
            vote_counts[vote_type] += 1

    # Collect all conditions
    all_conditions = []
    for v in votes:
        for req in v.requirements:
            req_text = req.requirement if isinstance(req, dict) else req.requirement
            if req_text not in all_conditions:
                all_conditions.append(req_text)

    # Determine decision
    if vote_counts["REJECT"] >= 2:
        decision = "NO_GO"
        summary = f"Multiple stakeholders (n={vote_counts['REJECT']}) have rejected this location."
    elif vote_counts["REJECT"] == 1 and avg_score < 65:
        decision = "NO_GO"
        summary = "One stakeholder rejected and overall score is below threshold."
    elif avg_score >= 75 and vote_counts["REJECT"] == 0:
        decision = "GO"
        summary = f"Strong stakeholder support with average score of {avg_score:.0f}."
    else:
        decision = "CONDITIONAL"
        summary = f"Conditional approval with average score of {avg_score:.0f}. Conditions must be met."

    # Determine alignment
    aligned = []
    conditional = []
    opposed = []
    for v in votes:
        vote_type = v.vote.value if isinstance(v.vote, VoteType) else v.vote
        if vote_type in ["STRONG_APPROVE", "APPROVE"]:
            aligned.append(v.agent_id)
        elif vote_type == "CONDITIONAL":
            conditional.append(v.agent_id)
        else:
            opposed.append(v.agent_id)

    return {
        "decision": decision,
        "score": int(avg_score),
        "confidence": 75,
        "summary": summary,
        "rationale": f"Based on {len(votes)} stakeholder votes with an average score of {avg_score:.1f}. "
                    f"Approvals: {vote_counts['STRONG_APPROVE'] + vote_counts['APPROVE']}, "
                    f"Conditional: {vote_counts['CONDITIONAL']}, Rejections: {vote_counts['REJECT']}.",
        "conditions": all_conditions[:5],  # Limit to top 5
        "next_steps": [
            "Review conditions with relevant stakeholders",
            "Initiate lease negotiations" if decision != "NO_GO" else "Evaluate alternative locations",
        ],
        "risks_accepted": [],
        "stakeholder_alignment": {
            "aligned": aligned,
            "conditional": conditional,
            "opposed": opposed,
        },
    }
