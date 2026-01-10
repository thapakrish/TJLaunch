import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  getSession,
  startResearch,
  getResearch,
  type Session,
  type ResearchData,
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
  TrendingUp,
  Store,
  Briefcase,
  Truck,
  CheckCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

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
  const [research, setResearch] = useState<ResearchData | null>(null);
  const [researchStatus, setResearchStatus] = useState<string>('pending');
  const [loading, setLoading] = useState(true);
  const [researchLoading, setResearchLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    fetchSession();
    fetchResearch();
  }, [fetchSession, fetchResearch]);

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

  const handleStartResearch = async () => {
    if (!sessionId) return;

    setResearchLoading(true);
    try {
      await startResearch(sessionId);
      setResearchStatus('in_progress');
      // Start polling
      setTimeout(fetchResearch, 1000);
    } catch (err) {
      console.error('Failed to start research:', err);
    } finally {
      setResearchLoading(false);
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

      <main className="container mx-auto px-4 py-8 max-w-5xl">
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

        {/* Research Section */}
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
                <Button
                  className="w-full"
                  onClick={handleStartResearch}
                  disabled={researchLoading}
                >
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
                    <p className="text-sm text-slate-400 mt-1">This may take a few moments</p>
                  </div>
                </div>
              )}

              {researchStatus === 'failed' && (
                <div className="text-center py-4">
                  <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
                  <p className="text-red-600 mb-4">Research failed</p>
                  <Button variant="outline" onClick={handleStartResearch}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Retry
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Research Results */}
        {researchCompleted && research && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-500" />
              Research Results
            </h2>

            {/* Demographics */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-500" />
                  Demographics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-slate-500">Population</p>
                    <p className="text-lg font-semibold">{research.demographics.population.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Median Income</p>
                    <p className="text-lg font-semibold">${research.demographics.median_income.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Median Age</p>
                    <p className="text-lg font-semibold">{research.demographics.median_age}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">College Educated</p>
                    <p className="text-lg font-semibold">{Math.round(research.demographics.education_bachelors_plus * 100)}%</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Households</p>
                    <p className="text-lg font-semibold">{research.demographics.households.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">5-Year Growth</p>
                    <p className="text-lg font-semibold text-green-600">+{Math.round(research.demographics.population_growth_5yr * 100)}%</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Demand Signals */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-purple-500" />
                  Community Demand
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {research.demand_signals.petition_signatures !== null && research.demand_signals.petition_signatures > 0 && (
                    <div className="p-3 bg-green-50 rounded-lg">
                      <p className="text-sm text-slate-500">Petition Signatures</p>
                      <p className="text-xl font-bold text-green-700">
                        {research.demand_signals.petition_signatures.toLocaleString()}
                      </p>
                    </div>
                  )}
                  {research.demand_signals.social_media_mentions !== null && (
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-slate-500">Social Mentions</p>
                      <p className="text-xl font-bold text-blue-700">
                        {research.demand_signals.social_media_mentions.toLocaleString()}
                      </p>
                    </div>
                  )}
                  {research.demand_signals.press_sentiment && (
                    <div className="p-3 bg-slate-50 rounded-lg">
                      <p className="text-sm text-slate-500">Press Sentiment</p>
                      <p className="text-xl font-bold capitalize">
                        {research.demand_signals.press_sentiment}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Competitors */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Store className="w-5 h-5 text-red-500" />
                  Competition
                </CardTitle>
                <CardDescription>
                  Market saturation: <span className="font-medium">{research.competitor_analysis.market_saturation}</span>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {research.competitor_analysis.competitors.map((comp, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                      <div>
                        <p className="font-medium">{comp.name}</p>
                        <p className="text-sm text-slate-500">{comp.address}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{comp.distance_miles} mi</p>
                        {comp.rating && (
                          <p className="text-sm text-slate-500">{comp.rating} stars</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Labor Market */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-amber-500" />
                  Labor Market
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-slate-500">Unemployment Rate</p>
                    <p className="text-lg font-semibold">{(research.labor_market.unemployment_rate * 100).toFixed(1)}%</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Avg Retail Wage</p>
                    <p className="text-lg font-semibold">${research.labor_market.retail_wage_avg}/hr</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Labor Pool</p>
                    <p className="text-lg font-semibold">{research.labor_market.labor_pool_size}</p>
                  </div>
                  {research.labor_market.university_nearby && (
                    <div className="col-span-2 md:col-span-3">
                      <p className="text-sm text-slate-500">University Nearby</p>
                      <p className="font-medium">{research.labor_market.university_name}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Supply Chain */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Truck className="w-5 h-5 text-green-500" />
                  Supply Chain
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-slate-500">Nearest Distribution Center</p>
                    <p className="font-medium">{research.supply_chain.nearest_dc.location}</p>
                    <p className="text-sm text-slate-500">
                      {research.supply_chain.nearest_dc.distance_miles} miles
                      {research.supply_chain.nearest_dc.drive_time_minutes &&
                        ` (~${research.supply_chain.nearest_dc.drive_time_minutes} min drive)`}
                    </p>
                  </div>
                  {research.supply_chain.delivery_frequency && (
                    <div>
                      <p className="text-sm text-slate-500">Delivery Frequency</p>
                      <p className="font-medium">{research.supply_chain.delivery_frequency}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Site Details from Research */}
            {research.site_details && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Building className="w-5 h-5 text-slate-500" />
                    Site Assessment
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {research.site_details.building_age_years && (
                      <div>
                        <p className="text-sm text-slate-500">Building Age</p>
                        <p className="font-medium">{research.site_details.building_age_years} years</p>
                      </div>
                    )}
                    {research.site_details.zoning && (
                      <div>
                        <p className="text-sm text-slate-500">Zoning</p>
                        <p className="font-medium">{research.site_details.zoning}</p>
                      </div>
                    )}
                    {research.site_details.hvac_condition && (
                      <div>
                        <p className="text-sm text-slate-500">HVAC Condition</p>
                        <p className="font-medium">{research.site_details.hvac_condition}</p>
                      </div>
                    )}
                    {research.site_details.loading_dock && (
                      <div>
                        <p className="text-sm text-slate-500">Loading Dock</p>
                        <p className="font-medium">{research.site_details.loading_dock}</p>
                      </div>
                    )}
                    {research.site_details.liquor_license_status && (
                      <div className="col-span-2">
                        <p className="text-sm text-slate-500">Liquor License</p>
                        <p className="font-medium">{research.site_details.liquor_license_status}</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Comparable Stores */}
            {research.comparable_stores.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Comparable Stores</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {research.comparable_stores.map((store, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                        <div>
                          <p className="font-medium">{store.location}</p>
                          <p className="text-sm text-slate-500">{store.address}</p>
                        </div>
                        <div className="text-right">
                          {store.annual_revenue && (
                            <p className="font-medium text-green-600">
                              ${(store.annual_revenue / 1000000).toFixed(1)}M/yr
                            </p>
                          )}
                          <p className="text-sm text-slate-500">{store.distance_miles} mi away</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Next Step: Start Stakeholder Review */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Next Step</CardTitle>
                <CardDescription>
                  Research complete! Ready to start stakeholder review.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" disabled>
                  <Play className="w-4 h-4 mr-2" />
                  Start Stakeholder Review (Coming in Phase 3)
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
