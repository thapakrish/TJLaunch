# Backend API (FastAPI)

This document defines the FastAPI backend endpoints, WebSocket handlers, and integration patterns.

---

## Tech Stack

| Component | Technology |
|-----------|------------|
| Framework | FastAPI |
| Database | MongoDB (Motor async driver) |
| Real-time | WebSocket |
| Agent Framework | Google ADK |
| LLM | Google Gemini |
| Search | Google Search API |

---

## Project Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                 # FastAPI app entry point
│   ├── config.py               # Environment configuration
│   │
│   ├── api/
│   │   ├── __init__.py
│   │   ├── sessions.py         # Session CRUD endpoints
│   │   ├── execution.py        # Pipeline execution endpoints
│   │   ├── interventions.py    # Human-in-the-loop endpoints
│   │   ├── results.py          # Results & export endpoints
│   │   └── websocket.py        # WebSocket handlers
│   │
│   ├── agents/
│   │   ├── __init__.py
│   │   ├── coordinator.py      # Root coordinator agent
│   │   ├── research.py         # Research agent
│   │   ├── stakeholders/
│   │   │   ├── __init__.py
│   │   │   ├── martha.py       # Real Estate agent
│   │   │   ├── derek.py        # Operations agent
│   │   │   ├── priya.py        # Finance agent
│   │   │   └── marcus.py       # Brand agent
│   │   ├── conflict.py         # Conflict detector
│   │   ├── resolution.py       # Resolution facilitator
│   │   └── synthesis.py        # Final decision agent
│   │
│   ├── models/
│   │   ├── __init__.py
│   │   ├── session.py          # Session models
│   │   ├── agent.py            # Agent event models
│   │   ├── vote.py             # Vote models
│   │   └── decision.py         # Decision models
│   │
│   ├── db/
│   │   ├── __init__.py
│   │   ├── mongodb.py          # MongoDB connection
│   │   └── repositories.py     # Data access layer
│   │
│   └── services/
│       ├── __init__.py
│       ├── pipeline.py         # Pipeline orchestration
│       ├── streaming.py        # Event streaming
│       └── research.py         # Google Search integration
│
├── tests/
├── requirements.txt
└── Dockerfile
```

---

## API Endpoints

### Session Management

#### Create Session

```http
POST /api/sessions
```

**Request Body:**
```json
{
  "address": "1847 Pearl Street, Boulder, CO 80302",
  "square_footage": 11200,
  "parking_spaces": 72,
  "lease_rate_sqft": 28,
  "additional_context": "Landlord in talks with Whole Foods"
}
```

**Response:**
```json
{
  "session_id": "sess_abc123",
  "status": "draft",
  "created_at": "2024-01-15T10:30:00Z",
  "target_location": {
    "address": "1847 Pearl Street, Boulder, CO 80302",
    "city": "Boulder",
    "state": "CO"
  }
}
```

#### Get Session

```http
GET /api/sessions/{session_id}
```

**Response:**
```json
{
  "session_id": "sess_abc123",
  "status": "completed",
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-15T11:45:00Z",
  "target_location": { ... },
  "user_context": [ ... ],
  "pipeline": {
    "research_completed_at": "2024-01-15T10:35:00Z",
    "voting_completed_at": "2024-01-15T10:50:00Z",
    "conflicts_detected": true
  },
  "final_decision": {
    "decision": "CONDITIONAL",
    "score": 74,
    "conditions": [ ... ]
  }
}
```

#### List Sessions

```http
GET /api/sessions?status=completed&limit=10
```

---

### Execution Control

#### Start Research Phase

```http
POST /api/sessions/{session_id}/start-research
```

**Request Body (optional):**
```json
{
  "additional_context": "Whole Foods nearby is closing in 6 months"
}
```

**Response:**
```json
{
  "status": "researching",
  "message": "Research phase started",
  "estimated_duration_seconds": 30
}
```

#### Start Stakeholder Review

```http
POST /api/sessions/{session_id}/start-review
```

**Response:**
```json
{
  "status": "reviewing",
  "message": "Stakeholder review started",
  "agents": ["martha_chen", "derek_thompson", "priya_sharma", "marcus_williams"]
}
```

#### Start Conflict Resolution

```http
POST /api/sessions/{session_id}/start-resolution
```

**Response:**
```json
{
  "status": "deliberating",
  "conflicts": [
    {
      "agents": ["priya_sharma", "marcus_williams"],
      "gap": 33,
      "issue": "REJECT vs STRONG_APPROVE"
    }
  ]
}
```

#### Generate Final Decision

```http
POST /api/sessions/{session_id}/generate-decision
```

---

### Human-in-the-Loop

#### Add Context

```http
POST /api/sessions/{session_id}/add-context
```

**Request Body:**
```json
{
  "context": "The Whole Foods mentioned is actually closing in 6 months",
  "applies_to": ["research", "stakeholder_review"]
}
```

#### Override Vote

```http
POST /api/sessions/{session_id}/override-vote
```

**Request Body:**
```json
{
  "agent_id": "priya_sharma",
  "new_vote": "CONDITIONAL",
  "justification": "HQ approved exception for 36-month break-even on strategic market entry"
}
```

**Response:**
```json
{
  "success": true,
  "original_vote": "REJECT",
  "new_vote": "CONDITIONAL",
  "override_recorded": true
}
```

#### Correct Research

```http
POST /api/sessions/{session_id}/correct-research
```

**Request Body:**
```json
{
  "field": "competitor_analysis.competitors[0].status",
  "original_value": "active",
  "corrected_value": "closing_q2_2024",
  "reason": "Insider information from landlord"
}
```

---

### Results & Export

#### Get Stakeholder Votes

```http
GET /api/sessions/{session_id}/votes
```

**Response:**
```json
{
  "votes": [
    {
      "stakeholder": "Martha Chen",
      "role": "VP Real Estate",
      "vote": "CONDITIONAL",
      "score": 72,
      "round": 1,
      "overridden": false
    },
    ...
  ],
  "conflicts_detected": true,
  "resolution_occurred": true
}
```

#### Get Decision Report

```http
GET /api/sessions/{session_id}/report?format=json
```

**Query Parameters:**
- `format`: `json` | `html` | `pdf`

#### Get Event Timeline

```http
GET /api/sessions/{session_id}/timeline
```

**Response:**
```json
{
  "events": [
    {
      "timestamp": "2024-01-15T10:30:00Z",
      "agent": "research",
      "event_type": "started",
      "content": "Beginning location research..."
    },
    ...
  ]
}
```

---

## WebSocket API

### Connection

```
ws://localhost:8000/api/sessions/{session_id}/stream
```

### Message Types (Server → Client)

#### Agent Started
```json
{
  "type": "agent_started",
  "agent": "martha_chen",
  "display_name": "Martha Chen",
  "role": "VP of Real Estate",
  "timestamp": "2024-01-15T10:35:00Z"
}
```

#### Agent Thinking
```json
{
  "type": "agent_thinking",
  "agent": "martha_chen",
  "content": "Analyzing parking adequacy... 72 spaces exceeds our 60-space minimum...",
  "timestamp": "2024-01-15T10:35:15Z"
}
```

#### Agent Completed
```json
{
  "type": "agent_completed",
  "agent": "martha_chen",
  "vote": {
    "vote": "CONDITIONAL",
    "score": 72,
    "summary": "Site has strong fundamentals but building age requires mitigation."
  },
  "timestamp": "2024-01-15T10:38:00Z"
}
```

#### Conflict Detected
```json
{
  "type": "conflict_detected",
  "conflicts": [
    {
      "agents": ["priya_sharma", "marcus_williams"],
      "gap": 33,
      "priya_vote": "REJECT",
      "marcus_vote": "STRONG_APPROVE"
    }
  ],
  "resolution_starting": true
}
```

#### Human Input Requested
```json
{
  "type": "human_input_requested",
  "input_type": "vote_override",
  "prompt": "Priya's REJECT is blocking consensus. Would you like to override?",
  "options": ["override", "accept", "request_reconsider"]
}
```

#### Decision Ready
```json
{
  "type": "decision_ready",
  "decision": {
    "decision": "CONDITIONAL",
    "score": 74,
    "confidence": 82,
    "conditions": [...]
  }
}
```

### Message Types (Client → Server)

#### Provide Context
```json
{
  "type": "provide_context",
  "context": "Rear alley access is available for loading"
}
```

#### Override Vote
```json
{
  "type": "override_vote",
  "agent_id": "priya_sharma",
  "new_vote": "CONDITIONAL",
  "justification": "Strategic market entry approved by HQ"
}
```

---

## FastAPI Implementation

### Main Application

```python
# app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.db.mongodb import create_indexes, close_connection
from app.api import sessions, execution, interventions, results, websocket

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await create_indexes()
    yield
    # Shutdown
    await close_connection()

