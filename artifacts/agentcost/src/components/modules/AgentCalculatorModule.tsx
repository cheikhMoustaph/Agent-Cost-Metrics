import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useWorkspace } from '@/lib/workspace-context';
import {
  calculateAgentCosts,
  formatCompactNumber,
  formatMoney,
  formatPercent,
} from '@/lib/finops';
import { KpiCard, NumberField, PanelCard } from '@/components/shared/FinOpsPrimitives';

export function AgentCalculatorModule() {
  const { t, agentInputs, setAgentInputs, allModels, currency, customFxRate } = useWorkspace();
  const res = calculateAgentCosts(agentInputs, allModels);
  const money = (usd: number) =>
    formatMoney(usd, currency, { locale: t.intlLocale, customRate: customFxRate });

  const pieData = [
    { name: 'LLM Tokens', value: res.monthlyLlmCost, color: '#155DFB' },
    { name: 'Tool Calls', value: res.monthlyToolCost, color: '#6160FF' },
    { name: 'Memory / RAG', value: res.monthlyMemoryCost, color: '#10B981' },
    { name: 'Orchestration', value: res.monthlyOrchestrationCost, color: '#8B5CF6' },
    { name: 'Human Review', value: res.monthlyHumanReviewCost, color: '#F59E0B' },
  ].filter(d => d.value > 0);

  const set = <K extends keyof typeof agentInputs>(key: K, value: (typeof agentInputs)[K]) =>
    setAgentInputs(prev => ({ ...prev, [key]: value }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          accent
          label={t.common.monthly}
          value={money(res.monthlyTotalCost)}
          sublabel={`${formatCompactNumber(res.totalTasksPerMonth, t.intlLocale)} tasks/mo · ${agentInputs.agentCount} agents`}
          testId="agent-kpi-monthly"
        />
        <KpiCard
          label={t.common.perTask}
          value={money(res.costPerTask)}
          sublabel={`${res.effectiveModelCallsPerTask.toFixed(1)} effective calls/task`}
          testId="agent-kpi-per-task"
        />
        <KpiCard
          label="Cost / Agent / Mo"
          value={money(res.costPerAgentPerMonth)}
          sublabel={`LLM share ${formatPercent(res.llmSharePercent)}`}
        />
        <KpiCard
          label={t.common.yearly}
          value={money(res.yearlyTotalCost)}
          sublabel={`Human review ${formatPercent(res.humanReviewSharePercent)}`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-5">
          <PanelCard
            title="Agent Topology & Context Growth"
            description="Uses exact arithmetic series sum for multi-step context accumulation plus retry multiplier."
          >
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="ag-model" className="text-xs font-medium text-foreground">
                  Agent Backbone Model
                </label>
                <select
                  id="ag-model"
                  value={agentInputs.modelId}
                  onChange={e => set('modelId', e.target.value)}
                  className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs font-mono"
                >
                  {allModels
                    .filter(m => m.verificationStatus !== 'enterprise')
                    .map(m => (
                      <option key={m.id} value={m.id}>
                        {m.providerLabel} — {m.name} (${m.inputPrice}/${m.outputPrice})
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <NumberField
                  id="ag-count"
                  label="Number of agents"
                  value={agentInputs.agentCount}
                  onChange={v => set('agentCount', v)}
                  min={1}
                />
                <NumberField
                  id="ag-tasks"
                  label="Tasks / agent / mo"
                  value={agentInputs.tasksPerAgentPerMonth}
                  onChange={v => set('tasksPerAgentPerMonth', v)}
                  step={100}
                />
                <NumberField
                  id="ag-calls"
                  label="Model calls / task"
                  value={agentInputs.modelCallsPerTask}
                  onChange={v => set('modelCallsPerTask', v)}
                  min={1}
                />
                <NumberField
                  id="ag-base-in"
                  label="Base input tok/call"
                  value={agentInputs.baseInputTokensPerCall}
                  onChange={v => set('baseInputTokensPerCall', v)}
                  step={100}
                />
                <NumberField
                  id="ag-growth"
                  label="Context growth/step"
                  value={agentInputs.contextGrowthTokensPerCall}
                  onChange={v => set('contextGrowthTokensPerCall', v)}
                  step={50}
                />
                <NumberField
                  id="ag-out"
                  label="Output tok / call"
                  value={agentInputs.outputTokensPerCall}
                  onChange={v => set('outputTokensPerCall', v)}
                  step={50}
                />
                <NumberField
                  id="ag-cache"
                  label="Cache hit rate"
                  value={agentInputs.cacheHitRatePercent}
                  onChange={v => set('cacheHitRatePercent', v)}
                  max={95}
                  suffix="%"
                />
                <NumberField
                  id="ag-retry"
                  label="Retry rate"
                  value={agentInputs.retryRatePercent}
                  onChange={v => set('retryRatePercent', v)}
                  max={200}
                  suffix="%"
                />
                <NumberField
                  id="ag-tools"
                  label="Tool calls / task"
                  value={agentInputs.toolCallsPerTask}
                  onChange={v => set('toolCallsPerTask', v)}
                />
              </div>
            </div>
          </PanelCard>

          <PanelCard title="Tools, Memory, Orchestration & Human Review">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <NumberField
                id="ag-tool-cost"
                label="Cost / tool call"
                value={agentInputs.costPerToolCall}
                onChange={v => set('costPerToolCall', v)}
                prefix="$"
                step={0.0005}
              />
              <NumberField
                id="ag-mem-calls"
                label="Memory calls / task"
                value={agentInputs.memoryRetrievalsPerTask}
                onChange={v => set('memoryRetrievalsPerTask', v)}
              />
              <NumberField
                id="ag-mem-cost"
                label="Cost / retrieval"
                value={agentInputs.costPerMemoryRetrieval}
                onChange={v => set('costPerMemoryRetrieval', v)}
                prefix="$"
                step={0.0001}
              />
              <NumberField
                id="ag-mem-fix"
                label="Memory fixed / mo"
                value={agentInputs.fixedMemoryMonthlyCost}
                onChange={v => set('fixedMemoryMonthlyCost', v)}
                prefix="$"
                step={5}
              />
              <NumberField
                id="ag-orch-pct"
                label="Orch. overhead"
                value={agentInputs.orchestrationOverheadPercent}
                onChange={v => set('orchestrationOverheadPercent', v)}
                suffix="%"
              />
              <NumberField
                id="ag-orch-fix"
                label="Orch. fixed / mo"
                value={agentInputs.fixedOrchestrationMonthlyCost}
                onChange={v => set('fixedOrchestrationMonthlyCost', v)}
                prefix="$"
                step={10}
              />
              <NumberField
                id="ag-hr-pct"
                label="Human review rate"
                value={agentInputs.humanReviewRatePercent}
                onChange={v => set('humanReviewRatePercent', v)}
                max={100}
                suffix="%"
              />
              <NumberField
                id="ag-hr-min"
                label="Review min / task"
                value={agentInputs.humanReviewMinutesPerTask}
                onChange={v => set('humanReviewMinutesPerTask', v)}
                step={0.5}
              />
              <NumberField
                id="ag-hr-rate"
                label="Reviewer $/hr"
                value={agentInputs.humanHourlyRateUsd}
                onChange={v => set('humanHourlyRateUsd', v)}
                prefix="$"
                step={5}
              />
            </div>
          </PanelCard>
        </div>

        <div className="lg:col-span-6 space-y-5">
          <PanelCard
            title="Agent Operating Cost Composition"
            description={`Avg input per call (with growth & retries): ${Math.round(res.avgInputTokensPerCall).toLocaleString('en-US')} tokens`}
          >
            <div className="h-64 w-full" dir="ltr">
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={92}
                      paddingAngle={2}
                    >
                      {pieData.map(entry => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: number) => [money(val), 'Monthly']}
                      contentStyle={{
                        backgroundColor: 'var(--cm-card)',
                        borderColor: 'var(--cm-border)',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                  No active cost components.
                </div>
              )}
            </div>

            <div className="mt-4 divide-y divide-border/60 text-xs">
              {[
                { label: 'LLM Input (uncached)', val: res.monthlyLlmInputCost, color: '#155DFB' },
                { label: 'LLM Cached Reads', val: res.monthlyLlmCachedCost, color: '#10B981' },
                { label: 'LLM Output', val: res.monthlyLlmOutputCost, color: '#6160FF' },
                { label: 'Tool & API Calls', val: res.monthlyToolCost, color: '#6366F1' },
                { label: 'Memory & Vector RAG', val: res.monthlyMemoryCost, color: '#10B981' },
                { label: 'Orchestration Overhead', val: res.monthlyOrchestrationCost, color: '#8B5CF6' },
                { label: 'Human Review Labor', val: res.monthlyHumanReviewCost, color: '#F59E0B' },
              ].map(row => (
                <div key={row.label} className="flex items-center justify-between py-2">
                  <span className="flex items-center gap-2 text-foreground">
                    <span
                      className="h-2.5 w-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: row.color }}
                    />
                    {row.label}
                  </span>
                  <span className="font-mono font-semibold tabular-nums">{money(row.val)}</span>
                </div>
              ))}
            </div>
          </PanelCard>
        </div>
      </div>
    </div>
  );
}
