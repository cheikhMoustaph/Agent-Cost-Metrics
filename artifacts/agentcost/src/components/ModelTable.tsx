import { models } from '@/lib/models';
import { CalculatorInputs, calculateCosts, formatCurrency } from '@/lib/calculations';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ModelTableProps {
  inputs: CalculatorInputs;
}

export function ModelTable({ inputs }: ModelTableProps) {
  const selectedCost = calculateCosts(inputs).monthlyCost;

  const modelComparisons = models.map(model => {
    const cost = calculateCosts({ ...inputs, modelId: model.id }).monthlyCost;
    const diff = cost - selectedCost;
    return {
      ...model,
      cost,
      diff
    };
  }).sort((a, b) => a.cost - b.cost);

  const cheapestModelId = modelComparisons[0].id;

  return (
    <Card className="bg-card/50 backdrop-blur-sm border-border/50">
      <CardHeader>
        <CardTitle className="text-lg font-medium">Model Comparison</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border/50 hover:bg-transparent">
                <TableHead>Model</TableHead>
                <TableHead className="text-right">Input ($/1M)</TableHead>
                <TableHead className="text-right">Output ($/1M)</TableHead>
                <TableHead className="text-right">Est. Monthly Cost</TableHead>
                <TableHead className="text-right">Diff. vs Selected</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {modelComparisons.map((model) => {
                const isSelected = model.id === inputs.modelId;
                const isCheapest = model.id === cheapestModelId;
                
                return (
                  <TableRow 
                    key={model.id} 
                    className={`border-border/50 ${isSelected ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-muted/50'}`}
                  >
                    <TableCell className="font-medium flex items-center gap-2">
                      {model.name}
                      {isSelected && <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4">Selected</Badge>}
                      {isCheapest && !isSelected && <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 text-green-400 border-green-400/30">Cheapest</Badge>}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">${model.inputPrice.toFixed(3)}</TableCell>
                    <TableCell className="text-right font-mono text-sm">${model.outputPrice.toFixed(2)}</TableCell>
                    <TableCell className="text-right font-mono font-semibold">{formatCurrency(model.cost)}</TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      {model.diff === 0 ? (
                        <span className="text-muted-foreground">-</span>
                      ) : model.diff > 0 ? (
                        <span className="text-destructive">+{formatCurrency(model.diff)}</span>
                      ) : (
                        <span className="text-green-400">{formatCurrency(model.diff)}</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
