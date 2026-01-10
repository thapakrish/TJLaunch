# Architecture Overview

## Project: Trader Joe's Location Launch Advisor

**Hackathon**: Agentic Orchestration and Collaboration Hackathon
**Team Size**: 2 members
**Goal**: Build a multi-agent system that collaboratively decides whether to launch a Trader Joe's store at a specific location

---

## Quick Links

| Document | Description |
|----------|-------------|
| [AGENTS.md](./AGENTS.md) | Stakeholder agent personalities & prompts |
| [DATABASE.md](./DATABASE.md) | MongoDB schema design |
| [BACKEND.md](./BACKEND.md) | FastAPI endpoints & API design |
| [FRONTEND.md](./FRONTEND.md) | React components & UI states |
| [SCENARIOS.md](./SCENARIOS.md) | Demo scenarios |
| [LOG.md](./LOG.md) | Decisions & progress log |

---

## Executive Summary

We're building a **Product Launch War Room** - an AI-powered decision-making system where four specialized agents with distinct personalities collaborate to evaluate whether Trader Joe's should open a new store at a proposed location.

**Key Differentiators:**
- **Visible Agent Deliberation**: Watch agents "think out loud" and debate in real-time
- **Distinct Agent Personalities**: Each stakeholder has a unique perspective and decision-making style
- **Human-in-the-Loop**: Users can inject context, override votes, and guide the discussion
- **Explainable Decisions**: Full audit trail of how and why decisions were made
- **MongoDB-Powered Memory**: Persistent state, real-time sync, and historical analysis

---

## Confirmed Technical Stack

| Component | Technology | Notes |
|-----------|------------|-------|
| **LLM Provider** | Google Gemini | Via Google ADK |
| **Agent Framework** | Google ADK | SequentialAgent, ParallelAgent patterns |
| **Research Data** | Google Search API | Live web search for location data |
| **Deliberation** | Hybrid Model | Independent voting + conflict resolution |
| **Backend** | FastAPI | Async, WebSocket support |
| **Database** | MongoDB | Document model for agent state |
| **Frontend** | React + Tailwind + shadcn/ui | Real-time agent visualization |

---

## The Trader Joe's Launch Challenge

Opening a new Trader Joe's store involves evaluating multiple dimensions:

### 1. Real Estate & Location
- Site visibility, accessibility, parking (min 50-80 spaces)
- Size requirements: 10,000-15,000 sq ft typical
- Lease terms, building condition, zoning

### 2. Market Viability
- Population density: 50,000+ within 10-min drive
- Income threshold: Median household $60K+
- Education levels, demand signals (petitions, social media)

### 3. Operations
- Supply chain: Distance to distribution center
- Labor market: Availability, wage rates
- Regulations: Zoning, liquor licenses, permits

### 4. Financials
- Startup costs: $2-5M typical
- Break-even: 18-24 months target
- Revenue projections based on comparable stores

### 5. Brand & Community
- Community enthusiasm, brand alignment
- Competition response, local partnerships

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              ROOT COORDINATOR AGENT                              │
│  - Manages conversation flow                                                    │
│  - Triggers research and stakeholder reviews                                    │
│  - Handles human input integration                                              │
└─────────────────────────────────────────────────────────────────────────────────┘
                                        │
                    ┌───────────────────┼───────────────────┐
                    ▼                   ▼                   ▼
        ┌───────────────────┐ ┌─────────────────┐ ┌─────────────────────┐
        │   INTAKE AGENT    │ │ RESEARCH AGENT  │ │  DECISION PIPELINE  │
        │                   │ │                 │ │                     │
        │ Parses location   │ │ Google Search   │ │ Hybrid Deliberation │
        │ and validates     │ │ API for live    │ │ + Synthesis         │
        └───────────────────┘ └─────────────────┘ └─────────────────────┘
                                                            │
                                                            ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                        HYBRID DELIBERATION PIPELINE                              │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│  ROUND 1: INDEPENDENT VOTING (ParallelAgent)                                   │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐               │
│  │   MARTHA    │ │    DEREK    │ │   PRIYA     │ │   MARCUS    │               │
│  │ Real Estate │ │ Operations  │ │  Finance    │ │   Brand     │               │
│  │  Score: 72  │ │  Score: 78  │ │  Score: 58  │ │  Score: 91  │               │
│  │ CONDITIONAL │ │  APPROVE    │ │  REJECT ⚠️  │ │ STRONG APP  │               │
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘               │
│                                        │                │                       │
│                                        └───────┬────────┘                       │
│                                                ▼                                 │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │  CONFLICT DETECTOR                                                       │   │
│  │  Gap: 33 points (Priya 58 vs Marcus 91) → TRIGGER RESOLUTION             │   │
│  └─────────────────────────────────────────────────────────────────────────┘   │
│                                        │                                        │
│                                        ▼                                        │
│  ROUND 2: CONFLICT RESOLUTION (only conflicting agents)                        │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │  PRIYA sees Marcus's position → responds → may SHIFT or MAINTAIN        │   │
│  │  MARCUS sees Priya's concerns → responds → may ADD CONDITIONS           │   │
│  └─────────────────────────────────────────────────────────────────────────┘   │
│                                        │                                        │
│           ▲                            ▼                                        │
│   [HUMAN-IN-THE-LOOP]       ┌─────────────────────┐                            │
│   - Override votes          │  SYNTHESIS AGENT    │                            │
│   - Add context             │  Final GO/NO-GO     │                            │
│   - Break deadlocks         └─────────────────────┘                            │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## Hybrid Deliberation Model

We use a **Hybrid Deliberation** approach: independent voting followed by conflict resolution when agents disagree significantly.

### Round 1: Independent Voting (Parallel)
- Each agent evaluates WITHOUT seeing other agents' opinions
- Prevents groupthink, ensures diverse perspectives
- All 4 agents run in parallel via `ParallelAgent`

### Conflict Detection
| Scenario | Trigger Resolution? |
|----------|---------------------|
| All agents within 20 points | No |
| One REJECT with others APPROVE | **Yes** |
| Score gap > 25 points | **Yes** |
| STRONG APPROVE vs CONDITIONAL | No |
| Multiple REJECT votes | No (clear rejection) |

### Round 2: Conflict Resolution (Sequential)
- Only conflicting agents participate
- Each sees the other's position and reasoning
- Can MAINTAIN, SHIFT vote, or ADD CONDITIONS
- Creates audit trail of deliberation

### Round 3: Synthesis
- Consolidates all positions (original + updated)
- Notes who shifted and why
- Generates final GO / NO-GO / CONDITIONAL decision

---

## Human-in-the-Loop Touchpoints

| Touchpoint | When | Purpose |
|------------|------|---------|
| **Context Injection** | Before research | Provide insider knowledge |
| **Research Review** | After research | Correct errors, add info |
| **Mid-Deliberation** | During voting | React to agent concerns |
| **Vote Override** | After voting | Override with justification |
| **Pre-Decision** | Before synthesis | Final considerations |

---

## Implementation Phases

See **[PHASES.md](./PHASES.md)** for the complete development plan using vertical slices.

Each phase delivers testable end-to-end functionality with both backend and frontend:

1. **Session Management** - Create/list sessions with UI
2. **Research Phase** - Research agent + display results
3. **Stakeholder Voting** - 4 agents + real-time agent cards
4. **Conflict Resolution** - Detection + deliberation UI
5. **Final Decision** - Synthesis + decision display
6. **Human-in-the-Loop** - Context injection + vote override
7. **Polish & Demo Mode** - Pre-loaded scenarios, animations

---

*See individual documentation files for detailed specifications.*
