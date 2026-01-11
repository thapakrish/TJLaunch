import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AgentCard } from '@/components/AgentCard';
import { DecisionCard } from '@/components/DecisionCard';
import { InterventionForm } from '@/components/InterventionForm';
import {
  getSession,
  startResearch,
  getResearch,
  startReview,
  getVotes,
  getDecision,
  generateDecision,
  createVotingWebSocket,
  type Session,
  type ResearchData,
  type StakeholderVote,
  type AgentEvent,
  type FinalDecision,
  type HumanContext,
} from '@/lib/api';
import {
  ArrowLeft,
  MapPin,
  Building,
  Car,
  DollarSign,
  Loader2,
  Play,
  Users,
  CheckCircle,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';

const statusColors: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-800',
  researching: 'bg-blue-100 text-blue-800',
  reviewing: 'bg-purple-100 text-purple-800',
  deliberating: 'bg-amber-100 text-amber-800',
  decided: 'bg-green-100 text-green-800',
  completed: 'bg-green-100 text-green-800',
};

// Default stakeholder info
const STAKEHOLDERS = [
  { agent_id: 'martha_chen', name: 'Martha Chen', role: 'VP of Real Estate', color: 'blue', avatar: 'M' },
  { agent_id: 'derek_thompson', name: 'Derek Thompson', role: 'COO', color: 'green', avatar: 'D' },
  { agent_id: 'priya_sharma', name: 'Priya Sharma', role: 'Finance Director', color: 'amber', avatar: 'P' },
  { agent_id: 'marcus_williams', name: 'Marcus Williams', role: 'VP Brand', color: 'purple', avatar: 'M' },
];

