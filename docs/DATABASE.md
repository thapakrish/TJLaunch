# Database Schema (MongoDB)

This document defines the MongoDB collections and document schemas for the Trader Joe's Launch Advisor system.

---

## Database Overview

**Database Name**: `traderjoes_launch_advisor`

| Collection | Purpose | Key Indexes |
|------------|---------|-------------|
| `sessions` | Evaluation sessions | `created_at`, `status` |
| `agent_events` | Real-time activity stream | `session_id + timestamp` |
| `stakeholder_votes` | Individual agent decisions | `session_id` |
| `human_interventions` | Audit trail of human inputs | `session_id + timestamp` |
| `research_data` | Cached research results | `session_id` |

---

## Collection: sessions

Stores each location evaluation session.

### Indexes

```javascript
db.sessions.createIndex({ "created_at": -1 })
db.sessions.createIndex({ "status": 1 })
db.sessions.createIndex({ "session_id": 1 }, { unique: true })
```

### Document Schema

```javascript
{
  _id: ObjectId("..."),
  session_id: "sess_abc123",  // Human-readable ID

  // Metadata
  created_at: ISODate("2024-01-15T10:30:00Z"),
  updated_at: ISODate("2024-01-15T11:45:00Z"),
  status: "completed",  // draft | researching | reviewing | deliberating | synthesizing | completed

  // Input
  target_location: {
    address: "1847 Pearl Street, Boulder, CO",
    city: "Boulder",
    state: "CO",
    zip: "80302",
    coordinates: { lat: 40.0150, lng: -105.2705 },
    property_type: "retail",
    square_footage: 11200,
    parking_spaces: 72,
    lease_rate_sqft: 28
  },

  // User-provided context
  user_context: [
    {
      text: "Landlord in talks with Whole Foods, 6-month exclusive window",
      added_at: ISODate("2024-01-15T10:31:00Z"),
      stage: "pre_research"
    },
    {
      text: "Rear alley access available for loading",
      added_at: ISODate("2024-01-15T10:55:00Z"),
      stage: "stakeholder_review"
    }
  ],

  // Pipeline status tracking
  pipeline: {
    research_completed_at: ISODate("2024-01-15T10:35:00Z"),
    voting_completed_at: ISODate("2024-01-15T10:50:00Z"),
    resolution_completed_at: ISODate("2024-01-15T11:05:00Z"),
    synthesis_completed_at: ISODate("2024-01-15T11:15:00Z"),
    conflicts_detected: true,
    resolution_triggered: true
  },

  // Final Output
  final_decision: {
    decision: "CONDITIONAL",  // GO | NO_GO | CONDITIONAL
    score: 74,
    confidence: 82,
    rationale: "Strong community fit and operational feasibility offset financial concerns. Conditional approval with enhanced monitoring.",
    conditions: [
      "Landlord contributes $100K to HVAC replacement",
      "Wage adjustment approval for Boulder market",
      "Quarterly revenue checkpoints for first 18 months"
    ],
    next_steps: [
      "Initiate lease negotiation with HVAC contingency",
      "Submit wage exception request to HR",
      "Begin liquor license application"
    ],
    risks_accepted: [
      "34-month break-even exceeds 24-month target",
      "Tight labor market may require ongoing wage premiums"
    ]
  }
}
```

---

## Collection: agent_events

Real-time activity stream for UI visualization. Supports WebSocket streaming.

### Indexes

```javascript
db.agent_events.createIndex({ "session_id": 1, "timestamp": 1 })
db.agent_events.createIndex({ "session_id": 1, "agent_name": 1 })
db.agent_events.createIndex({ "timestamp": 1 }, { expireAfterSeconds: 86400 })  // TTL: 24 hours
```

### Document Schema

```javascript
{
  _id: ObjectId("..."),
  session_id: "sess_abc123",

  // Agent identification
  agent_name: "martha_chen",  // martha_chen | derek_thompson | priya_sharma | marcus_williams | research | synthesis
  agent_display_name: "Martha Chen",
  agent_role: "VP of Real Estate",
  agent_avatar: "/avatars/martha.png",

  // Event details
  event_type: "thinking",  // started | thinking | tool_call | tool_result | completed | error
  content: "Analyzing parking adequacy... 72 spaces exceeds our 60-space minimum...",

  timestamp: ISODate("2024-01-15T10:35:22Z"),

  // For tool calls (e.g., Google Search)
  tool_call: {
    tool_name: "google_search",
    input: "Boulder CO commercial real estate vacancy rates 2024",
    output: "Boulder commercial vacancy at 4.2%, down from 6.1% in 2023...",
    duration_ms: 1250
  },

  // For completion events
  completion: {
    vote: "CONDITIONAL",
    score: 72,
    summary: "Site has strong fundamentals but building age requires mitigation."
  }
}
```

