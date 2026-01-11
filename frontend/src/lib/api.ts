const API_BASE = '/api';

export interface TargetLocation {
  address: string;
  city: string | null;
  state: string | null;
  zip_code: string | null;
}

export interface SiteDetails {
  square_footage: number;
  parking_spaces: number;
  lease_rate_sqft: number;
}

export interface PipelineState {
  research_completed_at: string | null;
  voting_completed_at: string | null;
  resolution_completed_at: string | null;
  decision_completed_at: string | null;
  conflicts_detected: boolean;
  current_stage: string | null;
}

export interface Session {
  session_id: string;
  status: string;
  created_at: string;
  updated_at?: string;
  target_location: TargetLocation;
  site_details?: SiteDetails;
  additional_context?: string | null;
  pipeline?: PipelineState;
  final_decision?: {
    decision: string;
    score: number;
    confidence: number;
    conditions: string[];
    summary: string;
  } | null;
}

export interface CreateSessionRequest {
  address: string;
  square_footage: number;
  parking_spaces: number;
  lease_rate_sqft: number;
  additional_context?: string;
}

export async function createSession(data: CreateSessionRequest): Promise<Session> {
  const response = await fetch(`${API_BASE}/sessions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error('Failed to create session');
  }

  return response.json();
}

export async function listSessions(): Promise<{ sessions: Session[]; total: number }> {
  const response = await fetch(`${API_BASE}/sessions`);

  if (!response.ok) {
    throw new Error('Failed to fetch sessions');
  }

  return response.json();
}

export async function getSession(sessionId: string): Promise<Session> {
  const response = await fetch(`${API_BASE}/sessions/${sessionId}`);

  if (!response.ok) {
    throw new Error('Failed to fetch session');
  }

  return response.json();
}

export async function deleteSession(sessionId: string): Promise<void> {
  const response = await fetch(`${API_BASE}/sessions/${sessionId}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error('Failed to delete session');
  }
}

// ============================================================================
// Research API (Phase 2)
// ============================================================================

export interface Demographics {
  population: number;
  population_growth_5yr: number;
  median_income: number;
  median_age: number;
  education_bachelors_plus: number;
  households: number;
  household_size_avg: number;
}

export interface DemandSignals {
  petition_signatures: number | null;
  petition_url: string | null;
  social_media_mentions: number | null;
  social_media_hashtag: string | null;
  local_press_articles: number | null;
  press_sentiment: string | null;
}

export interface Competitor {
  name: string;
  address: string;
  distance_miles: number;
  rating: number | null;
  review_count: number | null;
  price_level: string | null;
  status: string;
}

export interface ExistingTJStore {
  address: string;
  distance_miles: number;
  estimated_annual_sales: number | null;
  store_size_sqft: number | null;
}

export interface CompetitorAnalysis {
  competitors: Competitor[];
  total_competitors: number;
  market_saturation: string;
  competitive_advantage: string | null;
  existing_tj_stores: ExistingTJStore[];
  cannibalization_risk: string | null;
}

export interface ComparableStore {
  location: string;
  address: string;
  distance_miles: number;
  annual_revenue: number | null;
  store_size_sqft: number | null;
  years_open: number | null;
  demographics_similar: boolean;
}

export interface LaborMarket {
  unemployment_rate: number;
  retail_wage_avg: number;
  retail_wage_range: { min: number; max: number } | null;
  labor_pool_size: string;
  university_nearby: boolean;
  university_name: string | null;
  seasonal_workforce: boolean;
}

export interface DistributionCenter {
  location: string;
  distance_miles: number;
  drive_time_minutes: number | null;
}

export interface SupplyChain {
  nearest_dc: DistributionCenter;
  delivery_frequency: string | null;
  route_efficiency: string | null;
  backup_dc: DistributionCenter | null;
}

export interface SiteResearchDetails {
  building_age_years: number | null;
  zoning: string | null;
  liquor_license_status: string | null;
  loading_dock: string | null;
  hvac_condition: string | null;
  electrical_capacity: string | null;
}

export interface ResearchData {
  session_id: string;
  demographics: Demographics;
  demand_signals: DemandSignals;
  competitor_analysis: CompetitorAnalysis;
  comparable_stores: ComparableStore[];
  labor_market: LaborMarket;
  supply_chain: SupplyChain;
  site_details: SiteResearchDetails | null;
  fetched_at: string;
}

export interface ResearchResponse {
  session_id: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  research: ResearchData | null;
  error?: string;
}

export async function startResearch(sessionId: string): Promise<{ status: string; message: string }> {
  const response = await fetch(`${API_BASE}/sessions/${sessionId}/start-research`, {
    method: 'POST',
  });

  if (!response.ok) {
    throw new Error('Failed to start research');
  }

  return response.json();
}

export async function getResearch(sessionId: string): Promise<ResearchResponse> {
  const response = await fetch(`${API_BASE}/sessions/${sessionId}/research`);

  if (!response.ok) {
    throw new Error('Failed to fetch research');
  }

  return response.json();
}

// ============================================================================
// Voting API (Phase 3)
// ============================================================================