export function SessionDetail() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [session, setSession] = useState<Session | null>(null);
  const [research, setResearch] = useState<ResearchData | null>(null);
  const [researchStatus, setResearchStatus] = useState<string>('pending');
  const [loading, setLoading] = useState(true);
  const [researchLoading, setResearchLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Voting state
  const [votingStatus, setVotingStatus] = useState<string>('pending');
  const [votes, setVotes] = useState<StakeholderVote[]>([]);
  const [agentStatuses, setAgentStatuses] = useState<Record<string, 'waiting' | 'thinking' | 'completed' | 'error'>>({});
  const [agentEvents, setAgentEvents] = useState<Record<string, AgentEvent[]>>({});  // All events per agent
  const [latestAgentEvent, setLatestAgentEvent] = useState<Record<string, AgentEvent>>({});  // Latest event per agent
  const [conflictsDetected, setConflictsDetected] = useState(false);
  const [votingLoading, setVotingLoading] = useState(false);
  const [humanContext, setHumanContext] = useState<HumanContext | null>(null);

  // Decision state
  const [decision, setDecision] = useState<FinalDecision | null>(null);
  const [decisionStatus, setDecisionStatus] = useState<string>('pending');
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);

  const fetchSession = useCallback(async () => {
    if (!sessionId) return;

    try {
      const data = await getSession(sessionId);
      setSession(data);
    } catch (err) {
      setError('Failed to load session');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  const fetchResearch = useCallback(async () => {
    if (!sessionId) return;

    try {
      const data = await getResearch(sessionId);
      setResearchStatus(data.status);
      if (data.research) {
        setResearch(data.research);
      }
    } catch (err) {
      console.error('Failed to fetch research:', err);
    }
  }, [sessionId]);

  const fetchVotes = useCallback(async () => {
    if (!sessionId) return;

    try {
      const data = await getVotes(sessionId);
      setVotingStatus(data.status);
      setVotes(data.votes);
      setConflictsDetected(data.conflicts_detected);

      // Update agent statuses based on votes
      const newStatuses: Record<string, 'waiting' | 'thinking' | 'completed' | 'error'> = {};
      for (const stakeholder of STAKEHOLDERS) {
        const vote = data.votes.find(v => v.agent_id === stakeholder.agent_id);
        if (vote) {
          newStatuses[stakeholder.agent_id] = 'completed';
        } else if (data.status === 'in_progress') {
          newStatuses[stakeholder.agent_id] = agentStatuses[stakeholder.agent_id] || 'thinking';
        } else {
          newStatuses[stakeholder.agent_id] = 'waiting';
        }
      }
      setAgentStatuses(prev => ({ ...prev, ...newStatuses }));
    } catch (err) {
      console.error('Failed to fetch votes:', err);
    }
  }, [sessionId, agentStatuses]);

  const fetchDecision = useCallback(async () => {
    if (!sessionId) return;

    try {
      const data = await getDecision(sessionId);
      setDecisionStatus(data.status);
      if (data.decision) {
        setDecision(data.decision);
      }
      if (data.error) {
        setDecisionError(data.error);
      }
    } catch (err) {
      console.error('Failed to fetch decision:', err);
    }
  }, [sessionId]);

  useEffect(() => {
    fetchSession();
    fetchResearch();
    fetchVotes();
    fetchDecision();
  }, [fetchSession, fetchResearch, fetchVotes, fetchDecision]);

  // Poll for research completion
  useEffect(() => {
    if (researchStatus === 'in_progress') {
      const interval = setInterval(() => {
        fetchResearch();
        fetchSession();
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [researchStatus, fetchResearch, fetchSession]);

  // WebSocket connection for voting and decision
  useEffect(() => {
    if (!sessionId) return;
    // Connect when voting or decision is in progress
    if (votingStatus !== 'in_progress' && decisionStatus !== 'in_progress') return;

    const ws = createVotingWebSocket(sessionId);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('WebSocket connected');
    };

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);

      if (message.type === 'agent_event') {
        const agentEvent = message.data as AgentEvent;

        // Update agent status based on event
        setAgentStatuses(prev => ({
          ...prev,
          [agentEvent.agent_id]:
            agentEvent.event_type === 'started' || agentEvent.event_type === 'thinking' || agentEvent.event_type === 'reasoning' ? 'thinking' :
            agentEvent.event_type === 'completed' ? 'completed' :
            agentEvent.event_type === 'error' ? 'error' : prev[agentEvent.agent_id],
        }));

        // Store latest event for each agent
        setLatestAgentEvent(prev => ({
          ...prev,
          [agentEvent.agent_id]: agentEvent,
        }));

        // Accumulate all events for each agent
        setAgentEvents(prev => ({
          ...prev,
          [agentEvent.agent_id]: [...(prev[agentEvent.agent_id] || []), agentEvent],
        }));

        // If completed, add vote
        if (agentEvent.event_type === 'completed' && agentEvent.completion) {
          // Refetch votes to get full data
          fetchVotes();
        }
      } else if (message.type === 'voting_complete') {
        setVotingStatus('completed');
        setConflictsDetected(message.data.conflicts_detected);
        fetchVotes();
        fetchSession();
      } else if (message.type === 'voting_error') {
        setVotingStatus('failed');
      } else if (message.type === 'decision_started') {
        setDecisionStatus('in_progress');
        setDecisionLoading(true);
      } else if (message.type === 'decision_complete') {
        setDecisionStatus('completed');
        setDecision(message.data);
        setDecisionLoading(false);
        fetchSession();
      } else if (message.type === 'decision_error') {
        setDecisionStatus('failed');
        setDecisionError(message.data.error);
        setDecisionLoading(false);
      }
    };

    ws.onerror = (err) => {
      console.error('WebSocket error:', err);
    };

    ws.onclose = () => {
      console.log('WebSocket closed');
    };

    return () => {
      ws.close();
    };
  }, [sessionId, votingStatus, decisionStatus, fetchVotes, fetchSession]);

  const handleStartResearch = async () => {
    if (!sessionId) return;

    setResearchLoading(true);
    try {
      await startResearch(sessionId);
      setResearchStatus('in_progress');
      setTimeout(fetchResearch, 1000);
    } catch (err) {
      console.error('Failed to start research:', err);
    } finally {
      setResearchLoading(false);
    }
  };

  const handleStartReview = async () => {
    if (!sessionId) return;

    setVotingLoading(true);
    try {
      // Pass human context if provided
      await startReview(sessionId, humanContext || undefined);
      setVotingStatus('in_progress');

      // Clear previous events and initialize all agents as thinking
      setAgentEvents({});
      setLatestAgentEvent({});
      const initialStatuses: Record<string, 'waiting' | 'thinking' | 'completed' | 'error'> = {};
      for (const s of STAKEHOLDERS) {
        initialStatuses[s.agent_id] = 'thinking';
      }
      setAgentStatuses(initialStatuses);
    } catch (err) {
      console.error('Failed to start review:', err);
    } finally {
      setVotingLoading(false);
    }
  };

  const handleContextSubmit = (context: HumanContext) => {
    setHumanContext(context);
  };

  const handleGenerateDecision = async () => {
    if (!sessionId) return;

    setDecisionLoading(true);
    setDecisionError(null);
    setDecisionStatus('in_progress');

    try {
      const result = await generateDecision(sessionId);
      if (result.decision) {
        setDecision(result.decision);
        setDecisionStatus('completed');
      }
      fetchSession();
    } catch (err) {
      console.error('Failed to generate decision:', err);
      setDecisionError(err instanceof Error ? err.message : 'Failed to generate decision');
      setDecisionStatus('failed');
    } finally {
      setDecisionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="border-b bg-white">
          <div className="container mx-auto px-4 py-4">
            <Link to="/sessions" className="inline-flex items-center text-slate-600 hover:text-slate-900">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Sessions
            </Link>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <Card className="border-red-200 bg-red-50">
            <CardContent className="py-4">
              <p className="text-red-700">{error || 'Session not found'}</p>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const researchCompleted = researchStatus === 'completed' && research;
  const votingCompleted = votingStatus === 'completed' && votes.length === 4;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/sessions" className="inline-flex items-center text-slate-600 hover:text-slate-900">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Sessions
          </Link>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[session.status]}`}>
            {session.status}
          </span>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Location Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">
            {session.target_location.city}, {session.target_location.state}
          </h1>
          <p className="text-slate-600 flex items-center gap-1">
            <MapPin className="w-4 h-4" />
            {session.target_location.address}
          </p>
          <p className="text-sm text-slate-400 mt-1 font-mono">{session.session_id}</p>
        </div>

        {/* Site Details */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">Site Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Building className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Square Footage</p>
                  <p className="font-semibold">{session.site_details?.square_footage.toLocaleString()} sqft</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Car className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Parking Spaces</p>
                  <p className="font-semibold">{session.site_details?.parking_spaces}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 rounded-lg">
                  <DollarSign className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Lease Rate</p>
                  <p className="font-semibold">${session.site_details?.lease_rate_sqft}/sqft</p>
                </div>
              </div>
            </div>

            {session.additional_context && (
              <div className="mt-4 p-3 bg-slate-50 rounded-lg">
                <p className="text-sm text-slate-500 mb-1">Additional Context</p>
                <p className="text-sm">{session.additional_context}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pipeline Status */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">Evaluation Pipeline</CardTitle>
            <CardDescription>
              Current stage: {session.pipeline?.current_stage || 'Not started'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { key: 'research', label: 'Research', completed: session.pipeline?.research_completed_at },
                { key: 'voting', label: 'Stakeholder Voting', completed: session.pipeline?.voting_completed_at },
                { key: 'resolution', label: 'Conflict Resolution', completed: session.pipeline?.resolution_completed_at },
                { key: 'decision', label: 'Final Decision', completed: session.pipeline?.decision_completed_at },
              ].map((stage, index) => (
                <div key={stage.key} className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    stage.completed
                      ? 'bg-green-100 text-green-700'
                      : 'bg-slate-100 text-slate-400'
                  }`}>
                    {stage.completed ? <CheckCircle className="w-4 h-4" /> : index + 1}
                  </div>
                  <div className="flex-1">
                    <p className={stage.completed ? 'font-medium' : 'text-slate-500'}>
                      {stage.label}
                    </p>
                  </div>
                  {stage.completed && (
                    <span className="text-xs text-slate-400">
                      {new Date(stage.completed).toLocaleTimeString()}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Research Section (collapsed when complete) */}
        {!researchCompleted && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg">Research Phase</CardTitle>
              <CardDescription>
                {researchStatus === 'pending' && 'Gather market data, demographics, and competitive analysis.'}
                {researchStatus === 'in_progress' && 'Research in progress...'}
                {researchStatus === 'failed' && 'Research failed. Please try again.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {researchStatus === 'pending' && (
                <Button className="w-full" onClick={handleStartResearch} disabled={researchLoading}>
                  {researchLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Starting...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 mr-2" />
                      Start Research
                    </>
                  )}
                </Button>
              )}

              {researchStatus === 'in_progress' && (
                <div className="flex items-center justify-center py-8">
                  <div className="text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-4" />
                    <p className="text-slate-600">Gathering market data...</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Research Summary (when complete) */}
        {researchCompleted && research && (
          <Card className="mb-6 border-green-200">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  Research Complete
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                <div>
                  <p className="text-slate-500">Population</p>
                  <p className="font-semibold">{research.demographics.population.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-slate-500">Median Income</p>
                  <p className="font-semibold">${research.demographics.median_income.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-slate-500">Competitors</p>
                  <p className="font-semibold">{research.competitor_analysis.total_competitors}</p>
                </div>
                <div>
                  <p className="text-slate-500">Petition Signatures</p>
                  <p className="font-semibold">{research.demand_signals.petition_signatures?.toLocaleString() || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-slate-500">Cannibalization</p>
                  <p className={`font-semibold ${
                    research.competitor_analysis.cannibalization_risk === 'HIGH' ? 'text-red-600' :
                    research.competitor_analysis.cannibalization_risk === 'MEDIUM' ? 'text-amber-600' :
                    'text-green-600'
                  }`}>
                    {research.competitor_analysis.cannibalization_risk || 'N/A'}
                    {research.competitor_analysis.existing_tj_stores?.length > 0 && (
                      <span className="text-xs text-slate-400 ml-1">
                        ({research.competitor_analysis.existing_tj_stores.length} nearby)
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stakeholder Voting Section */}
        {researchCompleted && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Users className="w-5 h-5" />
                Stakeholder Review
              </h2>
              {votingStatus === 'pending' && (
                <Button onClick={handleStartReview} disabled={votingLoading}>
                  {votingLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Starting...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 mr-2" />
                      Start Review
                    </>
                  )}
                </Button>
              )}
            </div>

            {/* Human Context Intervention Form - show before voting starts */}
            {votingStatus === 'pending' && (
              <div className="mb-4">
                <InterventionForm
                  onSubmit={handleContextSubmit}
                  disabled={votingLoading}
                />
                {humanContext && Object.keys(humanContext).length > 0 && (
                  <p className="text-sm text-green-600 mt-2 flex items-center gap-1">
                    <CheckCircle className="w-4 h-4" />
                    Context will be provided to agents when review starts
                  </p>
                )}
              </div>
            )}

            {/* Conflict Banner */}
            {conflictsDetected && votingCompleted && (
              <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <div>
                  <p className="font-medium text-amber-800">Conflict Detected</p>
                  <p className="text-sm text-amber-600">Stakeholders have significant disagreements. Resolution phase needed.</p>
                </div>
              </div>
            )}

            {/* Agent Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {STAKEHOLDERS.map((stakeholder) => {
                const vote = votes.find(v => v.agent_id === stakeholder.agent_id);
                const status = agentStatuses[stakeholder.agent_id] || 'waiting';
                const latestEvent = latestAgentEvent[stakeholder.agent_id];
                const allEvents = agentEvents[stakeholder.agent_id] || [];

                return (
                  <AgentCard
                    key={stakeholder.agent_id}
                    agentId={stakeholder.agent_id}
                    name={stakeholder.name}
                    role={stakeholder.role}
                    color={stakeholder.color}
                    avatar={stakeholder.avatar}
                    status={status}
                    vote={vote}
                    latestEvent={latestEvent}
                    allEvents={allEvents}
                    thinkingText={status === 'thinking' && latestEvent ? latestEvent.content : undefined}
                  />
                );
              })}
            </div>

            {/* Vote Summary Bar */}
            {votingCompleted && votes.length > 0 && (
              <Card className="mt-4">
                <CardContent className="py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-2">
                      {votes.map((vote) => (
                        <div
                          key={vote.agent_id}
                          className={`px-3 py-1 rounded text-sm font-medium ${
                            vote.vote === 'STRONG_APPROVE' || vote.vote === 'APPROVE'
                              ? 'bg-green-100 text-green-700'
                              : vote.vote === 'CONDITIONAL'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {vote.stakeholder_name.split(' ')[0]}: {vote.score}
                        </div>
                      ))}
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-500">Average Score</p>
                      <p className="text-2xl font-bold">
                        {Math.round(votes.reduce((sum, v) => sum + v.score, 0) / votes.length)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Decision Section */}
            {votingCompleted && (
              <div className="mt-6 space-y-4">
                {/* Show decision if available */}
                {(decision || decisionStatus === 'in_progress' || decisionError) && (
                  <DecisionCard
                    decision={decision}
                    isLoading={decisionStatus === 'in_progress' || decisionLoading}
                    error={decisionError || undefined}
                  />
                )}

                {/* Generate Decision Button - only show if no decision yet */}
                {!decision && decisionStatus !== 'in_progress' && !decisionError && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Final Decision</CardTitle>
                      <CardDescription>
                        {conflictsDetected
                          ? 'Conflicts detected. Resolution recommended before final decision.'
                          : 'All stakeholders have voted. Ready to generate the final GO/NO-GO decision.'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button
                        className="w-full"
                        onClick={handleGenerateDecision}
                        disabled={decisionLoading}
                      >
                        {decisionLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Generating Decision...
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 mr-2" />
                            Generate Final Decision
                          </>
                        )}
                      </Button>
                      {conflictsDetected && (
                        <p className="text-sm text-amber-600 mt-2 text-center">
                          Note: Stakeholder conflicts exist. Decision will account for disagreements.
                        </p>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Retry button if decision failed */}
                {decisionError && (
                  <Button
                    className="w-full"
                    variant="outline"
                    onClick={handleGenerateDecision}
                    disabled={decisionLoading}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Retry Decision Generation
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
