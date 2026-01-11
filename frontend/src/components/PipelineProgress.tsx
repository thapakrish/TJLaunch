import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  CheckCircle,
  Loader2,
  ChevronDown,
  ChevronUp,
  Search,
  Users,
  Scale,
  FileCheck,
} from 'lucide-react';

interface PipelineStage {
  key: string;
  label: string;
  icon: React.ReactNode;
  completedAt?: string | null;
}

interface PipelineProgressProps {
  currentStage: string | null;
  researchCompleted: string | null;
  votingCompleted: string | null;
  resolutionCompleted: string | null;
  decisionCompleted: string | null;
  conflictsDetected?: boolean;
}

const PIPELINE_STAGES: Omit<PipelineStage, 'completedAt'>[] = [
  { key: 'research', label: 'Market Research', icon: <Search className="w-4 h-4" /> },
  { key: 'voting', label: 'Stakeholder Voting', icon: <Users className="w-4 h-4" /> },
  { key: 'resolution', label: 'Conflict Resolution', icon: <Scale className="w-4 h-4" /> },
  { key: 'decision', label: 'Final Decision', icon: <FileCheck className="w-4 h-4" /> },
];

export function PipelineProgress({
  currentStage,
  researchCompleted,
  votingCompleted,
  resolutionCompleted,
  decisionCompleted,
  conflictsDetected = false,
}: PipelineProgressProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  const stages: PipelineStage[] = PIPELINE_STAGES.map((stage) => ({
    ...stage,
    completedAt:
      stage.key === 'research' ? researchCompleted :
      stage.key === 'voting' ? votingCompleted :
      stage.key === 'resolution' ? resolutionCompleted :
      decisionCompleted,
  }));

  const completedCount = stages.filter((s) => s.completedAt).length;
  const progressPercent = Math.round((completedCount / stages.length) * 100);
  const isComplete = completedCount === stages.length;

  const getStageStatus = (stage: PipelineStage, index: number) => {
    if (stage.completedAt) return 'complete';
    if (currentStage === stage.key) return 'in_progress';
    // Check if previous stage is complete or in progress
    if (index > 0) {
      const prevStage = stages[index - 1];
      if (prevStage.completedAt || currentStage === prevStage.key) {
        return 'pending';
      }
    }
    return 'locked';
  };

  const statusColors = {
    complete: 'bg-green-500 text-white',
    in_progress: 'bg-blue-500 text-white animate-pulse',
    pending: 'bg-slate-200 text-slate-500',
    locked: 'bg-slate-100 text-slate-300',
  };

  const lineColors = {
    complete: 'bg-green-500',
    in_progress: 'bg-blue-300',
    pending: 'bg-slate-200',
    locked: 'bg-slate-100',
  };

  return (
    <Card className={`mb-6 ${isComplete ? 'border-green-200 bg-green-50/30' : ''}`}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CardTitle className="text-lg">Evaluation Pipeline</CardTitle>
            {isComplete && (
              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                Complete
              </span>
            )}
            {conflictsDetected && !isComplete && (
              <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                Conflicts Detected
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {/* Progress indicator */}
            <div className="flex items-center gap-2">
              <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    isComplete ? 'bg-green-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="text-sm text-slate-500 font-medium">
                {completedCount}/{stages.length}
              </span>
            </div>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1 hover:bg-slate-100 rounded"
            >
              {isExpanded ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>
          </div>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent>
          {/* Horizontal Pipeline */}
          <div className="relative">
            <div className="flex items-center justify-between">
              {stages.map((stage, index) => {
                const status = getStageStatus(stage, index);
                const isLast = index === stages.length - 1;

                return (
                  <div key={stage.key} className="flex items-center flex-1">
                    {/* Stage node */}
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${statusColors[status]}`}
                      >
                        {status === 'complete' ? (
                          <CheckCircle className="w-5 h-5" />
                        ) : status === 'in_progress' ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          stage.icon
                        )}
                      </div>
                      <div className="mt-2 text-center">
                        <p
                          className={`text-xs font-medium ${
                            status === 'complete'
                              ? 'text-green-700'
                              : status === 'in_progress'
                              ? 'text-blue-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {stage.label}
                        </p>
                        {stage.completedAt && (
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {new Date(stage.completedAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        )}
                        {status === 'in_progress' && (
                          <p className="text-[10px] text-blue-500 mt-0.5">In Progress</p>
                        )}
                      </div>
                    </div>

                    {/* Connector line */}
                    {!isLast && (
                      <div className="flex-1 mx-2">
                        <div
                          className={`h-1 rounded transition-all duration-500 ${
                            stage.completedAt
                              ? lineColors.complete
                              : status === 'in_progress'
                              ? lineColors.in_progress
                              : lineColors.pending
                          }`}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
