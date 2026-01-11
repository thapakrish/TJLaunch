import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
  ChevronDown,
  ChevronUp,
  Activity,
  Brain,
  CheckCircle,
  AlertCircle,
  Loader2,
  MessageSquare,
  Wrench,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';
import type { AgentEvent } from '@/lib/api';

interface ActivityTimelineProps {
  events: AgentEvent[];
  isLoading: boolean;
  title?: string;
  maxHeight?: number;
  autoCollapse?: boolean;
}

const agentColors: Record<string, { bg: string; text: string; border: string; tab: string }> = {
  martha_chen: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500', tab: 'bg-blue-500' },
  derek_thompson: { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500', tab: 'bg-green-500' },
  priya_sharma: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500', tab: 'bg-amber-500' },
  marcus_williams: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500', tab: 'bg-purple-500' },
};

const sentimentIcons: Record<string, React.ReactNode> = {
  positive: <TrendingUp className="w-4 h-4 text-green-400" />,
  negative: <TrendingDown className="w-4 h-4 text-red-400" />,
  neutral: <Minus className="w-4 h-4 text-slate-400" />,
  mixed: <Brain className="w-4 h-4 text-amber-400" />,
};

const sentimentLabels: Record<string, string> = {
  positive: 'Positive Signal',
  negative: 'Concern Identified',
  neutral: 'Neutral Observation',
  mixed: 'Mixed Assessment',
};

export function ActivityTimeline({
  events,
  isLoading,
  title = 'Agent Activity',
  maxHeight = 400,
  autoCollapse = true,
}: ActivityTimelineProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeAgent, setActiveAgent] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Group events by agent
  const eventsByAgent = events.reduce((acc, event) => {
    const agentId = event.agent_id;
    if (!acc[agentId]) {
      acc[agentId] = [];
    }
    acc[agentId].push(event);
    return acc;
  }, {} as Record<string, AgentEvent[]>);

  const agents = Object.keys(eventsByAgent);

  // Set initial active agent
  useEffect(() => {
    if (agents.length > 0 && !activeAgent) {
      setActiveAgent(agents[0]);
    }
  }, [agents, activeAgent]);

  // Auto-scroll to bottom when new events arrive
  useEffect(() => {
    if (scrollRef.current && !isCollapsed) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events, isCollapsed, activeAgent]);

  // Auto-collapse when loading completes
  useEffect(() => {
    if (autoCollapse && !isLoading && events.length > 0) {
      const timer = setTimeout(() => setIsCollapsed(true), 2000);
      return () => clearTimeout(timer);
    }
  }, [isLoading, events.length, autoCollapse]);

  const getAgentStatus = (agentId: string): 'thinking' | 'completed' | 'error' | 'waiting' => {
    const agentEvents = eventsByAgent[agentId] || [];
    const lastEvent = agentEvents[agentEvents.length - 1];
    if (!lastEvent) return 'waiting';
    if (lastEvent.event_type === 'completed') return 'completed';
    if (lastEvent.event_type === 'error') return 'error';
    return 'thinking';
  };

  const activeEvents = activeAgent ? eventsByAgent[activeAgent] || [] : [];

  if (events.length === 0 && !isLoading) {
    return null;
  }

  return (
    <Card className="bg-slate-800 border-slate-700 text-white overflow-hidden">
      <CardHeader className="py-3 px-4 border-b border-slate-700">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex items-center justify-between w-full text-left"
        >
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-slate-400" />
            <span className="text-sm font-medium text-slate-200">{title}</span>
            {isLoading && (
              <span className="flex items-center gap-1 text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" />
                Live
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">
              {agents.length} agents
            </span>
            {isCollapsed ? (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            )}
          </div>
        </button>
      </CardHeader>

      {!isCollapsed && (
        <div>
          {/* Agent Tabs */}
          <div className="flex border-b border-slate-700 bg-slate-900/50">
            {agents.map((agentId) => {
              const agentName = eventsByAgent[agentId][0]?.agent_name || agentId;
              const status = getAgentStatus(agentId);
              const colors = agentColors[agentId] || agentColors.martha_chen;
              const isActive = activeAgent === agentId;
              const eventCount = eventsByAgent[agentId].length;

              return (
                <button
                  key={agentId}
                  onClick={() => setActiveAgent(agentId)}
                  className={`flex-1 px-3 py-2.5 text-xs font-medium transition-all relative ${
                    isActive
                      ? `${colors.bg} ${colors.text} border-b-2 ${colors.border}`
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5">
                    {/* Status indicator */}
                    {status === 'thinking' && (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    )}
                    {status === 'completed' && (
                      <CheckCircle className="w-3 h-3 text-green-400" />
                    )}
                    {status === 'error' && (
                      <AlertCircle className="w-3 h-3 text-red-400" />
                    )}
                    <span className="truncate">{agentName.split(' ')[0]}</span>
                    <span className="text-[10px] opacity-60">({eventCount})</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Agent Events Content */}
          <CardContent className="p-0">
            <div
              ref={scrollRef}
              className="overflow-y-auto p-4"
              style={{ maxHeight: `${maxHeight}px` }}
            >
              {activeEvents.length === 0 && isLoading && (
                <div className="flex items-center gap-2 text-slate-400 text-sm py-4 justify-center">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Waiting for activity...
                </div>
              )}

              <div className="space-y-3">
                {activeEvents.map((event, index) => {
                  const colors = agentColors[event.agent_id] || agentColors.martha_chen;

                  return (
                    <div key={index} className="relative">
                      {/* Thinking Event - Full Content */}
                      {event.event_type === 'thinking' && event.content && (
                        <div className={`rounded-lg border ${colors.border} ${colors.bg} p-4`}>
                          <div className="flex items-center gap-2 mb-2">
                            <Loader2 className={`w-4 h-4 ${colors.text} animate-spin`} />
                            <span className={`text-xs font-medium ${colors.text}`}>
                              Thinking...
                            </span>
                            <span className="text-[10px] text-slate-500 ml-auto">
                              {new Date(event.timestamp).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                              })}
                            </span>
                          </div>
                          <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                            {event.content}
                          </div>
                        </div>
                      )}

                      {/* Reasoning Event - Detailed Card */}
                      {event.event_type === 'reasoning' && event.reasoning && (
                        <div
                          className={`rounded-lg border p-4 ${
                            event.reasoning.sentiment === 'positive'
                              ? 'border-green-500/50 bg-green-500/10'
                              : event.reasoning.sentiment === 'negative'
                              ? 'border-red-500/50 bg-red-500/10'
                              : event.reasoning.sentiment === 'mixed'
                              ? 'border-amber-500/50 bg-amber-500/10'
                              : 'border-slate-600 bg-slate-700/50'
                          }`}
                        >
                          {/* Header with step and sentiment */}
                          <div className="flex items-start justify-between gap-3 mb-3">
                            <div className="flex items-center gap-2">
                              <Brain
                                className={`w-4 h-4 ${
                                  event.reasoning.sentiment === 'positive'
                                    ? 'text-green-400'
                                    : event.reasoning.sentiment === 'negative'
                                    ? 'text-red-400'
                                    : event.reasoning.sentiment === 'mixed'
                                    ? 'text-amber-400'
                                    : 'text-slate-400'
                                }`}
                              />
                              <span className="text-sm font-semibold text-white">
                                {event.reasoning.step}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {event.reasoning.sentiment && (
                                <div className="flex items-center gap-1.5">
                                  {sentimentIcons[event.reasoning.sentiment]}
                                  <span
                                    className={`text-xs ${
                                      event.reasoning.sentiment === 'positive'
                                        ? 'text-green-400'
                                        : event.reasoning.sentiment === 'negative'
                                        ? 'text-red-400'
                                        : event.reasoning.sentiment === 'mixed'
                                        ? 'text-amber-400'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    {sentimentLabels[event.reasoning.sentiment]}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Observation */}
                          <div className="mb-3">
                            <p className="text-xs text-slate-400 mb-1">Observation</p>
                            <p className="text-sm text-slate-200 leading-relaxed">
                              {event.reasoning.observation}
                            </p>
                          </div>

                          {/* Assessment */}
                          {event.reasoning.assessment && (
                            <div className="pt-3 border-t border-slate-600/50">
                              <p className="text-xs text-slate-400 mb-1">Assessment</p>
                              <p className="text-sm text-slate-300 italic leading-relaxed">
                                {event.reasoning.assessment}
                              </p>
                            </div>
                          )}

                          {/* Timestamp */}
                          <div className="mt-3 text-[10px] text-slate-500">
                            {new Date(event.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </div>
                        </div>
                      )}

                      {/* Started Event */}
                      {event.event_type === 'started' && (
                        <div className="flex items-center gap-2 py-2 px-3 rounded bg-slate-700/50">
                          <Activity className={`w-4 h-4 ${colors.text}`} />
                          <span className="text-sm text-slate-300">
                            Started analyzing location...
                          </span>
                          <span className="text-[10px] text-slate-500 ml-auto">
                            {new Date(event.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      )}

                      {/* Completed Event */}
                      {event.event_type === 'completed' && (
                        <div className="rounded-lg border border-green-500/50 bg-green-500/10 p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle className="w-4 h-4 text-green-400" />
                            <span className="text-sm font-medium text-green-400">
                              Analysis Complete
                            </span>
                          </div>
                          {event.completion && (
                            <div className="flex items-center gap-4 mt-3">
                              <div
                                className={`px-3 py-1 rounded-full text-sm font-medium ${
                                  event.completion.vote === 'STRONG_APPROVE' ||
                                  event.completion.vote === 'APPROVE'
                                    ? 'bg-green-500/20 text-green-400'
                                    : event.completion.vote === 'CONDITIONAL'
                                    ? 'bg-amber-500/20 text-amber-400'
                                    : 'bg-red-500/20 text-red-400'
                                }`}
                              >
                                {event.completion.vote?.replace('_', ' ')}
                              </div>
                              <div className="text-sm text-slate-300">
                                Score: <span className="font-bold">{event.completion.score}</span>
                              </div>
                              <div className="text-sm text-slate-400">
                                Confidence: {event.completion.confidence}%
                              </div>
                            </div>
                          )}
                          {event.content && (
                            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                              {event.content}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Error Event */}
                      {event.event_type === 'error' && (
                        <div className="rounded-lg border border-red-500/50 bg-red-500/10 p-4">
                          <div className="flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 text-red-400" />
                            <span className="text-sm font-medium text-red-400">Error</span>
                          </div>
                          {event.content && (
                            <p className="mt-2 text-sm text-red-300">{event.content}</p>
                          )}
                        </div>
                      )}

                      {/* Tool Call/Result Events */}
                      {(event.event_type === 'tool_call' || event.event_type === 'tool_result') && (
                        <div className="flex items-center gap-2 py-2 px-3 rounded bg-slate-700/30 text-sm">
                          {event.event_type === 'tool_call' ? (
                            <Wrench className="w-3.5 h-3.5 text-slate-400" />
                          ) : (
                            <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                          )}
                          <span className="text-slate-400">
                            {event.event_type === 'tool_call' ? 'Calling tool...' : 'Tool response received'}
                          </span>
                          {event.content && (
                            <span className="text-slate-500 truncate max-w-[200px]">
                              {event.content}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Loading indicator at bottom */}
                {isLoading && activeEvents.length > 0 && getAgentStatus(activeAgent || '') === 'thinking' && (
                  <div className="flex items-center gap-2 text-slate-400 text-sm py-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Processing...
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </div>
      )}
    </Card>
  );
}
