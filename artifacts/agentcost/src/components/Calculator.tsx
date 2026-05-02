import { CalculatorInputs } from '@/lib/calculations';
import { models } from '@/lib/models';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface CalculatorProps {
  inputs: CalculatorInputs;
  onChange: (inputs: CalculatorInputs) => void;
}

export function Calculator({ inputs, onChange }: CalculatorProps) {
  const handleChange = (field: keyof CalculatorInputs, value: string | number) => {
    let numValue = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(numValue)) numValue = 0;
    
    onChange({
      ...inputs,
      [field]: numValue
    });
  };

  const handleModelChange = (value: string) => {
    onChange({
      ...inputs,
      modelId: value
    });
  };

  return (
    <Card className="w-full bg-card/50 backdrop-blur-sm border-border/50 shadow-2xl">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-semibold flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          Agent Configuration
        </CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-2">Usage Parameters</h3>
          
          <div className="space-y-2">
            <Label htmlFor="users" className="text-sm font-medium">Number of users</Label>
            <Input 
              id="users" 
              type="number" 
              min="0"
              value={inputs.users.toString()} 
              onChange={(e) => handleChange('users', e.target.value)}
              className="font-mono bg-background/50"
              data-testid="input-users"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="runsPerUserPerDay" className="text-sm font-medium">Agent runs per user per day</Label>
            <Input 
              id="runsPerUserPerDay" 
              type="number" 
              min="0"
              value={inputs.runsPerUserPerDay.toString()} 
              onChange={(e) => handleChange('runsPerUserPerDay', e.target.value)}
              className="font-mono bg-background/50"
              data-testid="input-runs-per-day"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="stepsPerRun" className="text-sm font-medium">Steps per run (loops)</Label>
            <Input 
              id="stepsPerRun" 
              type="number" 
              min="1"
              value={inputs.stepsPerRun.toString()} 
              onChange={(e) => handleChange('stepsPerRun', e.target.value)}
              className="font-mono bg-background/50"
              data-testid="input-steps"
            />
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-2">Model & Tokens</h3>
          
          <div className="space-y-2">
            <Label htmlFor="model" className="text-sm font-medium">LLM Provider & Model</Label>
            <Select value={inputs.modelId} onValueChange={handleModelChange}>
              <SelectTrigger id="model" className="bg-background/50 font-mono" data-testid="select-model">
                <SelectValue placeholder="Select a model" />
              </SelectTrigger>
              <SelectContent>
                {models.map((model) => (
                  <SelectItem key={model.id} value={model.id} className="font-mono">
                    {model.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="inputTokensPerStep" className="text-sm font-medium">Avg. input tokens per step</Label>
            <Input 
              id="inputTokensPerStep" 
              type="number" 
              min="0"
              value={inputs.inputTokensPerStep.toString()} 
              onChange={(e) => handleChange('inputTokensPerStep', e.target.value)}
              className="font-mono bg-background/50"
              data-testid="input-tokens-in"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="outputTokensPerStep" className="text-sm font-medium">Avg. output tokens per step</Label>
            <Input 
              id="outputTokensPerStep" 
              type="number" 
              min="0"
              value={inputs.outputTokensPerStep.toString()} 
              onChange={(e) => handleChange('outputTokensPerStep', e.target.value)}
              className="font-mono bg-background/50"
              data-testid="input-tokens-out"
            />
          </div>
        </div>

        <div className="space-y-4 md:col-span-2 pt-4 border-t border-border/50">
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-2">Infrastructure Costs</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="toolCostPerRun" className="text-sm font-medium">Tool/API cost per run ($)</Label>
              <Input 
                id="toolCostPerRun" 
                type="number" 
                step="0.001"
                min="0"
                value={inputs.toolCostPerRun.toString()} 
                onChange={(e) => handleChange('toolCostPerRun', e.target.value)}
                className="font-mono bg-background/50"
                data-testid="input-tool-cost"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="workflowCostPerRun" className="text-sm font-medium">Workflow cost per run ($)</Label>
              <Input 
                id="workflowCostPerRun" 
                type="number" 
                step="0.001"
                min="0"
                value={inputs.workflowCostPerRun.toString()} 
                onChange={(e) => handleChange('workflowCostPerRun', e.target.value)}
                className="font-mono bg-background/50"
                data-testid="input-workflow-cost"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="memoryCostPerMonth" className="text-sm font-medium">Vector memory cost/mo ($)</Label>
              <Input 
                id="memoryCostPerMonth" 
                type="number" 
                step="1"
                min="0"
                value={inputs.memoryCostPerMonth.toString()} 
                onChange={(e) => handleChange('memoryCostPerMonth', e.target.value)}
                className="font-mono bg-background/50"
                data-testid="input-memory-cost"
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
