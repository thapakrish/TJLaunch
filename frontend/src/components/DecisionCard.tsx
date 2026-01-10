import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, XCircle, AlertTriangle, Loader2, ArrowRight, AlertCircle, Shield } from 'lucide-react';
import type { FinalDecision } from '@/lib/api';

interface DecisionCardProps {
  decision: FinalDecision | null;
  isLoading?: boolean;
  error?: string;
}

const decisionStyles = {
  GO: {
    bg: 'bg-green-50 border-green-200',
    icon: <CheckCircle className="w-12 h-12 text-green-500" />,
    badge: 'bg-green-500 text-white',
    text: 'text-green-700',
    label: 'GO',
  },
  NO_GO: {
    bg: 'bg-red-50 border-red-200',
    icon: <XCircle className="w-12 h-12 text-red-500" />,
    badge: 'bg-red-500 text-white',
    text: 'text-red-700',
    label: 'NO GO',
  },
  CONDITIONAL: {
    bg: 'bg-amber-50 border-amber-200',
    icon: <AlertTriangle className="w-12 h-12 text-amber-500" />,
    badge: 'bg-amber-500 text-white',
    text: 'text-amber-700',
    label: 'CONDITIONAL',
  },
};

export function DecisionCard({ decision, isLoading, error }: DecisionCardProps) {
  if (error) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="pt-6">
          <div className="flex items-center gap-3 text-red-600">
            <AlertCircle className="w-6 h-6" />
            <div>
              <p className="font-medium">Decision Generation Failed</p>
              <p className="text-sm text-red-500">{error}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading || !decision) {
    return (
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center gap-3 py-8">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            <span className="text-lg font-medium text-blue-700">
              Generating Final Decision...
            </span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const style = decisionStyles[decision.decision];

  return (
    <Card className={`border-2 ${style.bg}`}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl">Final Decision</CardTitle>
          <span className={`px-4 py-2 rounded-full text-lg font-bold ${style.badge}`}>
            {style.label}
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Main decision display */}
        <div className="flex items-center gap-6">
          {style.icon}
          <div className="flex-1">
            <p className={`text-lg font-semibold ${style.text}`}>{decision.summary}</p>
          </div>
          <div className="text-right">
            <div className="text-4xl font-bold text-slate-800">{decision.score}</div>
            <div className="text-sm text-slate-500">Composite Score</div>
          </div>
        </div>

        {/* Confidence meter */}
        <div className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">Confidence Level</span>
            <span className="font-medium">{decision.confidence}%</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full ${
                decision.confidence >= 80 ? 'bg-green-500' :
                decision.confidence >= 60 ? 'bg-amber-500' : 'bg-red-500'
              }`}
              style={{ width: `${decision.confidence}%` }}
            />
          </div>
        </div>

        {/* Rationale */}
        <div className="space-y-2 p-4 bg-white/50 rounded-lg">
          <h4 className="font-semibold text-slate-700">Rationale</h4>
          <p className="text-sm text-slate-600">{decision.rationale}</p>
        </div>

        {/* Conditions */}
        {decision.conditions.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-semibold text-slate-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Conditions for Approval
            </h4>
            <ul className="space-y-1">
              {decision.conditions.map((condition, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm">
                  <span className="text-amber-500 mt-1">•</span>
                  <span className="text-slate-600">{condition}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Next Steps */}
        {decision.next_steps.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-semibold text-slate-700 flex items-center gap-2">
              <ArrowRight className="w-4 h-4 text-blue-500" />
              Recommended Next Steps
            </h4>
            <ul className="space-y-1">
              {decision.next_steps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm">
                  <span className="text-blue-500 font-medium">{idx + 1}.</span>
                  <span className="text-slate-600">{step}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Risks Accepted */}
        {decision.risks_accepted.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-semibold text-slate-700 flex items-center gap-2">
              <Shield className="w-4 h-4 text-slate-500" />
              Risks Accepted
            </h4>
            <ul className="space-y-1">
              {decision.risks_accepted.map((risk, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm">
                  <span className="text-slate-400 mt-1">•</span>
                  <span className="text-slate-600">{risk}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Stakeholder Alignment */}
        {decision.stakeholder_alignment && (
          <div className="space-y-3 pt-4 border-t">
            <h4 className="font-semibold text-slate-700">Stakeholder Alignment</h4>
            <div className="flex gap-4 flex-wrap">
              {decision.stakeholder_alignment.aligned.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 bg-green-500 rounded-full" />
                  <span className="text-sm text-slate-600">
                    Aligned: {decision.stakeholder_alignment.aligned.length}
                  </span>
                </div>
              )}
              {decision.stakeholder_alignment.conditional.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 bg-amber-500 rounded-full" />
                  <span className="text-sm text-slate-600">
                    Conditional: {decision.stakeholder_alignment.conditional.length}
                  </span>
                </div>
              )}
              {decision.stakeholder_alignment.opposed.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 bg-red-500 rounded-full" />
                  <span className="text-sm text-slate-600">
                    Opposed: {decision.stakeholder_alignment.opposed.length}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
