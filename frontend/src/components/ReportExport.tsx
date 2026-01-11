import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Download,
  FileText,
  FileCode,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import type { Session, ResearchData, StakeholderVote, FinalDecision } from '@/lib/api';

interface ReportExportProps {
  session: Session;
  research: ResearchData | null;
  votes: StakeholderVote[];
  decision: FinalDecision | null;
}

export function ReportExport({ session, research, votes, decision }: ReportExportProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);

  const generateHtmlReport = (): string => {
    const decisionColor =
      decision?.decision === 'GO'
        ? '#22c55e'
        : decision?.decision === 'CONDITIONAL'
        ? '#f59e0b'
        : '#ef4444';

    const decisionLabel =
      decision?.decision === 'GO'
        ? 'GO'
        : decision?.decision === 'CONDITIONAL'
        ? 'CONDITIONAL GO'
        : 'NO GO';

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Location Analysis Report - ${session.target_location.city}, ${session.target_location.state}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e293b; background: #f8fafc; }
    .container { max-width: 900px; margin: 0 auto; padding: 40px 20px; }
    .header { background: linear-gradient(135deg, #1e40af 0%, #7c3aed 100%); color: white; padding: 40px; border-radius: 16px; margin-bottom: 24px; }
    .header h1 { font-size: 28px; margin-bottom: 8px; }
    .header p { opacity: 0.9; }
    .decision-badge { display: inline-block; background: ${decisionColor}; color: white; padding: 8px 24px; border-radius: 24px; font-weight: 700; font-size: 18px; margin-top: 16px; }
    .score-circle { width: 80px; height: 80px; border-radius: 50%; background: white; color: ${decisionColor}; display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: 700; float: right; margin-top: -60px; }
    .card { background: white; border-radius: 12px; padding: 24px; margin-bottom: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .card h2 { font-size: 18px; color: #334155; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 16px; }
    .metric { padding: 12px; background: #f8fafc; border-radius: 8px; }
    .metric-label { font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
    .metric-value { font-size: 20px; font-weight: 600; color: #1e293b; }
    .vote-card { display: flex; align-items: center; justify-content: space-between; padding: 16px; background: #f8fafc; border-radius: 8px; margin-bottom: 12px; }
    .vote-info { display: flex; align-items: center; gap: 12px; }
    .vote-avatar { width: 40px; height: 40px; border-radius: 50%; background: #e2e8f0; display: flex; align-items: center; justify-content: center; font-weight: 600; }
    .vote-badge { padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600; }
    .vote-approve { background: #dcfce7; color: #166534; }
    .vote-conditional { background: #fef3c7; color: #92400e; }
    .vote-reject { background: #fee2e2; color: #991b1b; }
    .summary-box { background: #f0f9ff; border-left: 4px solid #3b82f6; padding: 16px; border-radius: 0 8px 8px 0; margin-top: 16px; }
    .conditions-list { margin-top: 12px; padding-left: 20px; }
    .conditions-list li { margin-bottom: 8px; color: #475569; }
    .footer { text-align: center; padding: 24px; color: #64748b; font-size: 14px; }
    @media print { body { background: white; } .container { padding: 20px; } }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${session.target_location.city}, ${session.target_location.state}</h1>
      <p>${session.target_location.address}</p>
      ${decision ? `
        <div class="decision-badge">${decisionLabel}</div>
        <div class="score-circle">${decision.score}</div>
      ` : ''}
    </div>

    ${decision ? `
    <div class="card">
      <h2>Executive Summary</h2>
      <p style="font-size: 16px; color: #475569;">${decision.summary}</p>
      ${decision.rationale ? `
        <div class="summary-box">
          <strong>Rationale:</strong>
          <p style="margin-top: 8px;">${decision.rationale}</p>
        </div>
      ` : ''}
      ${decision.conditions && decision.conditions.length > 0 ? `
        <div style="margin-top: 20px;">
          <strong>Key Conditions:</strong>
          <ul class="conditions-list">
            ${decision.conditions.map(c => `<li>${c}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
    </div>
    ` : ''}

    <div class="card">
      <h2>Site Details</h2>
      <div class="grid">
        <div class="metric">
          <div class="metric-label">Square Footage</div>
          <div class="metric-value">${session.site_details?.square_footage?.toLocaleString() || 'N/A'} sqft</div>
        </div>
        <div class="metric">
          <div class="metric-label">Parking Spaces</div>
          <div class="metric-value">${session.site_details?.parking_spaces || 'N/A'}</div>
        </div>
        <div class="metric">
          <div class="metric-label">Lease Rate</div>
          <div class="metric-value">$${session.site_details?.lease_rate_sqft || 'N/A'}/sqft</div>
        </div>
      </div>
    </div>

    ${research ? `
    <div class="card">
      <h2>Market Research</h2>
      <div class="grid">
        <div class="metric">
          <div class="metric-label">Population</div>
          <div class="metric-value">${research.demographics.population.toLocaleString()}</div>
        </div>
        <div class="metric">
          <div class="metric-label">Median Income</div>
          <div class="metric-value">$${research.demographics.median_income.toLocaleString()}</div>
        </div>
        <div class="metric">
          <div class="metric-label">Median Age</div>
          <div class="metric-value">${research.demographics.median_age}</div>
        </div>
        <div class="metric">
          <div class="metric-label">Competitors</div>
          <div class="metric-value">${research.competitor_analysis.total_competitors}</div>
        </div>
        <div class="metric">
          <div class="metric-label">Petition Signatures</div>
          <div class="metric-value">${research.demand_signals.petition_signatures?.toLocaleString() || 'N/A'}</div>
        </div>
        <div class="metric">
          <div class="metric-label">Market Saturation</div>
          <div class="metric-value">${research.competitor_analysis.market_saturation}</div>
        </div>
      </div>
    </div>
    ` : ''}

    ${votes.length > 0 ? `
    <div class="card">
      <h2>Stakeholder Votes</h2>
      ${votes.map(vote => `
        <div class="vote-card">
          <div class="vote-info">
            <div class="vote-avatar">${vote.stakeholder_name.charAt(0)}</div>
            <div>
              <strong>${vote.stakeholder_name}</strong>
              <div style="font-size: 12px; color: #64748b;">${vote.stakeholder_role}</div>
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 12px;">
            <span class="vote-badge ${
              vote.vote.includes('APPROVE') ? 'vote-approve' :
              vote.vote === 'CONDITIONAL' ? 'vote-conditional' : 'vote-reject'
            }">${vote.vote.replace('_', ' ')}</span>
            <strong style="font-size: 20px;">${vote.score}</strong>
          </div>
        </div>
      `).join('')}
    </div>
    ` : ''}

    <div class="footer">
      <p>Generated by TJ Launch Advisor on ${new Date().toLocaleDateString()}</p>
      <p style="margin-top: 4px; font-size: 12px;">Session ID: ${session.session_id}</p>
    </div>
  </div>
</body>
</html>`;
  };

  const handleDownloadHtml = () => {
    setIsGenerating(true);
    try {
      const html = generateHtmlReport();
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `location-report-${session.target_location.city?.toLowerCase().replace(/\s+/g, '-')}-${session.target_location.state?.toLowerCase()}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePreview = () => {
    const html = generateHtmlReport();
    setPreviewHtml(html);
  };

  const handlePrint = () => {
    const html = generateHtmlReport();
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.onload = () => {
        printWindow.print();
      };
    }
  };

  // Only show when we have a decision
  if (!decision) return null;

  return (
    <>
      <Card className="mt-6 border-slate-200">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="w-5 h-5 text-slate-500" />
            Export Report
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-500 mb-4">
            Download or print the complete analysis report for this location.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={handleDownloadHtml} disabled={isGenerating}>
              {isGenerating ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <FileCode className="w-4 h-4 mr-2" />
              )}
              Download HTML
            </Button>
            <Button variant="outline" onClick={handlePrint}>
              <Download className="w-4 h-4 mr-2" />
              Print / Save as PDF
            </Button>
            <Button variant="ghost" onClick={handlePreview}>
              <ExternalLink className="w-4 h-4 mr-2" />
              Preview
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Preview Modal */}
      {previewHtml && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-semibold">Report Preview</h3>
              <div className="flex gap-2">
                <Button size="sm" onClick={handleDownloadHtml}>
                  <Download className="w-4 h-4 mr-1" />
                  Download
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setPreviewHtml(null)}>
                  Close
                </Button>
              </div>
            </div>
            <div className="flex-1 overflow-auto">
              <iframe
                srcDoc={previewHtml}
                className="w-full h-full min-h-[600px]"
                title="Report Preview"
                sandbox="allow-same-origin"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
