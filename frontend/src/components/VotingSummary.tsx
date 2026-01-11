import { Card, CardContent } from '@/components/ui/card';
import { ThumbsUp, ThumbsDown, HelpCircle, AlertTriangle } from 'lucide-react';
import type { StakeholderVote } from '@/lib/api';

interface VotingSummaryProps {
  votes: StakeholderVote[];
  conflictsDetected?: boolean;
}

const voteColors: Record<string, { bg: string; text: string }> = {
  STRONG_APPROVE: { bg: 'bg-green-100', text: 'text-green-700' },
  APPROVE: { bg: 'bg-green-50', text: 'text-green-600' },
  CONDITIONAL: { bg: 'bg-amber-100', text: 'text-amber-700' },
  REJECT: { bg: 'bg-red-100', text: 'text-red-700' },
};

const voteIcons: Record<string, React.ReactNode> = {
  STRONG_APPROVE: <ThumbsUp className="w-3 h-3" />,
  APPROVE: <ThumbsUp className="w-3 h-3" />,
  CONDITIONAL: <HelpCircle className="w-3 h-3" />,
  REJECT: <ThumbsDown className="w-3 h-3" />,
};

export function VotingSummary({ votes, conflictsDetected = false }: VotingSummaryProps) {
  if (votes.length === 0) return null;

  const averageScore = Math.round(votes.reduce((sum, v) => sum + v.score, 0) / votes.length);
  const averageConfidence = Math.round(
    votes.reduce((sum, v) => sum + v.confidence, 0) / votes.length
  );

  // Vote distribution
  const voteDistribution = votes.reduce((acc, v) => {
    acc[v.vote] = (acc[v.vote] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Get overall recommendation
  const hasReject = votes.some((v) => v.vote === 'REJECT');
  const conditionalCount = votes.filter((v) => v.vote === 'CONDITIONAL').length;
  const approveCount = votes.filter(
    (v) => v.vote === 'APPROVE' || v.vote === 'STRONG_APPROVE'
  ).length;

  let overallStatus: 'positive' | 'mixed' | 'negative' = 'mixed';
  if (hasReject) {
    overallStatus = 'negative';
  } else if (conditionalCount === 0 && approveCount === votes.length) {
    overallStatus = 'positive';
  }

  const statusColors = {
    positive: 'border-green-200 bg-green-50/50',
    mixed: 'border-amber-200 bg-amber-50/50',
    negative: 'border-red-200 bg-red-50/50',
  };

  return (
    <Card className={`mt-4 ${statusColors[overallStatus]}`}>
      <CardContent className="py-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          {/* Individual votes */}
          <div className="flex flex-wrap gap-2">
            {votes.map((vote) => (
              <div
                key={vote.agent_id}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium ${voteColors[vote.vote]?.bg} ${voteColors[vote.vote]?.text}`}
              >
                {voteIcons[vote.vote]}
                <span className="hidden sm:inline">
                  {vote.stakeholder_name.split(' ')[0]}:
                </span>
                <span className="font-bold">{vote.score}</span>
              </div>
            ))}
          </div>

          {/* Summary stats */}
          <div className="flex items-center gap-6">
            {/* Conflict warning */}
            {conflictsDetected && (
              <div className="flex items-center gap-1.5 text-amber-600">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm font-medium">Conflicts</span>
              </div>
            )}

            {/* Average confidence */}
            <div className="text-center">
              <p className="text-xs text-slate-500">Confidence</p>
              <p className="font-semibold text-slate-700">{averageConfidence}%</p>
            </div>

            {/* Average score */}
            <div className="text-center">
              <p className="text-xs text-slate-500">Avg Score</p>
              <p
                className={`text-2xl font-bold ${
                  averageScore >= 75
                    ? 'text-green-600'
                    : averageScore >= 50
                    ? 'text-amber-600'
                    : 'text-red-600'
                }`}
              >
                {averageScore}
              </p>
            </div>
          </div>
        </div>

        {/* Vote distribution bar */}
        <div className="mt-4">
          <div className="flex h-2 rounded-full overflow-hidden bg-slate-100">
            {Object.entries(voteDistribution).map(([vote, count]) => {
              const width = (count / votes.length) * 100;
              const colors: Record<string, string> = {
                STRONG_APPROVE: 'bg-green-500',
                APPROVE: 'bg-green-400',
                CONDITIONAL: 'bg-amber-400',
                REJECT: 'bg-red-500',
              };
              return (
                <div
                  key={vote}
                  className={`${colors[vote]} transition-all duration-300`}
                  style={{ width: `${width}%` }}
                />
              );
            })}
          </div>
          <div className="flex justify-between mt-1.5 text-xs text-slate-500">
            <span>
              {approveCount} Approve
              {conditionalCount > 0 && ` / ${conditionalCount} Conditional`}
              {hasReject && ` / ${voteDistribution.REJECT || 0} Reject`}
            </span>
            <span>{votes.length} total votes</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