app = FastAPI(
    title="TJ Launch Advisor API",
    description="Multi-agent location evaluation system",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(sessions.router, prefix="/api/sessions", tags=["Sessions"])
app.include_router(execution.router, prefix="/api/sessions", tags=["Execution"])
app.include_router(interventions.router, prefix="/api/sessions", tags=["Interventions"])
app.include_router(results.router, prefix="/api/sessions", tags=["Results"])
app.include_router(websocket.router, prefix="/api/sessions", tags=["WebSocket"])

@app.get("/health")
async def health_check():
    return {"status": "healthy"}
```

### Session Router

```python
# app/api/sessions.py
from fastapi import APIRouter, HTTPException
from app.models.session import SessionCreate, SessionResponse, SessionDetail
from app.db.repositories import SessionRepository
import uuid

router = APIRouter()
repo = SessionRepository()

@router.post("", response_model=SessionResponse)
async def create_session(session: SessionCreate):
    session_id = f"sess_{uuid.uuid4().hex[:8]}"
    created = await repo.create(session_id, session)
    return created

@router.get("/{session_id}", response_model=SessionDetail)
async def get_session(session_id: str):
    session = await repo.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session

@router.get("", response_model=list[SessionResponse])
async def list_sessions(status: str = None, limit: int = 10):
    return await repo.list(status=status, limit=limit)
```

### WebSocket Handler

```python
# app/api/websocket.py
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.services.streaming import StreamingService
import json

router = APIRouter()

class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[str, list[WebSocket]] = {}

    async def connect(self, session_id: str, websocket: WebSocket):
        await websocket.accept()
        if session_id not in self.active_connections:
            self.active_connections[session_id] = []
        self.active_connections[session_id].append(websocket)

    def disconnect(self, session_id: str, websocket: WebSocket):
        self.active_connections[session_id].remove(websocket)

    async def broadcast(self, session_id: str, message: dict):
        if session_id in self.active_connections:
            for connection in self.active_connections[session_id]:
                await connection.send_json(message)

manager = ConnectionManager()

@router.websocket("/{session_id}/stream")
async def session_stream(websocket: WebSocket, session_id: str):
    await manager.connect(session_id, websocket)
    streaming = StreamingService(session_id, manager)

    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)

            if message["type"] == "provide_context":
                await streaming.add_context(message["context"])
            elif message["type"] == "override_vote":
                await streaming.override_vote(
                    message["agent_id"],
                    message["new_vote"],
                    message["justification"]
                )

    except WebSocketDisconnect:
        manager.disconnect(session_id, websocket)
