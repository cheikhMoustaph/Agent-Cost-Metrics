import { CalculationResults, formatCurrency, formatNumber } from '@/lib/calculations';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Share2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ResultsProps {
  results: CalculationResults;
}

export function Results({ results }: ResultsProps) {
  const { toast } = useToast();

  const handleCopyEstimate = () => {
    const text = `I estimated my AI agent will cost ${formatCurrency(results.monthlyCost)}/month using AgentCost.io`;
    navigator.clipboard.writeText(text);
    toast({
      title: "Estimate copied",
      description: "Copied to clipboard.",
    });
  };

  const handleShare = () => {
    const text = `I estimated my AI agent will cost ${formatCurrency(results.monthlyCost)}/month using AgentCost.io`;
    if (navigator.share) {
      navigator.share({
        title: 'AgentCost.io Estimate',
        text: text,
        url: window.location.href,
      }).catch(console.error);
    } else {
      handleCopyEstimate();
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="lg:col-span-2 bg-primary/10 border-primary/20 shadow-xl overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent pointer-events-none" />
          <CardContent className="p-6 relative z-10 flex flex-col justify-center h-full">
            <p className="text-sm font-medium text-primary uppercase tracking-wider mb-2">Estimated Monthly Cost</p>
            <h2 className="text-5xl font-bold text-foreground font-mono" data-testid="result-monthly-cost">
              {formatCurrency(results.monthlyCost)}
            </h2>
            <p className="text-sm text-muted-foreground mt-2">
              Based on {formatNumber(results.monthlyRuns)} runs/month
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardContent className="p-6 flex flex-col justify-center h-full">
            <p className="text-sm font-medium text-muted-foreground mb-2">Daily Cost</p>
            <h3 className="text-2xl font-semibold font-mono" data-testid="result-daily-cost">
              {formatCurrency(results.dailyCost)}
            </h3>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardContent className="p-6 flex flex-col justify-center h-full">
            <p className="text-sm font-medium text-muted-foreground mb-2">Cost per Run</p>
            <h3 className="text-2xl font-semibold font-mono" data-testid="result-cost-per-run">
              {formatCurrency(results.costPerRun)}
            </h3>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardContent className="p-6 flex flex-col justify-center h-full">
            <p className="text-sm font-medium text-muted-foreground mb-2">Cost per User/Mo</p>
            <h3 className="text-2xl font-semibold font-mono" data-testid="result-cost-per-user">
              {formatCurrency(results.costPerUserPerMonth)}
            </h3>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardContent className="p-6 flex flex-col justify-center h-full">
            <p className="text-sm font-medium text-muted-foreground mb-2">Yearly Cost</p>
            <h3 className="text-2xl font-semibold font-mono" data-testid="result-yearly-cost">
              {formatCurrency(results.yearlyCost)}
            </h3>
          </CardContent>
        </Card>
      </div>

      <div className="pt-4 border-t border-border/50">
        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4">Cost Breakdown</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Input Tokens</p>
            <p className="font-mono font-medium">{formatCurrency(results.inputCost)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Output Tokens</p>
            <p className="font-mono font-medium">{formatCurrency(results.outputCost)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Tools/APIs</p>
            <p className="font-mono font-medium">{formatCurrency(results.toolCost)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Workflows</p>
            <p className="font-mono font-medium">{formatCurrency(results.workflowCost)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Memory</p>
            <p className="font-mono font-medium">{formatCurrency(results.memoryCost)}</p>
          </div>
        </div>
      </div>

      <div className="flex gap-4 pt-4">
        <Button variant="secondary" onClick={handleCopyEstimate} className="gap-2" data-testid="button-copy">
          <Copy className="h-4 w-4" /> Copy Estimate
        </Button>
        <Button variant="secondary" onClick={handleShare} className="gap-2" data-testid="button-share">
          <Share2 className="h-4 w-4" /> Share
        </Button>
      </div>
    </div>
  );
}
