import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Users,
  DollarSign,
  TrendingUp,
  Store,
  MapPin,
  Briefcase,
  AlertTriangle,
  Loader2,
  Play,
} from 'lucide-react';
import type { ResearchData } from '@/lib/api';

interface ResearchCardProps {
  research: ResearchData | null;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  onStartResearch?: () => void;
  isLoading?: boolean;
}

export function ResearchCard({
  research,
  status,
  onStartResearch,
  isLoading = false,
}: ResearchCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Pending or Failed state
  if (status === 'pending' || status === 'failed') {
    return (
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">Research Phase</CardTitle>
        </CardHeader>
        <CardContent>
          {status === 'pending' && (
            <>
              <p className="text-sm text-slate-500 mb-4">
                Gather market data, demographics, and competitive analysis.
              </p>
              <Button className="w-full" onClick={onStartResearch} disabled={isLoading}>
                {isLoading ? (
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
            </>
          )}
          {status === 'failed' && (
            <div className="text-center py-4">
              <AlertTriangle className="w-8 h-8 text-red-500 mx-auto mb-2" />
              <p className="text-red-600">Research failed. Please try again.</p>
              <Button className="mt-4" onClick={onStartResearch} disabled={isLoading}>
                Retry Research
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  // In Progress state
  if (status === 'in_progress') {
    return (
      <Card className="mb-6 border-blue-200">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
            Research In Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-6">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 relative">
                <div className="absolute inset-0 rounded-full border-4 border-slate-200"></div>
                <div className="absolute inset-0 rounded-full border-4 border-blue-500 border-t-transparent animate-spin"></div>
              </div>
              <p className="text-slate-600">Gathering market data...</p>
              <p className="text-xs text-slate-400 mt-1">This may take a minute</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Completed state - show research data
  if (!research) return null;

  const cannibalizationColor =
    research.competitor_analysis.cannibalization_risk === 'HIGH'
      ? 'text-red-600 bg-red-50'
      : research.competitor_analysis.cannibalization_risk === 'MEDIUM'
      ? 'text-amber-600 bg-amber-50'
      : 'text-green-600 bg-green-50';

  return (
    <Card className="mb-6 border-green-200">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-500" />
            Research Complete
          </CardTitle>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 hover:bg-slate-100 rounded text-slate-500 flex items-center gap-1 text-sm"
          >
            {isExpanded ? 'Hide Details' : 'Show Details'}
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Summary Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
          <MetricItem
            icon={<Users className="w-4 h-4 text-blue-500" />}
            label="Population"
            value={research.demographics.population.toLocaleString()}
          />
          <MetricItem
            icon={<DollarSign className="w-4 h-4 text-green-500" />}
            label="Median Income"
            value={`$${research.demographics.median_income.toLocaleString()}`}
          />
          <MetricItem
            icon={<Store className="w-4 h-4 text-purple-500" />}
            label="Competitors"
            value={research.competitor_analysis.total_competitors.toString()}
            subValue={research.competitor_analysis.market_saturation}
          />
          <MetricItem
            icon={<TrendingUp className="w-4 h-4 text-amber-500" />}
            label="Petitions"
            value={research.demand_signals.petition_signatures?.toLocaleString() || 'N/A'}
          />
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 text-slate-500 mb-1">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-xs">Cannibalization</span>
            </div>
            <span className={`font-semibold px-2 py-0.5 rounded text-xs inline-block ${cannibalizationColor}`}>
              {research.competitor_analysis.cannibalization_risk || 'N/A'}
              {research.competitor_analysis.existing_tj_stores?.length > 0 && (
                <span className="opacity-75 ml-1">
                  ({research.competitor_analysis.existing_tj_stores.length} nearby)
                </span>
              )}
            </span>
          </div>
        </div>

        {/* Expanded Details */}
        {isExpanded && (
          <div className="mt-6 pt-4 border-t space-y-6">
            {/* Demographics */}
            <Section title="Demographics" icon={<Users className="w-4 h-4" />}>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <DetailItem label="Population Growth (5yr)" value={`${research.demographics.population_growth_5yr}%`} />
                <DetailItem label="Median Age" value={research.demographics.median_age.toString()} />
                <DetailItem label="Households" value={research.demographics.households.toLocaleString()} />
                <DetailItem label="Avg Household Size" value={research.demographics.household_size_avg.toString()} />
                <DetailItem label="Education (BA+)" value={`${research.demographics.education_bachelors_plus}%`} />
              </div>
            </Section>

            {/* Demand Signals */}
            <Section title="Demand Signals" icon={<TrendingUp className="w-4 h-4" />}>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                <DetailItem
                  label="Petition Signatures"
                  value={research.demand_signals.petition_signatures?.toLocaleString() || 'N/A'}
                />
                <DetailItem
                  label="Social Media Mentions"
                  value={research.demand_signals.social_media_mentions?.toLocaleString() || 'N/A'}
                />
                <DetailItem
                  label="Press Articles"
                  value={research.demand_signals.local_press_articles?.toString() || 'N/A'}
                />
                {research.demand_signals.press_sentiment && (
                  <DetailItem
                    label="Press Sentiment"
                    value={research.demand_signals.press_sentiment}
                  />
                )}
              </div>
            </Section>

            {/* Competitors */}
            <Section title="Competitor Analysis" icon={<Store className="w-4 h-4" />}>
              <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                <DetailItem
                  label="Total Competitors"
                  value={research.competitor_analysis.total_competitors.toString()}
                />
                <DetailItem
                  label="Market Saturation"
                  value={research.competitor_analysis.market_saturation}
                />
              </div>
              {research.competitor_analysis.competitors.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs text-slate-500 font-medium">Nearby Competitors:</p>
                  <div className="grid gap-2">
                    {research.competitor_analysis.competitors.slice(0, 5).map((comp, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 bg-slate-50 rounded text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span className="font-medium">{comp.name}</span>
                        </div>
                        <span className="text-slate-500">{comp.distance_miles.toFixed(1)} mi</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Section>

            {/* Labor Market */}
            <Section title="Labor Market" icon={<Briefcase className="w-4 h-4" />}>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <DetailItem
                  label="Unemployment Rate"
                  value={`${research.labor_market.unemployment_rate}%`}
                />
                <DetailItem
                  label="Avg Retail Wage"
                  value={`$${research.labor_market.retail_wage_avg}/hr`}
                />
                <DetailItem label="Labor Pool" value={research.labor_market.labor_pool_size} />
                {research.labor_market.university_nearby && (
                  <DetailItem
                    label="University"
                    value={research.labor_market.university_name || 'Yes'}
                  />
                )}
              </div>
            </Section>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function MetricItem({
  icon,
  label,
  value,
  subValue,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  subValue?: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-slate-500 mb-1">
        {icon}
        <span className="text-xs">{label}</span>
      </div>
      <p className="font-semibold">{value}</p>
      {subValue && <p className="text-xs text-slate-400">{subValue}</p>}
    </div>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h4 className="text-sm font-medium text-slate-700 flex items-center gap-2 mb-3">
        {icon}
        {title}
      </h4>
      {children}
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-slate-500 text-xs">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}