```

---

## Agent Integration

### Pipeline Orchestration

```python
# app/services/pipeline.py
from google.adk.agents import ParallelAgent, SequentialAgent
from app.agents.stakeholders import martha, derek, priya, marcus
from app.agents.conflict import conflict_detector
from app.agents.resolution import resolution_facilitator
from app.agents.synthesis import synthesis_agent

class PipelineService:
    def __init__(self, session_id: str, streaming_service):
        self.session_id = session_id
        self.streaming = streaming_service

    async def run_stakeholder_review(self, research_data: dict):
        """Run parallel stakeholder voting."""

        # Create parallel voting panel
        stakeholder_panel = ParallelAgent(
            name="stakeholder_panel",
            sub_agents=[
                martha.create_agent(research_data),
                derek.create_agent(research_data),
                priya.create_agent(research_data),
                marcus.create_agent(research_data)
            ]
        )

        # Execute with streaming callbacks
        async for event in stakeholder_panel.run_async():
            await self.streaming.broadcast_event(event)

        return stakeholder_panel.get_results()

    async def check_conflicts(self, votes: list):
        """Check for significant disagreements."""
        result = await conflict_detector.run(votes)
        return result.conflicts

    async def run_resolution(self, conflicts: list, votes: list):
        """Run conflict resolution round."""
        resolution_pipeline = SequentialAgent(
            name="resolution_pipeline",
            sub_agents=[
                resolution_facilitator.create_agent(conflicts, votes)
            ]
        )

        async for event in resolution_pipeline.run_async():
            await self.streaming.broadcast_event(event)

        return resolution_pipeline.get_results()
```

---

## Environment Variables

```bash
# .env
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/
DATABASE_NAME=traderjoes_launch_advisor
GOOGLE_API_KEY=your_gemini_api_key
GOOGLE_SEARCH_API_KEY=your_search_api_key
GOOGLE_SEARCH_CX=your_custom_search_engine_id
CORS_ORIGINS=http://localhost:3000
```

---

## Running the Server

```bash
# Development
uvicorn app.main:app --reload --port 8000

# Production
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```
