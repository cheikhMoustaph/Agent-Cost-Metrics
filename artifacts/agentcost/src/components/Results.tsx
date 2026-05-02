import { CalculationResults, CalculatorInputs, formatCurrency, formatNumber } from '@/lib/calculations';
import { models } from '@/lib/models';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Share2, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';

interface ResultsProps {
  results: CalculationResults;
  inputs: CalculatorInputs;
}

export function Results({ results, inputs }: ResultsProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const selectedModel = models.find(m => m.id === inputs.modelId) ?? models[0];

  const getFullSummary = () => {
    return [
      `AgentCost.io — AI Agent Cost Estimate`,
      `Model: ${selectedModel.name}`,
      `Users: ${formatNumber(inputs.users)} | Runs/user/day: ${inputs.runsPerUserPerDay} | Steps/run: ${inputs.stepsPerRun}`,
      ``,
      `── Monthly Cost ──────────────────`,
      `Total:              ${formatCurrency(results.monthlyCost)}`,
      `Input tokens:       ${formatCurrency(results.inputCost)}`,
      `Output tokens:      ${formatCurrency(results.outputCost)}`,
      `Tools/APIs:         ${formatCurrency(results.toolCost)}`,
      `Workflows:          ${formatCurrency(results.workflowCost)}`,
      `Memory:             ${formatCurrency(results.memoryCost)}`,
      ``,
      `── Projections ──────────────────`,
      `Daily:              ${formatCurrency(results.dailyCost)}`,
      `Per run:            ${formatCurrency(results.costPerRun)}`,
      `Per user/month:     ${formatCurrency(results.costPerUserPerMonth)}`,
      `Yearly:             ${formatCurrency(results.yearlyCost)}`,
      ``,
      `Calculated at agentcost.io`,
    ].join('\n');
  };

  const getShareText = () =>
    `I estimated my AI agent will cost ${formatCurrency(results.monthlyCost)}/month using AgentCost.io`;

  const handleCopyEstimate = async () => {
    try {
      await navigator.clipboard.writeText(getFullSummary());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({ title: 'Estimate copied', description: 'Full breakdown copied to clipboard.' });
    } catch {
      toast({ title: 'Copy failed', description: 'Please copy manually.', variant: 'destructive' });
    }
  };

  const handleShare = async () => {
    const text = getShareText();
    if (navigator.share) {
      try {
        await navigator.share({ title: 'AgentCost.io Estimate', text, url: window.location.href });
      } catch {
        // User cancelled — no-op
      }
    } else {
      try {
        await navigator.clipboard.writeText(text);
        toast({ title: 'Share text copied', description: 'Paste it anywhere to share.' });
      } catch {
        toast({ title: 'Copy failed', description: 'Please copy manually.', variant: 'destructive' });
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Primary cost cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Monthly — spans 2 cols */}
        <Card className="col-span-2 bg-primary/10 border-primary/25 shadow-xl overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent pointer-events-none" />
          <CardContent className="p-5 sm:p-6 relative z-10">
            <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-2">
              Estimated Monthly Cost
            </p>
            <p
              className="text-4xl sm:text-5xl font-bold text-foreground font-mono tabular-nums"
              data-testid="result-monthly-cost"
            >
              {formatCurrency(results.monthlyCost)}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              {formatNumber(results.monthlyRuns)} runs / month &middot; {selectedModel.name}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4 sm:p-5">
            <p className="text-xs text-muted-foreground mb-1.5">Daily</p>
            <p className="text-xl sm:text-2xl font-semibold font-mono tabular-nums" data-testid="result-daily-cost">
              {formatCurrency(results.dailyCost)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4 sm:p-5">
            <p className="text-xs text-muted-foreground mb-1.5">Per Run</p>
            <p className="text-xl sm:text-2xl font-semibold font-mono tabular-nums" data-testid="result-cost-per-run">
              {formatCurrency(results.costPerRun)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4 sm:p-5">
            <p className="text-xs text-muted-foreground mb-1.5">Per User / Mo</p>
            <p className="text-xl sm:text-2xl font-semibold font-mono tabular-nums" data-testid="result-cost-per-user">
              {formatCurrency(results.costPerUserPerMonth)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4 sm:p-5">
            <p className="text-xs text-muted-foreground mb-1.5">Yearly</p>
            <p className="text-xl sm:text-2xl font-semibold font-mono tabular-nums" data-testid="result-yearly-cost">
              {formatCurrency(results.yearlyCost)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Breakdown */}
      <Card className="bg-card/50 border-border/50">
        <CardContent className="p-4 sm:p-5">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-4">
            Cost Breakdown
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
            {[
              { label: 'Input Tokens', value: results.inputCost, testId: 'result-input-cost' },
              { label: 'Output Tokens', value: results.outputCost, testId: 'result-output-cost' },
              { label: 'Tools / APIs', value: results.toolCost, testId: 'result-tool-cost' },
              { label: 'Workflows', value: results.workflowCost, testId: 'result-workflow-cost' },
              { label: 'Memory', value: results.memoryCost, testId: 'result-memory-cost' },
            ].map(({ label, value, testId }) => (
              <div key={label} className="space-y-1">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="font-mono font-medium text-sm tabular-nums" data-testid={testId}>
                  {formatCurrency(value)}
                </p>
                <div className="h-1 rounded-full bg-border overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary/60"
                    style={{
                      width: results.monthlyCost > 0
                        ? `${Math.min(100, (value / results.monthlyCost) * 100)}%`
                        : '0%',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <Button
          variant="secondary"
          onClick={handleCopyEstimate}
          className="gap-2"
          data-testid="button-copy"
        >
          {copied ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Copied!' : 'Copy Estimate'}
        </Button>
        <Button
          variant="secondary"
          onClick={handleShare}
          className="gap-2"
          data-testid="button-share"
        >
          <Share2 className="h-4 w-4" />
          Share
        </Button>
      </div>
    </div>
  );
}
