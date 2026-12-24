import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkspace } from '@/lib/workspace-context';
import {
  calculateBudgetPlan,
  calculateInfraCosts,
  calculateModelCosts,
  formatMoney,
  formatPercent,
} from '@/lib/finops';
import { KpiCard, NumberField, PanelCard } from '@/components/shared/FinOpsPrimitives';

export function BudgetPlannerModule() {
  const {
    t,
    budgetInputs,
    setBudgetInputs,
    modelInputs,
    infraInputs,
    allModels,
    currency,
    customFxRate,
  } = useWorkspace();

  const res = calculateBudgetPlan(budgetInputs);
  const money = (usd: number) =>
    formatMoney(usd, currency, { locale: t.intlLocale, customRate: customFxRate });

  const set = <K extends keyof typeof budgetInputs>(key: K, value: number) =>
    setBudgetInputs(prev => ({ ...prev, [key]: value }));

  const syncFromCalculators = () => {
    const modelRes = calculateModelCosts(modelInputs, allModels);
    const infraRes = calculateInfraCosts(infraInputs);
    setBudgetInputs(prev => ({
      ...prev,
      baseMonthlyVariableCostUsd: Math.round((modelRes.monthlyVariableCost + infraRes.variableMonthlyTotal) * 100) / 100,
      baseMonthlyFixedCostUsd: Math.round((modelRes.monthlyFixedCost + infraRes.fixedMonthlyTotal) * 100) / 100,
    }));
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          accent
          label="Annual Expected"
          value={money(res.annualExpected)}
          sublabel={`Peak Month: ${money(res.peakMonthlyExpected)}`}
          testId="budget-kpi-annual"
        />
        <KpiCard
          label="Annual Best Case"
          value={money(res.annualBestCase)}
          sublabel={`Multiplier ×${budgetInputs.bestCaseMultiplier}`}
          tone="green"
        />
        <KpiCard
          label="Annual Worst Case"
          value={money(res.annualWorstCase)}
          sublabel={`Multiplier ×${budgetInputs.worstCaseMultiplier}`}
          tone="red"
        />
        <KpiCard
          label="Budget Breach (Expected)"
          value={
            res.firstBreachMonthExpected !== null
              ? `Month ${res.firstBreachMonthExpected}`
              : 'Within Budget'
          }
          sublabel={
            res.firstBreachMonthWorst !== null
              ? `Worst-case breach: M${res.firstBreachMonthWorst}`
              : `Threshold ${money(budgetInputs.monthlyBudgetThresholdUsd)}/mo`
          }
          tone={res.firstBreachMonthExpected !== null ? 'red' : 'green'}
        />
      </div>

      {res.firstBreachMonthExpected !== null ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-800 dark:text-rose-300">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Expected spend crosses your monthly threshold of{' '}
            <strong className="font-mono">{money(budgetInputs.monthlyBudgetThresholdUsd)}</strong> in{' '}
            <strong>Month {res.firstBreachMonthExpected}</strong> (M{budgetInputs.horizonMonths}{' '}
            utilization: {formatPercent(res.budgetUtilizationMonth12Percent)}).
          </span>
        </div>
      ) : (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Projected expected spend stays within your{' '}
            <strong className="font-mono">{money(budgetInputs.monthlyBudgetThresholdUsd)}/mo</strong>{' '}
            threshold across all {budgetInputs.horizonMonths} months.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4">
          <PanelCard
            title="Projection Controls"
            actions={
              <button
                type="button"
                onClick={syncFromCalculators}
                className="rounded-md border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:bg-muted"
              >
                Sync A+E
              </button>
            }
          >
            <div className="space-y-3.5">
              <NumberField
                id="bp-var"
                label="Base variable cost / mo ($)"
                value={budgetInputs.baseMonthlyVariableCostUsd}
                onChange={v => set('baseMonthlyVariableCostUsd', v)}
                prefix="$"
                step={25}
              />
              <NumberField
                id="bp-fix"
                label="Base fixed cost / mo ($)"
                value={budgetInputs.baseMonthlyFixedCostUsd}
                onChange={v => set('baseMonthlyFixedCostUsd', v)}
                prefix="$"
                step={25}
              />
              <NumberField
                id="bp-growth"
                label="Monthly usage growth (%)"
                value={budgetInputs.monthlyGrowthRatePercent}
                onChange={v => set('monthlyGrowthRatePercent', v)}
                suffix="%"
                min={-50}
                max={200}
                step={1}
              />
              <NumberField
                id="bp-threshold"
                label="Monthly budget threshold ($)"
                value={budgetInputs.monthlyBudgetThresholdUsd}
                onChange={v => set('monthlyBudgetThresholdUsd', v)}
                prefix="$"
                step={50}
              />
              <div className="grid grid-cols-2 gap-3">
                <NumberField
                  id="bp-best"
                  label="Best-case mult."
                  value={budgetInputs.bestCaseMultiplier}
                  onChange={v => set('bestCaseMultiplier', v)}
                  step={0.05}
                />
                <NumberField
                  id="bp-worst"
                  label="Worst-case mult."
                  value={budgetInputs.worstCaseMultiplier}
                  onChange={v => set('worstCaseMultiplier', v)}
                  step={0.05}
                />
              </div>
              <NumberField
                id="bp-horizon"
                label="Horizon (months)"
                value={budgetInputs.horizonMonths}
                onChange={v => set('horizonMonths', v)}
                min={1}
                max={36}
              />
            </div>
          </PanelCard>
        </div>

        <div className="lg:col-span-8 space-y-5">
          <PanelCard title="Best / Expected / Worst-Case Spend Trajectory">
            <div className="h-72 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={res.projections}
                  margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--cm-border)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--cm-muted-fg)' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--cm-muted-fg)' }}
                    tickFormatter={v => `$${v}`}
                  />
                  <Tooltip
                    formatter={(val: number, name: string) => [money(val), name]}
                    contentStyle={{
                      backgroundColor: 'var(--cm-card)',
                      borderColor: 'var(--cm-border)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  {budgetInputs.monthlyBudgetThresholdUsd > 0 && (
                    <ReferenceLine
                      y={budgetInputs.monthlyBudgetThresholdUsd}
                      stroke="#DC2626"
                      strokeDasharray="5 5"
                      label={{ value: 'Budget', position: 'insideTopRight', fill: '#DC2626', fontSize: 10 }}
                    />
                  )}
                  <Area
                    type="monotone"
                    dataKey="worstCase"
                    name="Worst Case"
                    stroke="#DC2626"
                    fill="#DC2626"
                    fillOpacity={0.08}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="expected"
                    name="Expected"
                    stroke="#155DFB"
                    fill="#155DFB"
                    fillOpacity={0.14}
                    strokeWidth={2.5}
                  />
                  <Area
                    type="monotone"
                    dataKey="bestCase"
                    name="Best Case"
                    stroke="#10B981"
                    fill="#10B981"
                    fillOpacity={0.08}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </PanelCard>

          <PanelCard title="Cost Sensitivity Analysis">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-2 text-start font-semibold">Scenario Shock</th>
                    <th className="py-2 text-end font-semibold">Month 1</th>
                    <th className="py-2 text-end font-semibold">Horizon Total</th>
                    <th className="py-2 text-end font-semibold">Δ vs Baseline</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 font-mono tabular-nums">
                  {res.sensitivity.map(s => (
                    <tr key={s.label}>
                      <td className="py-2 font-sans text-foreground">{s.label}</td>
                      <td className="py-2 text-end">{money(s.monthlyCostMonth1)}</td>
                      <td className="py-2 text-end font-semibold">{money(s.annualExpectedCost)}</td>
                      <td
                        className={`py-2 text-end ${
                          s.deltaVsBaselineAnnual > 0.01
                            ? 'text-rose-600 dark:text-rose-400'
                            : s.deltaVsBaselineAnnual < -0.01
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {s.deltaVsBaselineAnnual > 0 ? '+' : ''}
                        {money(s.deltaVsBaselineAnnual)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </PanelCard>
        </div>
      </div>
    </div>
  );
}
