import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Brain, TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import type { AgentEvent, ReasoningStep } from '@/lib/api';

interface ThinkingPanelProps {
  agentId: string;
  agentName: string;
  events: AgentEvent[];
  isThinking: boolean;
}

const sentimentColors = {
  positive: 'text-green-600 bg-green-50 border-green-200',
  negative: 'text-red-600 bg-red-50 border-red-200',
  neutral: 'text-slate-600 bg-slate-50 border-slate-200',
  mixed: 'text-amber-600 bg-amber-50 border-amber-200',
};

const sentimentIcons = {
  positive: <TrendingUp className="w-4 h-4" />,
  negative: <TrendingDown className="w-4 h-4" />,
  neutral: <Minus className="w-4 h-4" />,
  mixed: <Brain className="w-4 h-4" />,
};

function ReasoningStepCard({ step }: { step: ReasoningStep }) {
  const sentiment = step.sentiment || 'neutral';
  const colors = sentimentColors[sentiment];
  const icon = sentimentIcons[sentiment];

  return (
    <div className={`p-3 rounded-lg border ${colors} transition-all`}>
      <div className="flex items-center justify-between mb-1">
        <span className="font-medium text-sm">{step.step}</span>
        <span className="flex items-center gap-1">
          {icon}
        </span>
      </div>
      <p className="text-sm opacity-90">{step.observation}</p>
      {step.assessment && (
        <p className="text-xs mt-1 opacity-75 italic">{step.assessment}</p>
      )}
    </div>
  );
}

export function ThinkingPanel({ agentId, agentName, events, isThinking }: ThinkingPanelProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  // Filter reasoning events for this agent
  const reasoningEvents = events.filter(
    e => e.agent_id === agentId && e.event_type === 'reasoning' && e.reasoning
  );

  // Get the latest progress
  const latestEvent = events.filter(e => e.agent_id === agentId).slice(-1)[0];
  const progress = latestEvent?.progress || 0;

  if (reasoningEvents.length === 0 && !isThinking) {
    return null;
  }

  return (
    <Card className="border-blue-200 bg-blue-50/30">
      <CardHeader className="py-2 px-3 cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <Brain className="w-4 h-4 text-blue-500" />
            {agentName}'s Reasoning
          </CardTitle>
          <div className="flex items-center gap-2">
            {isThinking && (
              <div className="flex items-center gap-2">
                <div className="w-20 h-1.5 bg-blue-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <span className="text-xs text-blue-600">{Math.round(progress)}%</span>
              </div>
            )}
            {isExpanded ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </div>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="py-2 px-3 space-y-2">
          {reasoningEvents.map((event, idx) => (
            <ReasoningStepCard key={idx} step={event.reasoning!} />
          ))}

          {isThinking && latestEvent && latestEvent.event_type === 'thinking' && (
            <div className="p-3 rounded-lg border border-blue-200 bg-blue-50 animate-pulse">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" />
                <span className="text-sm text-blue-700">{latestEvent.content}</span>
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}
