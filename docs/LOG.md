# Project Log

This document tracks key decisions, progress, and learnings throughout the hackathon project.

---

## Project Overview

**Project Name**: TJ Launch Advisor
**Team Size**: 2
**Hackathon**: Agentic Orchestration and Collaboration Hackathon
**Goal**: Build a multi-agent collaboration system that decides if and how to launch a Trader Joe's store at a given location

---

## Tech Stack Decisions

| Component | Decision | Rationale |
|-----------|----------|-----------|
| LLM | Google Gemini | Hackathon sponsor, ADK integration |
| Agent Framework | Google ADK | Learning goal, orchestration patterns |
| Backend | FastAPI | Async support, WebSocket, Python ecosystem |
| Database | MongoDB | Flexible schema for agent events, sponsor |
| Frontend | React + Tailwind + shadcn/ui | Rapid prototyping, modern UI |
| Research | Google Search API | Real data for demo authenticity |

---

## Architecture Decisions

### Decision 1: Hybrid Deliberation Model

**Date**: Session 1
**Decision**: Use hybrid approach (parallel voting + conflict resolution round)
**Alternatives Considered**:
1. Pure multi-turn deliberation (agents discuss until consensus)
2. Independent voting only (no interaction)
3. Hybrid (independent vote → conflict detection → resolution round)

**Rationale**:
- Hybrid captures realistic decision-making
- Parallel voting is efficient and demonstrable
- Resolution round shows interesting agent interaction
- Provides natural human intervention points

### Decision 2: Four Stakeholder Agents

**Date**: Session 1
**Decision**: Create 4 distinct stakeholder personas
**Agents**:
1. Martha Chen - VP Real Estate (conservative, data-driven)
2. Derek Thompson - COO (pragmatic, operations-focused)
3. Priya Sharma - Finance Director (skeptical, numbers-first)
4. Marcus Williams - VP Brand (enthusiastic, community-focused)

**Rationale**:
- Covers key dimensions of location decision
- Creates natural conflicts for resolution demo
- Each has distinct personality for engaging UX

### Decision 3: Human-in-the-Loop Touchpoints

**Date**: Session 1
**Decision**: Three intervention types
1. Context injection (add information agents missed)
2. Vote override (with justification audit trail)
3. Research correction (fix factual errors)

**Rationale**:
- Demonstrates human oversight of AI decisions
- Creates engaging demo interactions
- Maintains audit trail for transparency

### Decision 4: Custom FastAPI + ADK Agents (Option C)

**Date**: Session 2
**Decision**: Build custom FastAPI backend that uses ADK agents internally
**Alternatives Considered**:
1. `adk web` - Built-in chat UI (too generic for our "war room" experience)
2. `adk api_server` + Custom React (limited WebSocket streaming control)
3. Custom FastAPI wrapping ADK agents (full control) ✓

**Rationale**:
- Need custom UI with 4 parallel agent cards, not a chat interface
- Need fine-grained WebSocket control for real-time "thinking" streams
- Need direct MongoDB integration for session persistence
- Still use ADK patterns internally (LlmAgent, ParallelAgent, SequentialAgent)
- Pattern follows deep-search and realtime-conversational-agent examples

### Decision 5: MongoDB Schema Design

**Date**: Session 1
**Decision**: Five collections with event sourcing pattern
- `sessions`: Main session state
- `agent_events`: All agent activity (streaming)
- `stakeholder_votes`: Voting records with history
- `human_interventions`: All human actions
- `research_data`: Cached research results

**Rationale**:
- Event sourcing enables replay and audit
- Separate collections for query optimization
- Flexible schema for evolving agent outputs

---

## ADK Patterns Learned

### Pattern 1: ParallelAgent for Concurrent Execution

```python
stakeholder_panel = ParallelAgent(
    name="stakeholder_panel",
    sub_agents=[martha, derek, priya, marcus]
)
```

**Use Case**: Run all 4 stakeholders simultaneously for efficient voting

### Pattern 2: SequentialAgent for Ordered Pipeline

```python
resolution_pipeline = SequentialAgent(
    name="resolution",
    sub_agents=[conflict_detector, resolution_facilitator, synthesis]
)
```

**Use Case**: Conflict detection → resolution → final decision

### Pattern 3: AgentTool for Agent-as-Tool

