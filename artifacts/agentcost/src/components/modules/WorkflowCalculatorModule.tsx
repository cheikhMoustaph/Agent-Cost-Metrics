import { Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';
import {
  WORKFLOW_STEP_META,
  WorkflowStep,
  WorkflowStepType,
  calculateWorkflowCosts,
  formatCompactNumber,
  formatMoney,
  formatPercent,
} from '@/lib/finops';
import { KpiCard, NumberField, PanelCard } from '@/components/shared/FinOpsPrimitives';

export function WorkflowCalculatorModule() {
  const { t, workflowInputs, setWorkflowInputs, allModels, currency, customFxRate } = useWorkspace();
  const res = calculateWorkflowCosts(workflowInputs, allModels);
  const money = (usd: number) =>
    formatMoney(usd, currency, { locale: t.intlLocale, customRate: customFxRate });

  const updateStep = (id: string, patch: Partial<WorkflowStep>) => {
    setWorkflowInputs(prev => ({
      ...prev,
      steps: prev.steps.map(s => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const addStep = (type: WorkflowStepType = 'n8n') => {
    const meta = WORKFLOW_STEP_META[type];
    const newStep: WorkflowStep = {
      id: `wf-${Date.now()}`,
      name: meta.label,
      type,
      enabled: true,
      executionsPerRun: 1,
      unitCostUsd: meta.defaultUnitCost,
      retryRatePercent: 2,
      ...(type === 'ai_step'
        ? { modelId: allModels[2]?.id ?? 'gpt-6-luna', inputTokens: 1500, outputTokens: 350 }
        : {}),
    };
    setWorkflowInputs(prev => ({ ...prev, steps: [...prev.steps, newStep] }));
  };

  const removeStep = (id: string) => {
    setWorkflowInputs(prev => ({ ...prev, steps: prev.steps.filter(s => s.id !== id) }));
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          accent
          label={t.common.monthly}
          value={money(res.monthlyTotalCost)}
          sublabel={`${formatCompactNumber(res.monthlyRuns, t.intlLocale)} workflow runs/mo`}
          testId="workflow-kpi-monthly"
        />
        <KpiCard
          label="Cost / Workflow Run"
          value={money(res.costPerRun)}
          sublabel={`${workflowInputs.steps.filter(s => s.enabled).length} active steps`}
        />
        <KpiCard
          label="Platform Base Fee"
          value={money(res.platformBaseMonthlyFee)}
          sublabel="Fixed monthly subscription"
        />
        <KpiCard
          label={t.common.yearly}
          value={money(res.yearlyTotalCost)}
          sublabel={`Steps subtotal: ${money(res.stepsTotalMonthlyCost)}/mo`}
        />
      </div>

      <PanelCard
        title="Workflow Volume & Base Subscription"
        actions={
          <button
            type="button"
            onClick={() => addStep('n8n')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#121929] dark:bg-[#155DFB] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.common.addStep}
          </button>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg mb-6">
          <NumberField
            id="wf-runs"
            label="Workflow runs / month"
            value={workflowInputs.monthlyRuns}
            onChange={v => setWorkflowInputs(prev => ({ ...prev, monthlyRuns: v }))}
            step={500}
          />
          <NumberField
            id="wf-base"
            label="Platform base fee / mo (USD)"
            value={workflowInputs.platformBaseMonthlyFee}
            onChange={v => setWorkflowInputs(prev => ({ ...prev, platformBaseMonthlyFee: v }))}
            prefix="$"
            step={5}
            hint="e.g., n8n Cloud, Make Core, Zapier Starter"
          />
        </div>

        {/* Quick add buttons */}
        <div className="flex flex-wrap gap-2 mb-5 no-print">
          {(Object.keys(WORKFLOW_STEP_META) as WorkflowStepType[]).map(type => (
            <button
              key={type}
              type="button"
              onClick={() => addStep(type)}
              className="rounded-md border border-border bg-muted/60 hover:bg-muted px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors"
            >
              + {WORKFLOW_STEP_META[type].label}
            </button>
          ))}
        </div>

        {/* Steps list */}
        <div className="space-y-3">
          {res.stepBreakdowns.map(({ step, monthlyTotalCost, sharePercent }) => (
            <div
              key={step.id}
              className={`rounded-xl border p-4 transition-colors ${
                step.enabled
                  ? 'border-border bg-background/60'
                  : 'border-border/50 bg-muted/30 opacity-60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
                  <input
                    type="checkbox"
                    checked={step.enabled}
                    onChange={e => updateStep(step.id, { enabled: e.target.checked })}
                    className="rounded accent-[#155DFB]"
                  />
                  <input
                    type="text"
                    value={step.name}
                    onChange={e => updateStep(step.id, { name: e.target.value })}
                    className="h-8 rounded-md border border-border bg-card px-2.5 text-xs font-semibold text-foreground flex-1"
                  />
                  <select
                    value={step.type}
                    onChange={e => {
                      const nextType = e.target.value as WorkflowStepType;
                      updateStep(step.id, {
                        type: nextType,
                        unitCostUsd: WORKFLOW_STEP_META[nextType].defaultUnitCost,
                        ...(nextType === 'ai_step' && !step.modelId
                          ? { modelId: 'gpt-6-luna', inputTokens: 1500, outputTokens: 350 }
                          : {}),
                      });
                    }}
                    className="h-8 rounded-md border border-border bg-card px-2 text-xs text-foreground"
                  >
                    {(Object.keys(WORKFLOW_STEP_META) as WorkflowStepType[]).map(tp => (
                      <option key={tp} value={tp}>
                        {WORKFLOW_STEP_META[tp].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-end">
                    <p className="font-mono text-sm font-semibold tabular-nums text-foreground">
                      {money(monthlyTotalCost)}
                    </p>
                    <p className="text-[10px] font-mono text-muted-foreground">
                      {formatPercent(sharePercent)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeStep(step.id)}
                    aria-label={t.common.delete}
                    className="text-muted-foreground hover:text-rose-500 p-1 no-print"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <NumberField
                  id={`${step.id}-exec`}
                  label="Calls / run"
                  value={step.executionsPerRun}
                  onChange={v => updateStep(step.id, { executionsPerRun: v })}
                  min={0}
                  step={1}
                />
                <NumberField
                  id={`${step.id}-unit`}
                  label="Unit cost ($)"
                  value={step.unitCostUsd}
                  onChange={v => updateStep(step.id, { unitCostUsd: v })}
                  prefix="$"
                  step={0.0005}
                />
                <NumberField
                  id={`${step.id}-retry`}
                  label="Retry rate"
                  value={step.retryRatePercent}
                  onChange={v => updateStep(step.id, { retryRatePercent: v })}
                  suffix="%"
                  max={200}
                />
                {step.type === 'ai_step' && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-foreground">Model</label>
                    <select
                      value={step.modelId ?? 'gpt-6-luna'}
                      onChange={e => updateStep(step.id, { modelId: e.target.value })}
                      className="w-full h-9 rounded-lg border border-border bg-card px-2 text-xs font-mono"
                    >
                      {allModels
                        .filter(m => m.verificationStatus !== 'enterprise')
                        .map(m => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>

              {step.type === 'ai_step' && (
                <div className="grid grid-cols-2 gap-3 mt-3 max-w-sm">
                  <NumberField
                    id={`${step.id}-in`}
                    label="Input tokens / call"
                    value={step.inputTokens ?? 0}
                    onChange={v => updateStep(step.id, { inputTokens: v })}
                    step={100}
                  />
                  <NumberField
                    id={`${step.id}-out`}
                    label="Output tokens / call"
                    value={step.outputTokens ?? 0}
                    onChange={v => updateStep(step.id, { outputTokens: v })}
                    step={50}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </PanelCard>
    </div>
  );
}