### Event Types

| Type | Description | Content |
|------|-------------|---------|
| `started` | Agent begins evaluation | "Starting real estate analysis..." |
| `thinking` | Agent reasoning stream | Incremental thinking text |
| `tool_call` | Agent invokes a tool | Tool name + input |
| `tool_result` | Tool returns result | Tool output |
| `completed` | Agent finished | Vote + score + summary |
| `error` | Agent encountered error | Error message |

---

## Collection: stakeholder_votes

Individual agent decisions with full evaluation details.

### Indexes

```javascript
db.stakeholder_votes.createIndex({ "session_id": 1 })
db.stakeholder_votes.createIndex({ "session_id": 1, "stakeholder.agent_id": 1 }, { unique: true })
```

### Document Schema

```javascript
{
  _id: ObjectId("..."),
  session_id: "sess_abc123",

  // Stakeholder identification
  stakeholder: {
    name: "Martha Chen",
    role: "VP of Real Estate & Site Selection",
    agent_id: "martha_chen"
  },

  // Voting round
  round: 1,  // 1 = initial vote, 2 = after resolution

  // Vote details
  vote: "CONDITIONAL",
  score: 72,
  confidence: 85,

  // Detailed evaluation (agent-specific)
  evaluation: {
    site_visibility: { score: 17, max: 20, notes: "Corner lot on Pearl Street, excellent signage visibility" },
    parking: { score: 18, max: 20, notes: "72 spaces exceeds 60-space minimum, good ingress/egress" },
    foot_traffic: { score: 12, max: 15, notes: "847 daily pedestrian passes, strong anchor tenants nearby" },
    lease_economics: { score: 13, max: 15, notes: "$28/sqft is 12% below Boulder market rate" },
    building_condition: { score: 8, max: 15, notes: "34-year-old building, HVAC needs replacement within 3 years" },
    zoning: { score: 4, max: 15, notes: "Liquor license available but 4-month wait, signage restrictions apply" }
  },

  // Strengths with evidence
  strengths: [
    {
      factor: "Prime Location",
      detail: "Corner lot on iconic Pearl Street Mall",
      evidence: "847 daily pedestrian passes, 3 anchor tenants within 200ft"
    },
    {
      factor: "Favorable Lease",
      detail: "12% below market rate",
      evidence: "Boulder avg $32/sqft, this site $28/sqft"
    }
  ],

  // Concerns with mitigation
  concerns: [
    {
      issue: "HVAC system end of life",
      severity: "HIGH",
      evidence: "Building is 34 years old, HVAC inspection shows 3-year remaining life",
      cost_impact: 180000,
      mitigation: "Require landlord contribution of $100K minimum"
    },
    {
      issue: "Loading dock access",
      severity: "MEDIUM",
      evidence: "Requires backing in from Pearl Street during business hours",
      mitigation: "Negotiate rear alley access or early morning delivery window"
    }
  ],

  // Requirements for approval
  requirements: [
    {
      requirement: "Landlord contributes $100K to HVAC replacement",
      mandatory: true,
      owner: "Real Estate Team",
      deadline: "Before lease signing"
    },
    {
      requirement: "Loading dock safety assessment",
      mandatory: false,
      owner: "Operations",
      deadline: "Within 30 days"
    }
  ],

  // Timestamps
  created_at: ISODate("2024-01-15T10:42:00Z"),
  updated_at: ISODate("2024-01-15T10:42:00Z"),

  // If overridden by human
  overridden: false,
  override_details: null,

  // If changed during resolution round
  resolution: {
    participated: false,
    original_vote: null,
    shift_reason: null
  }
}
```

---

## Collection: human_interventions

Audit trail of all human inputs during the session.

### Indexes

```javascript
db.human_interventions.createIndex({ "session_id": 1, "timestamp": 1 })
db.human_interventions.createIndex({ "intervention_type": 1 })
```

