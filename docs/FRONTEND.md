# Frontend (React + Tailwind + shadcn/ui)

This document defines the frontend architecture, components, and UI states.

---

## Tech Stack

| Component | Technology |
|-----------|------------|
| Framework | React 18 (Next.js) |
| Styling | Tailwind CSS |
| Components | shadcn/ui |
| State | React Query + Zustand |
| Real-time | WebSocket |
| Icons | Lucide React |

---

## Project Structure

```
frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx                    # Landing / Create session
│   │   ├── session/
│   │   │   └── [id]/
│   │   │       └── page.tsx            # Main session view
│   │   └── history/
│   │       └── page.tsx                # Past sessions
│   │
│   ├── components/
│   │   ├── ui/                         # shadcn/ui components
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── input.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── progress.tsx
│   │   │   └── ...
│   │   │
│   │   ├── session/
│   │   │   ├── SessionCreate.tsx       # Location input form
│   │   │   ├── SessionHeader.tsx       # Status, progress bar
│   │   │   └── SessionTimeline.tsx     # Full event history
│   │   │
│   │   ├── agents/
│   │   │   ├── AgentCard.tsx           # Individual agent display
│   │   │   ├── AgentThinking.tsx       # Real-time thinking stream
│   │   │   ├── AgentVoteDisplay.tsx    # Vote result with score
│   │   │   ├── AgentPanel.tsx          # 4-agent grid layout
│   │   │   └── AgentAvatar.tsx         # Agent avatar component
│   │   │
│   │   ├── human-loop/
│   │   │   ├── ContextInput.tsx        # Add context modal
│   │   │   ├── VoteOverride.tsx        # Override vote modal
│   │   │   ├── ResearchReview.tsx      # Review/correct research
│   │   │   └── InterventionBanner.tsx  # "Agent needs input" alert
│   │   │
│   │   ├── decision/
│   │   │   ├── DecisionSummary.tsx     # Final GO/NO-GO display
│   │   │   ├── ConflictAnalysis.tsx    # Conflict visualization
│   │   │   ├── RequirementsList.tsx    # Consolidated conditions
│   │   │   ├── VotingSummary.tsx       # Vote breakdown
│   │   │   └── NextSteps.tsx           # Action items
│   │   │
│   │   └── shared/
│   │       ├── ScoreBadge.tsx          # Score display (0-100)
│   │       ├── VoteChip.tsx            # APPROVE/REJECT chip
│   │       ├── ConfidenceMeter.tsx     # Confidence bar
│   │       └── StatusIndicator.tsx     # Pipeline status
│   │
│   ├── hooks/
│   │   ├── useSession.ts               # Session data fetching
│   │   ├── useSessionStream.ts         # WebSocket connection
│   │   ├── useAgentState.ts            # Agent state management
│   │   └── useInterventions.ts         # Human input handling
│   │
│   ├── lib/
│   │   ├── api.ts                      # API client
│   │   ├── websocket.ts                # WebSocket client
│   │   └── utils.ts                    # Utility functions
│   │
│   └── types/
│       ├── session.ts
│       ├── agent.ts
│       ├── vote.ts
│       └── decision.ts
│
├── public/
│   └── avatars/
│       ├── martha.png
│       ├── derek.png
│       ├── priya.png
│       └── marcus.png
│
├── tailwind.config.js
└── package.json
```

---

## Key Components

### AgentCard

Displays a single stakeholder agent with real-time status updates.