```python
research_tool = AgentTool(agent=research_agent)
coordinator = Agent(tools=[research_tool])
```

**Use Case**: Coordinator can invoke specialized research agent

### Pattern 4: Callbacks for Event Streaming

```python
async for event in agent.run_async():
    await websocket.send_json(event)
```

**Use Case**: Stream agent thinking to frontend in real-time

### Pattern 5: Pydantic Output Schemas

```python
class StakeholderVote(BaseModel):
    vote: VoteType
    score: int
    concerns: List[Concern]
```

**Use Case**: Structured, validated agent outputs

---

## Progress Log

### Session 1 - Project Setup

- [x] Created .env file for secrets
- [x] Fixed MongoDB connection (URL-encoded password)
- [x] Added python-dotenv dependency
- [x] Explored ADK sample agents for patterns
- [x] Made tech stack decisions
- [x] Designed system architecture
- [x] Created documentation structure

### Session 2 - Phase 1 Implementation (In Progress)

- [x] Decided on Option C: Custom FastAPI + ADK agents
- [x] Created PHASES.md with vertical slice development plan
- [ ] Set up backend/ directory with FastAPI skeleton
- [ ] Implement MongoDB connection module
- [ ] Create session CRUD endpoints
- [ ] Set up frontend/ with React + Vite + Tailwind + shadcn
- [ ] Build landing page and session creation form
- [ ] Build sessions list and detail pages

### Future Sessions (Following PHASES.md)

See [PHASES.md](./PHASES.md) for the complete vertical slice plan:
- Phase 2: Research Phase (agent + UI display)
- Phase 3: Stakeholder Voting (4 agents + real-time cards)
- Phase 4: Conflict Resolution (detection + deliberation UI)
- Phase 5: Final Decision (synthesis + decision display)
- Phase 6: Human-in-the-Loop (context injection + vote override)
- Phase 7: Polish & Demo Mode

---

## Key Learnings

### Learning 1: State Sharing in Multi-Agent Systems

ADK provides multiple mechanisms:
1. `output_key` - Share output via session state
2. `tool_context.state` - Mutable shared dictionary
3. Callbacks - Push events as they happen
4. Prompt injection - Pass state as context

**Insight**: Choose based on whether sharing is synchronous or async, and whether agents need to modify shared state.

### Learning 2: Conflict Detection Thresholds

After reviewing ADK samples, we defined:
- Score gap > 25 points = conflict
- REJECT vs APPROVE = automatic conflict
- Any REJECT creates CONDITIONAL outcome at best

**Insight**: Thresholds should be tunable based on domain requirements.

### Learning 3: Personality in Agent Prompts

Strong agent personalities require:
1. Background/archetype definition
2. Communication style guidelines
3. Specific phrases they would use
4. Explicit biases (what they favor/worry about)

**Insight**: Personality makes agent outputs more engaging and consistent.

---

## Open Questions

1. **Demo Mode**: Should we pre-compute responses for reliable demos?
2. **Rate Limiting**: How to handle Google Search API limits during demo?
3. **Caching**: How long to cache research data for a session?
4. **Error Recovery**: What happens if an agent fails mid-pipeline?

---

## Resources

### ADK Samples Referenced

| Sample | Key Pattern Learned |
|--------|-------------------|
| Financial Advisor | Multi-criteria sequential analysis |
| Cookie Scheduler | SequentialAgent, tool_context.state |
| Parallel Task Agent | ParallelAgent, mixed orchestration |
| Medical Pre-Auth | Binary decisions, AgentTool |
| Marketing Agency | Agent-as-tool pattern |
| Retail AI Location | 7-agent pipeline, callbacks |

### Documentation Files

| File | Description |
|------|-------------|
| ARCHITECTURE.md | High-level system overview |
| AGENTS.md | Stakeholder personalities & prompts |
| DATABASE.md | MongoDB schema design |
| BACKEND.md | FastAPI endpoints & WebSocket |
| FRONTEND.md | React components & UI states |
| SCENARIOS.md | Demo scenarios & scripts |
| LOG.md | This file - decisions & progress |

---

## Notes for Next Session

1. Start with backend skeleton - get FastAPI + MongoDB connected
2. Implement one agent end-to-end before parallelizing
3. Test WebSocket streaming early - it's critical for UX
4. Keep demo scenarios loaded for quick testing
