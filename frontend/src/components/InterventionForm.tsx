import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { MessageSquarePlus, ChevronDown, ChevronUp, User } from 'lucide-react';
import type { HumanContext } from '@/lib/api';

interface InterventionFormProps {
  onSubmit: (context: HumanContext) => void;
  disabled?: boolean;
}

const STAKEHOLDERS = [
  { id: 'martha_chen', name: 'Martha Chen', role: 'VP of Real Estate' },
  { id: 'derek_thompson', name: 'Derek Thompson', role: 'COO' },
  { id: 'priya_sharma', name: 'Priya Sharma', role: 'Finance Director' },
  { id: 'marcus_williams', name: 'Marcus Williams', role: 'VP Brand' },
];

export function InterventionForm({ onSubmit, disabled }: InterventionFormProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [globalContext, setGlobalContext] = useState('');
  const [agentContexts, setAgentContexts] = useState<Record<string, string>>({});

  const handleSubmit = () => {
    const context: HumanContext = {};

    if (globalContext.trim()) {
      context.all = globalContext.trim();
    }

    for (const [agentId, text] of Object.entries(agentContexts)) {
      if (text.trim()) {
        (context as any)[agentId] = text.trim();
      }
    }

    onSubmit(context);
  };

  const hasAnyContext = globalContext.trim() || Object.values(agentContexts).some(v => v.trim());

  return (
    <Card className="border-purple-200">
      <CardHeader
        className="py-3 cursor-pointer hover:bg-purple-50/50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-purple-500" />
            <CardTitle className="text-base">Provide Context to Agents</CardTitle>
          </div>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </div>
        {!isExpanded && (
          <CardDescription className="text-sm">
            Click to add additional context or guidance for the AI agents before they analyze
          </CardDescription>
        )}
      </CardHeader>

      {isExpanded && (
        <CardContent className="space-y-4">
          {/* Global context */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <User className="w-4 h-4" />
              Context for All Agents
            </Label>
            <textarea
              className="w-full p-3 border rounded-lg text-sm resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              rows={2}
              placeholder="E.g., 'There's a new development being built nearby that will add 500 residential units...'"
              value={globalContext}
              onChange={(e) => setGlobalContext(e.target.value)}
              disabled={disabled}
            />
          </div>

          {/* Per-agent context */}
          <div className="space-y-3">
            <Label className="text-sm text-slate-600">Or provide specific context per stakeholder:</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {STAKEHOLDERS.map((stakeholder) => (
                <div key={stakeholder.id} className="space-y-1">
                  <label className="text-xs font-medium text-slate-600">
                    {stakeholder.name} ({stakeholder.role})
                  </label>
                  <textarea
                    className="w-full p-2 border rounded text-sm resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    rows={2}
                    placeholder={`Context for ${stakeholder.name}...`}
                    value={agentContexts[stakeholder.id] || ''}
                    onChange={(e) =>
                      setAgentContexts((prev) => ({
                        ...prev,
                        [stakeholder.id]: e.target.value,
                      }))
                    }
                    disabled={disabled}
                  />
                </div>
              ))}
            </div>
          </div>

          {hasAnyContext && (
            <div className="pt-2 border-t">
              <p className="text-xs text-slate-500 mb-2">
                This context will be injected into the agents' analysis. They will consider your input alongside the research data.
              </p>
              <Button
                onClick={handleSubmit}
                disabled={disabled}
                variant="outline"
                className="w-full border-purple-300 text-purple-700 hover:bg-purple-50"
              >
                <MessageSquarePlus className="w-4 h-4 mr-2" />
                Save Context
              </Button>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}
