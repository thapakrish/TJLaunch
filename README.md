# TJ Launch Advisor

A multi-agent collaboration system that evaluates whether to launch a Trader Joe's store at a given location.

Built for the **Agentic Orchestration and Collaboration Hackathon** using Google ADK + MongoDB.

## Overview

This system uses 4 AI stakeholder agents with distinct personalities to evaluate potential store locations through a structured pipeline:

```
Research → Stakeholder Voting → Conflict Resolution → Final Decision
```

### Stakeholder Agents

| Agent | Role | Personality | Focus |
|-------|------|-------------|-------|
| Martha Chen | VP Real Estate | Conservative, data-driven | Site selection, lease terms, market saturation |
| Derek Thompson | COO | Pragmatic executor | Operations, supply chain, staffing |
| Priya Sharma | Finance Director | Skeptical numbers person | ROI, lease costs, revenue projections |
| Marcus Williams | VP Brand | Enthusiastic champion | Community fit, brand alignment, local demand |

The agents vote independently (STRONG_APPROVE, APPROVE, CONDITIONAL, REJECT), then enter conflict resolution if they disagree significantly. Humans can inject context at any stage.

## Features

- **Research Phase**: Automated market research gathering demographics, competitor analysis, demand signals, and labor market data
- **Real-time Agent Activity**: Live streaming of agent thinking and reasoning via WebSocket
- **Tabbed Activity Timeline**: View each agent's reasoning process separately with full content display
- **Visual Pipeline Progress**: 4-stage progress tracker with completion timestamps
- **Vote Summary**: Color-coded vote distribution with average scores
- **Report Export**: Generate and download HTML reports or print as PDF
- **SSE Research Streaming**: Real-time progress updates during research phase

## Tech Stack

| Layer | Technology |
|-------|------------|
| **LLM** | Google Gemini 2.0 Flash via ADK |
| **Backend** | FastAPI + WebSocket + SSE |
| **Database** | MongoDB Atlas |
| **Frontend** | React 19 + Vite + TypeScript |
| **Styling** | Tailwind CSS 4 + shadcn/ui |
| **Research** | Google Search API (optional) |

## Project Structure

```
mongohack/
├── backend/
│   └── app/
│       ├── api/
│       │   ├── sessions.py      # Session & research endpoints
│       │   └── voting.py        # Voting & decision endpoints
│       ├── agents/
│       │   ├── research_agent.py
│       │   ├── stakeholder_agents.py
│       │   └── decision_agent.py
│       ├── db/
│       │   └── mongodb.py       # Database connection
│       ├── schemas/             # Pydantic models
│       └── main.py              # FastAPI app
├── frontend/
│   └── src/
│       ├── components/
│       │   ├── ActivityTimeline.tsx   # Tabbed agent activity view
│       │   ├── AgentCard.tsx          # Individual agent status
│       │   ├── DecisionCard.tsx       # Final decision display
│       │   ├── PipelineProgress.tsx   # 4-stage progress tracker
│       │   ├── ResearchCard.tsx       # Research data display
│       │   ├── ReportExport.tsx       # HTML/PDF export
│       │   └── VotingSummary.tsx      # Vote distribution bar
│       ├── pages/
│       │   ├── SessionDetail.tsx      # Main evaluation page
│       │   ├── SessionCreate.tsx      # New session form
│       │   └── SessionList.tsx        # Session listing
│       └── lib/
│           └── api.ts                 # API client & types
├── docs/                        # Documentation
└── test_services.py             # Service configuration test
```

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- MongoDB Atlas account (or local MongoDB)
- Google API key (for Gemini)

### 1. Clone and Install

```bash
# Backend dependencies
cd backend
uv sync

# Frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment

Create a `.env` file in the project root:

```env
# MongoDB
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/
DATABASE_NAME=tj_launch_advisor

# Google Gemini (required)
GOOGLE_API_KEY=your_gemini_api_key

# Google Custom Search (optional - uses mock data if not set)
GOOGLE_SEARCH_API_KEY=your_search_api_key
GOOGLE_SEARCH_CX=your_custom_search_engine_id
```

### 3. Test Services

```bash
uv run python test_services.py
```

### 4. Run the Application

```bash
# Terminal 1: Backend
cd backend
uv run uvicorn app.main:app --reload --port 8000

# Terminal 2: Frontend
cd frontend
npm run dev
```

Access the application at http://localhost:5173

## API Endpoints

### Sessions
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/sessions` | Create new session |
| GET | `/api/sessions` | List all sessions |
| GET | `/api/sessions/{id}` | Get session details |
| DELETE | `/api/sessions/{id}` | Delete session |

### Research
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/sessions/{id}/start-research` | Start research phase |
| GET | `/api/sessions/{id}/research` | Get research data |
| GET | `/api/sessions/{id}/research/stream` | SSE stream for progress |

### Voting
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/sessions/{id}/start-review` | Start stakeholder voting |
| GET | `/api/sessions/{id}/votes` | Get all votes |
| WS | `/api/sessions/{id}/stream` | WebSocket for live events |

### Decision
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/sessions/{id}/generate-decision` | Generate final decision |
| GET | `/api/sessions/{id}/decision` | Get decision |

## Demo Scenarios

The system includes mock data for three demo locations:

### 1. Boulder, CO - Strong Fit
- High income demographics ($95k median)
- Strong petition support (12,847 signatures)
- 2 competitors (MEDIUM saturation)
- Expected outcome: APPROVE with conditions

### 2. Phoenix, AZ - Financial Challenge
- Large population (1.68M)
- Lower income ($72k median)
- 3 competitors (HIGH saturation)
- Expected outcome: CONDITIONAL or REJECT

### 3. Brooklyn, NY - Operational Challenge
- Very high demand (28,500 petitions)
- Limited parking (12 spaces)
- High lease rate ($85/sqft)
- Expected outcome: CONDITIONAL with concerns

## MongoDB Collections

| Collection | Purpose |
|------------|---------|
| `sessions` | Session metadata and pipeline state |
| `research_data` | Market research results |
| `stakeholder_votes` | Individual agent votes |
| `agent_events` | Real-time agent activity log |
| `human_interventions` | Human context injections |

## Documentation

See the `docs/` folder for detailed documentation:

| Document | Description |
|----------|-------------|
| [PHASES.md](docs/PHASES.md) | Development phases |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture |
| [AGENTS.md](docs/AGENTS.md) | Agent personalities & prompts |
| [DATABASE.md](docs/DATABASE.md) | MongoDB schema |
| [BACKEND.md](docs/BACKEND.md) | API documentation |
| [FRONTEND.md](docs/FRONTEND.md) | UI components |
| [SCENARIOS.md](docs/SCENARIOS.md) | Demo scenarios |

## UI Components

### Pipeline Progress
Visual 4-stage tracker showing Research → Voting → Resolution → Decision with completion timestamps.

### Activity Timeline
Tabbed view showing each agent's thinking process:
- Full thinking content display
- Reasoning cards with sentiment indicators
- Color-coded by agent and sentiment
- Auto-scrolling with live updates

### Research Card
Expandable research summary showing:
- Demographics (population, income, age)
- Competitor analysis
- Demand signals (petitions, social media)
- Labor market data

### Vote Summary
Color-coded vote distribution bar with:
- Individual vote badges
- Average score
- Confidence metrics
- Conflict indicator

### Report Export
Generate downloadable reports:
- HTML format with professional styling
- Print/Save as PDF
- Preview modal

## License

MIT
