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
