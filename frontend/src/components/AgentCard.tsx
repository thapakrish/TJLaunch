import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, CheckCircle, AlertCircle, ThumbsUp, ThumbsDown, HelpCircle } from 'lucide-react';
import type { StakeholderVote, AgentEvent } from '@/lib/api';

interface AgentCardProps {
  agentId: string;
  name: string;
  role: string;
  color: string;
  avatar: string;
  status: 'waiting' | 'thinking' | 'completed' | 'error';
  thinkingText?: string;
  vote?: StakeholderVote;
  latestEvent?: AgentEvent;
}

const colorClasses: Record<string, { bg: string; text: string; border: string }> = {
  blue: { bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200' },
  green: { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-200' },
  amber: { bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-200' },
  purple: { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' },
};

const voteColors: Record<string, { bg: string; text: string }> = {
  STRONG_APPROVE: { bg: 'bg-green-500', text: 'text-white' },
  APPROVE: { bg: 'bg-green-400', text: 'text-white' },
  CONDITIONAL: { bg: 'bg-amber-400', text: 'text-white' },
  REJECT: { bg: 'bg-red-500', text: 'text-white' },
};

const voteIcons: Record<string, React.ReactNode> = {
  STRONG_APPROVE: <ThumbsUp className="w-4 h-4" />,
  APPROVE: <ThumbsUp className="w-4 h-4" />,
  CONDITIONAL: <HelpCircle className="w-4 h-4" />,
  REJECT: <ThumbsDown className="w-4 h-4" />,
};

export function AgentCard({
  agentId,
  name,
  role,
  color,
  avatar,
  status,
  thinkingText,
  vote,
  latestEvent,
}: AgentCardProps) {
  const colors = colorClasses[color] || colorClasses.blue;

  return (
    <Card className={`transition-all duration-300 ${status === 'thinking' ? 'ring-2 ring-blue-400 shadow-lg' : ''}`}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {/* Avatar */}
            <div className={`w-10 h-10 rounded-full ${colors.bg} ${colors.text} flex items-center justify-center font-bold text-lg`}>
              {avatar}
            </div>
            <div>
              <CardTitle className="text-base">{name}</CardTitle>
              <p className={`text-xs ${colors.text} font-medium`}>{role}</p>
            </div>
          </div>

          {/* Status indicator */}
          <div className="flex items-center gap-2">
            {status === 'waiting' && (
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-slate-300" />
                Waiting
              </span>
            )}
            {status === 'thinking' && (
              <span className="text-xs text-blue-500 flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" />
                Analyzing
              </span>
            )}
            {status === 'completed' && (
              <span className="text-xs text-green-500 flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                Done
              </span>
            )}
            {status === 'error' && (
              <span className="text-xs text-red-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                Error
              </span>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {/* Thinking text */}
        {status === 'thinking' && thinkingText && (
          <div className="mb-3 p-2 bg-slate-50 rounded text-sm text-slate-600 italic">
            {thinkingText}
          </div>
        )}

        {/* Latest event while thinking */}
        {status === 'thinking' && latestEvent && !thinkingText && (
          <div className="mb-3 p-2 bg-slate-50 rounded text-sm text-slate-600 italic">
            {latestEvent.content}
          </div>
        )}

        {/* Vote display */}
        {status === 'completed' && vote && (
          <div className="space-y-3">
            {/* Vote badge */}
            <div className="flex items-center justify-between">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${voteColors[vote.vote]?.bg} ${voteColors[vote.vote]?.text}`}>
                {voteIcons[vote.vote]}
                {vote.vote.replace('_', ' ')}
              </span>
              <div className="text-right">
                <span className="text-2xl font-bold">{vote.score}</span>
                <span className="text-sm text-slate-400">/100</span>
              </div>
            </div>

            {/* Summary */}
            <p className="text-sm text-slate-600">{vote.summary}</p>

            {/* Key concerns preview */}
            {vote.key_concerns.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500">Key Concerns:</p>
                <ul className="text-xs text-slate-600 space-y-0.5">
                  {vote.key_concerns.slice(0, 2).map((concern, idx) => (
                    <li key={idx} className="flex items-start gap-1">
                      <span className={`inline-block w-1.5 h-1.5 rounded-full mt-1.5 ${
                        concern.severity === 'HIGH' ? 'bg-red-500' :
                        concern.severity === 'MEDIUM' ? 'bg-amber-500' : 'bg-slate-400'
                      }`} />
                      {concern.issue}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Waiting state */}
        {status === 'waiting' && (
          <div className="text-sm text-slate-400 text-center py-4">
            Waiting to start analysis...
          </div>
        )}

        {/* Error state */}
        {status === 'error' && (
          <div className="text-sm text-red-500 text-center py-4">
            Analysis failed. Please retry.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
