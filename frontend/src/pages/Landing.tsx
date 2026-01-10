import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin, Users, Brain, CheckCircle } from 'lucide-react';

export function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">TJ</span>
            </div>
            <span className="font-semibold text-lg">Launch Advisor</span>
          </div>
          <Link to="/sessions">
            <Button variant="outline">View Sessions</Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl mb-4">
          Multi-Agent Location Evaluation
        </h1>
        <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-8">
          Four AI stakeholders collaborate to evaluate potential Trader Joe's locations.
          Watch them deliberate, resolve conflicts, and reach consensus.
        </p>
        <Link to="/sessions/new">
          <Button size="lg" className="bg-red-600 hover:bg-red-700">
            Start New Evaluation
          </Button>
        </Link>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-4 gap-6">
          <Card>
            <CardHeader>
              <MapPin className="w-8 h-8 text-red-600 mb-2" />
              <CardTitle className="text-lg">Location Research</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Automated research on demographics, competition, and market conditions.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Users className="w-8 h-8 text-blue-600 mb-2" />
              <CardTitle className="text-lg">4 Stakeholder Agents</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Real Estate, Operations, Finance, and Brand experts with distinct personalities.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Brain className="w-8 h-8 text-purple-600 mb-2" />
              <CardTitle className="text-lg">Conflict Resolution</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Watch agents debate and resolve disagreements in real-time.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CheckCircle className="w-8 h-8 text-green-600 mb-2" />
              <CardTitle className="text-lg">Human-in-the-Loop</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Inject context, override votes, and guide the decision process.
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Agents Preview */}
      <section className="container mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold text-center mb-8">Meet the Stakeholders</h2>
        <div className="grid md:grid-cols-4 gap-4">
          {[
            { name: 'Martha Chen', role: 'VP Real Estate', color: 'bg-blue-100 text-blue-800', desc: 'Conservative, data-driven analyst' },
            { name: 'Derek Thompson', role: 'COO', color: 'bg-green-100 text-green-800', desc: 'Pragmatic operations executor' },
            { name: 'Priya Sharma', role: 'Finance Director', color: 'bg-amber-100 text-amber-800', desc: 'Skeptical numbers person' },
            { name: 'Marcus Williams', role: 'VP Brand', color: 'bg-purple-100 text-purple-800', desc: 'Enthusiastic community champion' },
          ].map((agent) => (
            <div key={agent.name} className="bg-white rounded-lg p-4 border shadow-sm">
              <div className={`inline-block px-2 py-1 rounded text-xs font-medium mb-2 ${agent.color}`}>
                {agent.role}
              </div>
              <h3 className="font-semibold">{agent.name}</h3>
              <p className="text-sm text-slate-500">{agent.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-white mt-12">
        <div className="container mx-auto px-4 py-6 text-center text-sm text-slate-500">
          Built for the Agentic Orchestration and Collaboration Hackathon
        </div>
      </footer>
    </div>
  );
}