### Document Schema

```javascript
{
  _id: ObjectId("..."),
  session_id: "sess_abc123",

  intervention_type: "vote_override",  // context_add | vote_override | research_correction | resolution_input

  timestamp: ISODate("2024-01-15T11:15:00Z"),
  stage: "post_voting",  // pre_research | post_research | during_voting | post_voting | pre_synthesis

  // For context additions
  context: {
    text: "The Whole Foods nearby is closing in 6 months",
    applies_to: ["research", "stakeholder_review"]
  },

  // For vote overrides
  override: {
    target_agent: "priya_sharma",
    original_vote: "REJECT",
    original_score: 58,
    new_vote: "CONDITIONAL",
    new_score: 65,
    justification: "HQ has approved an exception for 36-month break-even on strategic Colorado market entry. This location is key to our Western expansion roadmap.",
    conditions_added: [
      "Quarterly revenue checkpoints",
      "36-month exit clause in lease"
    ]
  },

  // For research corrections
  correction: {
    field: "competitor_analysis",
    original_value: "Whole Foods (0.3mi) - Active",
    corrected_value: "Whole Foods (0.3mi) - Closing Q2 2024",
    reason: "Insider information from landlord"
  },

  // For resolution round inputs
  resolution_input: {
    target_conflict: ["priya_sharma", "marcus_williams"],
    message: "Consider the strategic value of Colorado market entry",
    addressed_to: "priya_sharma"
  }
}
```

---

## Collection: research_data

Cached research results from Google Search and other sources.

### Indexes

```javascript
db.research_data.createIndex({ "session_id": 1 }, { unique: true })
db.research_data.createIndex({ "fetched_at": 1 })
```

### Document Schema

```javascript
{
  _id: ObjectId("..."),
  session_id: "sess_abc123",

  // Demographics
  demographics: {
    population: 105000,
    population_growth_5yr: 0.08,
    median_income: 95000,
    median_age: 28.6,
    education_bachelors_plus: 0.72,
    households: 45000,
    household_size_avg: 2.1
  },

  // Demand signals
  demand_signals: {
    petition_signatures: 12847,
    petition_url: "https://change.org/bring-tjs-to-boulder",
    social_media_mentions: 2400,
    social_media_hashtag: "#TraderJoesBoulder",
    local_press_articles: 3,
    press_sentiment: "positive"
  },

  // Competitor analysis
  competitor_analysis: {
    competitors: [
      {
        name: "Whole Foods Market",
        address: "2905 Pearl St, Boulder, CO",
        distance_miles: 0.3,
        rating: 4.2,
        review_count: 847,
        price_level: "$$$",
        status: "active"
      },
      {
        name: "Sprouts Farmers Market",
        address: "2500 Arapahoe Ave, Boulder, CO",
        distance_miles: 1.2,
        rating: 4.1,
        review_count: 423,
        price_level: "$$",
        status: "active"
      }
    ],
    total_competitors: 2,
    market_saturation: "MEDIUM",
    competitive_advantage: "Value positioning vs premium competitors"
  },

  // Site details (from research, may be supplemented by user)
  site_details: {
    address: "1847 Pearl Street, Boulder, CO 80302",
    size_sqft: 11200,
    parking_spaces: 72,
    lease_rate_sqft: 28,
    lease_term_years: 10,
    building_age_years: 34,
    zoning: "Commercial Mixed-Use",
    liquor_license_status: "Available, 4-month process",
    loading_dock: "Street access only",
    hvac_condition: "End of life (3 years)",
    electrical_capacity: "Adequate for retail"
  },

  // Comparable stores
  comparable_stores: [
    {
      location: "Fort Collins, CO",
      address: "2601 S Lemay Ave",
      distance_miles: 45,
      annual_revenue: 14500000,
      store_size_sqft: 12000,
      years_open: 5,
      demographics_similar: true
    },
    {
      location: "Longmont, CO",
      address: "2255 Main St",
      distance_miles: 15,
      annual_revenue: 13800000,
      store_size_sqft: 11500,
      years_open: 3,
      demographics_similar: true
    }
  ],

  // Labor market
  labor_market: {
    unemployment_rate: 0.028,
    retail_wage_avg: 19.50,
    retail_wage_range: { min: 18, max: 22 },
    labor_pool_size: "Limited",
    university_nearby: true,
    university_name: "University of Colorado Boulder",
    seasonal_workforce: true
  },

  // Supply chain
  supply_chain: {
    nearest_dc: {
      location: "Denver, CO",
      distance_miles: 47,
      drive_time_minutes: 55
    },
    delivery_frequency: "3x weekly",
    route_efficiency: "Can add to existing I-25 corridor route",
    backup_dc: {
      location: "Salt Lake City, UT",
      distance_miles: 520
    }
  },

  // Sources and timestamps
  sources: [
    { name: "Google Search", query: "Boulder CO demographics 2024", fetched_at: ISODate("...") },
    { name: "Google Search", query: "grocery stores near Pearl Street Boulder", fetched_at: ISODate("...") },
    { name: "Google Maps API", query: "places nearby", fetched_at: ISODate("...") }
  ],

  fetched_at: ISODate("2024-01-15T10:32:00Z"),
  cache_valid_until: ISODate("2024-01-15T22:32:00Z")
}
```