```tsx
// components/agents/AgentCard.tsx
import { Card, CardHeader, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AgentAvatar } from "./AgentAvatar"
import { AgentThinking } from "./AgentThinking"
import { AgentVoteDisplay } from "./AgentVoteDisplay"
import { VoteChip } from "../shared/VoteChip"

interface AgentCardProps {
  agent: {
    id: string
    name: string
    role: string
    avatar: string
  }
  status: "pending" | "thinking" | "completed"
  thinkingContent?: string[]
  vote?: {
    vote: string
    score: number
    summary: string
  }
  overridden?: boolean
}

export function AgentCard({ agent, status, thinkingContent, vote, overridden }: AgentCardProps) {
  return (
    <Card className={`relative ${status === "thinking" ? "ring-2 ring-blue-500" : ""}`}>
      <CardHeader className="flex flex-row items-center gap-3 pb-2">
        <AgentAvatar src={agent.avatar} name={agent.name} />
        <div className="flex-1">
          <h3 className="font-semibold">{agent.name}</h3>
          <p className="text-sm text-muted-foreground">{agent.role}</p>
        </div>
        {status === "completed" && vote && (
          <VoteChip vote={vote.vote} overridden={overridden} />
        )}
      </CardHeader>

      <CardContent>
        {status === "pending" && (
          <p className="text-sm text-muted-foreground">Waiting for research data...</p>
        )}

        {status === "thinking" && thinkingContent && (
          <AgentThinking content={thinkingContent} />
        )}

        {status === "completed" && vote && (
          <AgentVoteDisplay vote={vote} />
        )}
      </CardContent>

      {overridden && (
        <Badge variant="outline" className="absolute top-2 right-2 text-orange-600">
          Overridden
        </Badge>
      )}
    </Card>
  )
}
```

### AgentThinking

Displays real-time agent thinking with streaming text.

```tsx
// components/agents/AgentThinking.tsx
import { useEffect, useRef } from "react"

interface AgentThinkingProps {
  content: string[]
}

export function AgentThinking({ content }: AgentThinkingProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight
    }
  }, [content])

  return (
    <div
      ref={containerRef}
      className="h-32 overflow-y-auto bg-muted/50 rounded-md p-3 font-mono text-sm"
    >
      {content.map((line, i) => (
        <div key={i} className="text-muted-foreground">
          &gt; {line}
        </div>
      ))}
      <span className="animate-pulse">▌</span>
    </div>
  )
}
```

### VoteChip

Displays vote type with appropriate color coding.

```tsx
// components/shared/VoteChip.tsx
import { Badge } from "@/components/ui/badge"
import { Check, X, AlertCircle, CheckCheck } from "lucide-react"

interface VoteChipProps {
  vote: string
  overridden?: boolean
}

const voteConfig = {
  STRONG_APPROVE: { color: "bg-green-600", icon: CheckCheck, label: "Strong Approve" },
  APPROVE: { color: "bg-green-500", icon: Check, label: "Approve" },
  CONDITIONAL: { color: "bg-yellow-500", icon: AlertCircle, label: "Conditional" },
  REJECT: { color: "bg-red-500", icon: X, label: "Reject" },
}

export function VoteChip({ vote, overridden }: VoteChipProps) {
  const config = voteConfig[vote as keyof typeof voteConfig]
  const Icon = config.icon

  return (
    <Badge className={`${config.color} text-white ${overridden ? "opacity-60" : ""}`}>
      <Icon className="w-3 h-3 mr-1" />
      {config.label}
    </Badge>
  )
}
```

### VoteOverride Modal

Modal for human to override an agent's vote.

```tsx
// components/human-loop/VoteOverride.tsx
import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { VoteChip } from "../shared/VoteChip"

interface VoteOverrideProps {
  open: boolean
  onClose: () => void
  agent: {
    name: string
    role: string
    vote: string
    score: number
  }
  onSubmit: (newVote: string, justification: string) => void
}

export function VoteOverride({ open, onClose, agent, onSubmit }: VoteOverrideProps) {
  const [newVote, setNewVote] = useState("")
  const [justification, setJustification] = useState("")

  const handleSubmit = () => {
    if (newVote && justification.length > 20) {
      onSubmit(newVote, justification)
      onClose()
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Override Vote: {agent.name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">Current Vote:</span>
            <VoteChip vote={agent.vote} />
            <span className="text-sm">Score: {agent.score}/100</span>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">New Vote</label>
            <Select value={newVote} onValueChange={setNewVote}>
              <SelectTrigger>
                <SelectValue placeholder="Select new vote..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="STRONG_APPROVE">Strong Approve</SelectItem>
                <SelectItem value="APPROVE">Approve</SelectItem>
                <SelectItem value="CONDITIONAL">Conditional</SelectItem>
                <SelectItem value="REJECT">Reject</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              Justification <span className="text-red-500">*</span>
            </label>
            <Textarea
              placeholder="Explain why you're overriding this vote. This will be recorded in the audit trail."
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              rows={4}
            />
            <p className="text-xs text-muted-foreground">
              Minimum 20 characters required
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            onClick={handleSubmit}
            disabled={!newVote || justification.length < 20}
          >
            Submit Override
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

### DecisionSummary

Displays the final decision with visual emphasis.

```tsx
// components/decision/DecisionSummary.tsx
import { Card, CardContent } from "@/components/ui/card"
import { Check, X, AlertCircle } from "lucide-react"

