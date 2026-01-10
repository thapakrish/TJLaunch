import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { listSessions, type Session } from '@/lib/api';
import { ArrowLeft, Plus, MapPin, Clock, Loader2 } from 'lucide-react';

const statusColors: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-800',
  researching: 'bg-blue-100 text-blue-800',
  reviewing: 'bg-purple-100 text-purple-800',
  deliberating: 'bg-amber-100 text-amber-800',
  decided: 'bg-green-100 text-green-800',
  completed: 'bg-green-100 text-green-800',
};

export function SessionList() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchSessions() {
      try {
        const data = await listSessions();
        setSessions(data.sessions);
      } catch (err) {
        setError('Failed to load sessions');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    fetchSessions();
  }, []);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center text-slate-600 hover:text-slate-900">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
          <Link to="/sessions/new">
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Evaluation
            </Button>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <h1 className="text-2xl font-bold mb-6">Evaluation Sessions</h1>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
          </div>
        )}

        {error && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="py-4">
              <p className="text-red-700">{error}</p>
            </CardContent>
          </Card>
        )}

        {!loading && !error && sessions.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <MapPin className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">No Sessions Yet</h3>
              <p className="text-slate-500 mb-4">
                Create your first location evaluation to get started.
              </p>
              <Link to="/sessions/new">
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  New Evaluation
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {!loading && !error && sessions.length > 0 && (
          <div className="space-y-4">
            {sessions.map((session) => (
              <Link key={session.session_id} to={`/sessions/${session.session_id}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">
                          {session.target_location.city}, {session.target_location.state}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-1 mt-1">
                          <MapPin className="w-3 h-3" />
                          {session.target_location.address}
                        </CardDescription>
                      </div>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[session.status] || statusColors.draft}`}>
                        {session.status}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center text-sm text-slate-500">
                      <Clock className="w-3 h-3 mr-1" />
                      {formatDate(session.created_at)}
                      <span className="mx-2">•</span>
                      <span className="font-mono text-xs">{session.session_id}</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