---

## Pydantic Models (Python)

For use with Motor (async MongoDB driver) and FastAPI:

```python
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
from enum import Enum

class SessionStatus(str, Enum):
    DRAFT = "draft"
    RESEARCHING = "researching"
    REVIEWING = "reviewing"
    DELIBERATING = "deliberating"
    SYNTHESIZING = "synthesizing"
    COMPLETED = "completed"

class VoteType(str, Enum):
    STRONG_APPROVE = "STRONG_APPROVE"
    APPROVE = "APPROVE"
    CONDITIONAL = "CONDITIONAL"
    REJECT = "REJECT"

class DecisionType(str, Enum):
    GO = "GO"
    NO_GO = "NO_GO"
    CONDITIONAL = "CONDITIONAL"

class Location(BaseModel):
    address: str
    city: str
    state: str
    zip: Optional[str]
    coordinates: Optional[Dict[str, float]]
    square_footage: Optional[int]
    parking_spaces: Optional[int]
    lease_rate_sqft: Optional[float]

class UserContext(BaseModel):
    text: str
    added_at: datetime
    stage: str

class FinalDecision(BaseModel):
    decision: DecisionType
    score: int = Field(ge=0, le=100)
    confidence: int = Field(ge=0, le=100)
    rationale: str
    conditions: List[str]
    next_steps: List[str]
    risks_accepted: List[str]

class Session(BaseModel):
    session_id: str
    created_at: datetime
    updated_at: datetime
    status: SessionStatus
    target_location: Location
    user_context: List[UserContext] = []
    final_decision: Optional[FinalDecision] = None

class AgentEvent(BaseModel):
    session_id: str
    agent_name: str
    agent_display_name: str
    agent_role: str
    event_type: str
    content: str
    timestamp: datetime
    tool_call: Optional[Dict[str, Any]] = None
    completion: Optional[Dict[str, Any]] = None
```

---

## MongoDB Connection (Python)

```python
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import IndexModel, ASCENDING, DESCENDING
import os

MONGODB_URI = os.getenv("MONGODB_URI")
DATABASE_NAME = "traderjoes_launch_advisor"

client = AsyncIOMotorClient(MONGODB_URI)
db = client[DATABASE_NAME]

# Collections
sessions = db.sessions
agent_events = db.agent_events
stakeholder_votes = db.stakeholder_votes
human_interventions = db.human_interventions
research_data = db.research_data

async def create_indexes():
    """Create all required indexes."""
    await sessions.create_indexes([
        IndexModel([("created_at", DESCENDING)]),
        IndexModel([("status", ASCENDING)]),
        IndexModel([("session_id", ASCENDING)], unique=True)
    ])

    await agent_events.create_indexes([
        IndexModel([("session_id", ASCENDING), ("timestamp", ASCENDING)]),
        IndexModel([("session_id", ASCENDING), ("agent_name", ASCENDING)])
    ])

    await stakeholder_votes.create_indexes([
        IndexModel([("session_id", ASCENDING)]),
        IndexModel([("session_id", ASCENDING), ("stakeholder.agent_id", ASCENDING)], unique=True)
    ])

    await human_interventions.create_indexes([
        IndexModel([("session_id", ASCENDING), ("timestamp", ASCENDING)])
    ])

    await research_data.create_indexes([
        IndexModel([("session_id", ASCENDING)], unique=True)
    ])
```