interface DecisionSummaryProps {
  decision: {
    decision: "GO" | "NO_GO" | "CONDITIONAL"
    score: number
    confidence: number
    rationale: string
  }
}

const decisionConfig = {
  GO: {
    color: "bg-green-500",
    borderColor: "border-green-500",
    icon: Check,
    label: "GO",
    emoji: "🚀"
  },
  NO_GO: {
    color: "bg-red-500",
    borderColor: "border-red-500",
    icon: X,
    label: "NO-GO",
    emoji: "❌"
  },
  CONDITIONAL: {
    color: "bg-yellow-500",
    borderColor: "border-yellow-500",
    icon: AlertCircle,
    label: "CONDITIONAL",
    emoji: "🟡"
  },
}

export function DecisionSummary({ decision }: DecisionSummaryProps) {
  const config = decisionConfig[decision.decision]
  const Icon = config.icon

  return (
    <Card className={`border-4 ${config.borderColor}`}>
      <CardContent className="pt-6">
        <div className="text-center space-y-4">
          <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full ${config.color}`}>
            <Icon className="w-10 h-10 text-white" />
          </div>

          <div>
            <h2 className="text-3xl font-bold">
              {config.emoji} {config.label} {config.emoji}
            </h2>
            <p className="text-muted-foreground mt-1">
              Score: {decision.score}/100 | Confidence: {decision.confidence}%
            </p>
          </div>

          <p className="text-sm max-w-md mx-auto">
            {decision.rationale}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
```

---

## UI States

### State: Researching

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  🔍 Research Agent                                               [Running] │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━          │
│                                                                             │
│  > Searching for Boulder, CO demographics...                               │
│  > Found: Population 105,000, Median Income $95,000                        │
│  > Searching for nearby competitors...                                     │
│  > Found: Whole Foods (0.3mi), Sprouts (1.2mi)                            │
│  > Analyzing social media signals...                                       │
│  > ▌                                                                       │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────┐           │
│  │ 💡 Add Context                                              │           │
│  │ [The Whole Foods is actually closing in 6 months...     ]  │           │
│  │ [Add Context]                                               │           │
│  └─────────────────────────────────────────────────────────────┘           │
└─────────────────────────────────────────────────────────────────────────────┘
```

### State: Stakeholder Review

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  STAKEHOLDER REVIEW                                        2 of 4 complete │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────┐  ┌─────────────────────────┐                  │
│  │ 👩‍💼 Martha Chen          │  │ 👨‍💼 Derek Thompson       │                  │
│  │ Real Estate             │  │ Operations              │                  │
│  │                         │  │                         │                  │
│  │ [🔄 Analyzing...]       │  │ [✅ APPROVE]            │                  │
│  │                         │  │ Score: 78/100           │                  │
│  │ > Evaluating parking... │  │                         │                  │
│  │ > 72 spaces found       │  │ "Logistics work well."  │                  │
│  │ > ▌                     │  │                         │                  │
│  └─────────────────────────┘  └─────────────────────────┘                  │
│                                                                             │
│  ┌─────────────────────────┐  ┌─────────────────────────┐                  │
│  │ 👩‍💼 Priya Sharma         │  │ 👨‍💼 Marcus Williams      │                  │
│  │ Finance                 │  │ Brand & Community       │                  │
│  │                         │  │                         │                  │
│  │ [⏳ Pending]            │  │ [⏳ Pending]            │                  │
│  └─────────────────────────┘  └─────────────────────────┘                  │
└─────────────────────────────────────────────────────────────────────────────┘
```

### State: Conflict Detected

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ⚠️ CONFLICT DETECTED                                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │  Priya (REJECT: 58) ←――――― 33 point gap ―――――→ Marcus (STRONG: 91) │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  Starting conflict resolution round...                                     │
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │ Priya is reviewing Marcus's position...                             │   │
│  │ > "I acknowledge the community enthusiasm, but..."                  │   │
│  │ > ▌                                                                 │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  [Add Context] [Override Priya's Vote] [Let Resolution Continue]          │
└─────────────────────────────────────────────────────────────────────────────┘
```

### State: Decision Ready

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    ╔═══════════════════════════════════╗                   │
│                    ║   🟡 CONDITIONAL APPROVAL         ║                   │
│                    ║   Score: 74/100  Confidence: 82%  ║                   │
│                    ╚═══════════════════════════════════╝                   │
│                                                                             │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │ VOTING SUMMARY                                                      │    │
│  │                                                                     │    │
│  │  Martha (Real Estate)   ●●●●●●●○○○ 72  CONDITIONAL                 │    │
│  │  Derek (Operations)     ●●●●●●●●○○ 78  APPROVE                     │    │
│  │  Priya (Finance)        ●●●●●●○○○○ 62  CONDITIONAL (shifted)       │    │
│  │  Marcus (Community)     ●●●●●●●●●○ 91  STRONG APPROVE              │    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                                                             │
│  ┌────────────────────────────────────────────────────────────────────┐    │
│  │ CONDITIONS FOR APPROVAL                                             │    │
│  │  □ Landlord contributes $100K to HVAC replacement                  │    │
│  │  □ Secure wage adjustment approval for Boulder market              │    │
│  │  □ Complete liquor license application within 30 days              │    │
│  └────────────────────────────────────────────────────────────────────┘    │
│                                                                             │
│  [Export PDF] [Share Link] [Start New Evaluation]                          │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## WebSocket Hook

```tsx
// hooks/useSessionStream.ts
import { useEffect, useRef, useCallback, useState } from "react"

interface AgentEvent {
  type: string
  agent?: string
  content?: string
  vote?: any
  timestamp: string
}

export function useSessionStream(sessionId: string) {
  const [events, setEvents] = useState<AgentEvent[]>([])
  const [connected, setConnected] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)

  useEffect(() => {
    const ws = new WebSocket(`ws://localhost:8000/api/sessions/${sessionId}/stream`)

    ws.onopen = () => setConnected(true)
    ws.onclose = () => setConnected(false)

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      setEvents((prev) => [...prev, data])
    }

    wsRef.current = ws

    return () => {
      ws.close()
    }
  }, [sessionId])

  const sendMessage = useCallback((message: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message))
    }
  }, [])

  const addContext = useCallback((context: string) => {
    sendMessage({ type: "provide_context", context })
  }, [sendMessage])

  const overrideVote = useCallback((agentId: string, newVote: string, justification: string) => {
    sendMessage({ type: "override_vote", agent_id: agentId, new_vote: newVote, justification })
  }, [sendMessage])

  return {
    events,
    connected,
    addContext,
    overrideVote,
  }
}
```

---

## Color Palette

| Element | Color | Tailwind Class |
|---------|-------|----------------|
| Strong Approve | Green 600 | `bg-green-600` |
| Approve | Green 500 | `bg-green-500` |
| Conditional | Yellow 500 | `bg-yellow-500` |
| Reject | Red 500 | `bg-red-500` |
| Thinking | Blue 500 | `ring-blue-500` |
| Pending | Gray 400 | `text-gray-400` |
| Override | Orange 600 | `text-orange-600` |

---

## Running the Frontend

```bash
# Install dependencies
npm install

# Development
npm run dev

# Production build
npm run build
npm start
```