export interface Concern {
  issue: string;
  severity: string;
  evidence: string;
  mitigation: string | null;
}

export interface Requirement {
  requirement: string;
  owner: string;
  deadline: string | null;
}

export interface StakeholderVote {
  stakeholder_name: string;
  stakeholder_role: string;
  agent_id: string;
  vote: 'STRONG_APPROVE' | 'APPROVE' | 'CONDITIONAL' | 'REJECT';
  score: number;
  confidence: number;
  summary: string;
  key_strengths: string[];
  key_concerns: Concern[];
  requirements: Requirement[];
  recommendation: string;
}

export interface VotingStatus {
  session_id: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  votes: StakeholderVote[];
  conflicts_detected: boolean;
  error?: string;
}

export interface StakeholderInfo {
  agent_id: string;
  name: string;
  role: string;
  color: string;
  avatar: string;
}

export interface ReasoningStep {
  step: string;
  observation: string;
  assessment?: string;
  sentiment?: 'positive' | 'negative' | 'neutral' | 'mixed';
}

export interface AgentEvent {
  agent_id: string;
  agent_name: string;
  agent_role: string;
  event_type: 'started' | 'thinking' | 'reasoning' | 'analyzing' | 'tool_call' | 'tool_result' | 'completed' | 'error';
  content: string;
  timestamp: string;
  progress?: number;
  reasoning?: ReasoningStep;
  completion?: {
    vote: string;
    score: number;
    confidence: number;
    key_strengths?: string[];
    key_concerns?: Concern[];
    recommendation?: string;
  };
}

export interface HumanContext {
  all?: string;  // Global context for all agents
  martha_chen?: string;
  derek_thompson?: string;
  priya_sharma?: string;
  marcus_williams?: string;
}

export async function startReview(
  sessionId: string,
  humanContext?: HumanContext
): Promise<{ status: string; message: string; human_context_applied?: boolean }> {
  const response = await fetch(`${API_BASE}/sessions/${sessionId}/start-review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ human_context: humanContext }),
  });

  if (!response.ok) {
    throw new Error('Failed to start review');
  }

  return response.json();
}

export async function getVotes(sessionId: string): Promise<VotingStatus> {
  const response = await fetch(`${API_BASE}/sessions/${sessionId}/votes`);

  if (!response.ok) {
    throw new Error('Failed to fetch votes');
  }

  return response.json();
}

export async function getStakeholders(): Promise<{ stakeholders: StakeholderInfo[] }> {
  const response = await fetch(`${API_BASE}/sessions/any/stakeholders`);

  if (!response.ok) {
    throw new Error('Failed to fetch stakeholders');
  }

  return response.json();
}

// WebSocket connection helper
export function createVotingWebSocket(sessionId: string): WebSocket {
  const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsHost = window.location.hostname;
  const wsPort = '8000'; // Backend port
  return new WebSocket(`${wsProtocol}//${wsHost}:${wsPort}/api/sessions/${sessionId}/stream`);
}

// ============================================================================
// Decision API (Phase 5)
// ============================================================================

export interface FinalDecision {
  decision: 'GO' | 'NO_GO' | 'CONDITIONAL';
  score: number;  // Can be float
  confidence: number;  // Can be float
  summary: string;
  rationale: string;
  conditions: string[];
  next_steps: string[];
  risks_accepted: string[];
  stakeholder_alignment: {
    aligned: string[];
    conditional: string[];
    opposed: string[];
  };
}

export interface DecisionResponse {
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'already_completed';
  decision: FinalDecision | null;
  error?: string;
}

export async function generateDecision(sessionId: string): Promise<DecisionResponse> {
  const response = await fetch(`${API_BASE}/sessions/${sessionId}/generate-decision`, {
    method: 'POST',
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to generate decision' }));
    throw new Error(error.detail || 'Failed to generate decision');
  }

  return response.json();
}

export async function getDecision(sessionId: string): Promise<DecisionResponse> {
  const response = await fetch(`${API_BASE}/sessions/${sessionId}/decision`);

  if (!response.ok) {
    throw new Error('Failed to fetch decision');
  }

  return response.json();
}

// ============================================================================
// SSE Research Streaming
// ============================================================================

export interface ResearchStreamEvent {
  type: 'started' | 'progress' | 'complete' | 'error';
  message?: string;
  phase?: string;
  progress?: number;
  research?: ResearchData;
}

export function createResearchEventSource(
  sessionId: string,
  onEvent: (event: ResearchStreamEvent) => void,
  onError?: (error: Error) => void
): () => void {
  const eventSource = new EventSource(`${API_BASE}/sessions/${sessionId}/research/stream`);

  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data) as ResearchStreamEvent;
      onEvent(data);

      // Close on complete or error
      if (data.type === 'complete' || data.type === 'error') {
        eventSource.close();
      }
    } catch (err) {
      console.error('Failed to parse SSE event:', err);
    }
  };

  eventSource.onerror = (err) => {
    console.error('SSE error:', err);
    eventSource.close();
    if (onError) {
      onError(new Error('Research stream connection failed'));
    }
  };

  // Return cleanup function
  return () => {
    eventSource.close();
  };
}
