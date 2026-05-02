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

type NumericField = Exclude<keyof CalculatorInputs, 'modelId'>;

const FIELD_MIN: Record<NumericField, number> = {
  users: 1,
  runsPerUserPerDay: 1,
  stepsPerRun: 1,
  inputTokensPerStep: 0,
  outputTokensPerStep: 0,
  toolCostPerRun: 0,
  memoryCostPerMonth: 0,
  workflowCostPerRun: 0,
};

export function Calculator({ inputs, onChange }: CalculatorProps) {
  const handleNumeric = (field: NumericField, raw: string) => {
    const parsed = parseFloat(raw);
    const min = FIELD_MIN[field];
    const value = isNaN(parsed) ? min : Math.max(min, parsed);
    onChange({ ...inputs, [field]: value });
  };

  const handleModel = (value: string) => {
    onChange({ ...inputs, modelId: value });
  };

  return (
    <Card className="w-full bg-card/50 backdrop-blur-sm border-border/50 shadow-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse flex-shrink-0" />
          Agent Configuration
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Usage Parameters */}
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
            Usage Parameters
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="users" className="text-xs font-medium">Users</Label>
              <Input
                id="users"
                type="number"
                min={FIELD_MIN.users}
                step="1"
                value={inputs.users}
                onChange={e => handleNumeric('users', e.target.value)}
                className="font-mono bg-background/50 h-9 text-sm"
                data-testid="input-users"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="runsPerUserPerDay" className="text-xs font-medium">Runs / user / day</Label>
              <Input
                id="runsPerUserPerDay"
                type="number"
                min={FIELD_MIN.runsPerUserPerDay}
                step="1"
                value={inputs.runsPerUserPerDay}
                onChange={e => handleNumeric('runsPerUserPerDay', e.target.value)}
                className="font-mono bg-background/50 h-9 text-sm"
                data-testid="input-runs-per-day"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stepsPerRun" className="text-xs font-medium">Steps per run</Label>
              <Input
                id="stepsPerRun"
                type="number"
                min={FIELD_MIN.stepsPerRun}
                step="1"
                value={inputs.stepsPerRun}
                onChange={e => handleNumeric('stepsPerRun', e.target.value)}
                className="font-mono bg-background/50 h-9 text-sm"
                data-testid="input-steps"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="model" className="text-xs font-medium">Model</Label>
              <Select value={inputs.modelId} onValueChange={handleModel}>
                <SelectTrigger
                  id="model"
                  className="bg-background/50 font-mono h-9 text-sm"
                  data-testid="select-model"
                >
                  <SelectValue placeholder="Select a model" />
                </SelectTrigger>
                <SelectContent>
                  {models.map(model => (
                    <SelectItem key={model.id} value={model.id} className="font-mono text-sm">
                      {model.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Token Counts */}
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
            Tokens per Step
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="inputTokensPerStep" className="text-xs font-medium">Avg. input tokens</Label>
              <Input
                id="inputTokensPerStep"
                type="number"
                min={FIELD_MIN.inputTokensPerStep}
                step="100"
                value={inputs.inputTokensPerStep}
                onChange={e => handleNumeric('inputTokensPerStep', e.target.value)}
                className="font-mono bg-background/50 h-9 text-sm"
                data-testid="input-tokens-in"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="outputTokensPerStep" className="text-xs font-medium">Avg. output tokens</Label>
              <Input
                id="outputTokensPerStep"
                type="number"
                min={FIELD_MIN.outputTokensPerStep}
                step="100"
                value={inputs.outputTokensPerStep}
                onChange={e => handleNumeric('outputTokensPerStep', e.target.value)}
                className="font-mono bg-background/50 h-9 text-sm"
                data-testid="input-tokens-out"
              />
            </div>
          </div>
        </div>

        {/* Infrastructure costs */}
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">
            Infrastructure Costs
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="toolCostPerRun" className="text-xs font-medium">Tool cost / run ($)</Label>
              <Input
                id="toolCostPerRun"
                type="number"
                min={FIELD_MIN.toolCostPerRun}
                step="0.001"
                value={inputs.toolCostPerRun}
                onChange={e => handleNumeric('toolCostPerRun', e.target.value)}
                className="font-mono bg-background/50 h-9 text-sm"
                data-testid="input-tool-cost"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="workflowCostPerRun" className="text-xs font-medium">Workflow cost / run ($)</Label>
              <Input
                id="workflowCostPerRun"
                type="number"
                min={FIELD_MIN.workflowCostPerRun}
                step="0.001"
                value={inputs.workflowCostPerRun}
                onChange={e => handleNumeric('workflowCostPerRun', e.target.value)}
                className="font-mono bg-background/50 h-9 text-sm"
                data-testid="input-workflow-cost"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="memoryCostPerMonth" className="text-xs font-medium">Memory cost / mo ($)</Label>
              <Input
                id="memoryCostPerMonth"
                type="number"
                min={FIELD_MIN.memoryCostPerMonth}
                step="1"
                value={inputs.memoryCostPerMonth}
                onChange={e => handleNumeric('memoryCostPerMonth', e.target.value)}
                className="font-mono bg-background/50 h-9 text-sm"
                data-testid="input-memory-cost"
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
