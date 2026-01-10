import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getSession, type Session } from '@/lib/api';
import { ArrowLeft, MapPin, Building, Car, DollarSign, Loader2, Play } from 'lucide-react';

const statusColors: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-800',
  researching: 'bg-blue-100 text-blue-800',
  reviewing: 'bg-purple-100 text-purple-800',
  deliberating: 'bg-amber-100 text-amber-800',
  decided: 'bg-green-100 text-green-800',
  completed: 'bg-green-100 text-green-800',
};

export function SessionDetail() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchSession() {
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
    }

    fetchSession();
  }, [sessionId]);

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

      <main className="container mx-auto px-4 py-8 max-w-4xl">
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
                    {index + 1}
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

        {/* Actions */}
        {session.status === 'draft' && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Ready to Start</CardTitle>
              <CardDescription>
                Begin the evaluation process by starting the research phase.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" disabled>
                <Play className="w-4 h-4 mr-2" />
                Start Research (Coming in Phase 2)
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Placeholder for future phases */}
        {session.status !== 'draft' && (
          <Card>
            <CardContent className="py-8 text-center text-slate-500">
              Agent voting and decision display coming in Phase 3+
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
