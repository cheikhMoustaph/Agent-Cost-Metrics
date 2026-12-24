import { useWorkspace } from '@/lib/workspace-context';
import { calculateInfraCosts, formatMoney, formatPercent } from '@/lib/finops';
import { KpiCard, NumberField, PanelCard } from '@/components/shared/FinOpsPrimitives';

export function InfraCalculatorModule() {
  const { t, infraInputs, setInfraInputs, currency, customFxRate } = useWorkspace();
  const res = calculateInfraCosts(infraInputs);
  const money = (usd: number) =>
    formatMoney(usd, currency, { locale: t.intlLocale, customRate: customFxRate });

  const updateItem = (
    id: string,
    patch: Partial<(typeof infraInputs.items)[number]>
  ) => {
    setInfraInputs(prev => ({
      ...prev,
      items: prev.items.map(item => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          accent
          label={t.common.monthly}
          value={money(res.monthlyTotal)}
          sublabel={`Incl. ${infraInputs.contingencyPercent}% contingency`}
          testId="infra-kpi-monthly"
        />
        <KpiCard
          label={t.common.fixed}
          value={money(res.fixedMonthlyTotal)}
          sublabel="Base plans & seats"
        />
        <KpiCard
          label={t.common.variable}
          value={money(res.variableMonthlyTotal)}
          sublabel="Usage-scaled items"
        />
        <KpiCard
          label={t.common.yearly}
          value={money(res.yearlyTotal)}
          sublabel={`Buffer: ${money(res.contingencyMonthly)}/mo`}
        />
      </div>

      <PanelCard
        title="Cloud, Database, Vector & Monitoring Stack"
        description="Configure fixed monthly tiers and usage-based consumption across every infrastructure layer."
        actions={
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">Contingency Buffer:</span>
            <input
              type="number"
              min={0}
              max={100}
              value={infraInputs.contingencyPercent}
              onChange={e =>
                setInfraInputs(prev => ({
                  ...prev,
                  contingencyPercent: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                }))
              }
              className="w-16 h-8 rounded-md border border-border bg-background px-2 font-mono text-xs text-end"
            />
            <span className="font-mono text-muted-foreground">%</span>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2.5 px-2 text-start font-semibold">Component</th>
                <th className="py-2.5 px-2 text-end font-semibold">Fixed / mo ($)</th>
                <th className="py-2.5 px-2 text-end font-semibold">Unit Price ($)</th>
                <th className="py-2.5 px-2 text-end font-semibold">Units / mo</th>
                <th className="py-2.5 px-2 text-end font-semibold">Monthly Total</th>
                <th className="py-2.5 px-2 text-end font-semibold">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {res.items.map(item => (
                <tr key={item.id} className={item.enabled ? '' : 'opacity-50'}>
                  <td className="py-3 px-2">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.enabled}
                        onChange={e => updateItem(item.id, { enabled: e.target.checked })}
                        className="mt-0.5 rounded accent-[#155DFB]"
                      />
                      <div>
                        <p className="font-semibold text-foreground">{item.label}</p>
                        <p className="text-[10px] text-muted-foreground">{item.providerHint}</p>
                      </div>
                    </label>
                  </td>
                  <td className="py-3 px-2">
                    <NumberField
                      id={`${item.id}-fix`}
                      label=""
                      value={item.fixedMonthlyUsd}
                      onChange={v => updateItem(item.id, { fixedMonthlyUsd: v })}
                      prefix="$"
                      step={5}
                    />
                  </td>
                  <td className="py-3 px-2">
                    <NumberField
                      id={`${item.id}-unit`}
                      label=""
                      value={item.unitPriceUsd}
                      onChange={v => updateItem(item.id, { unitPriceUsd: v })}
                      prefix="$"
                      step={0.01}
                    />
                  </td>
                  <td className="py-3 px-2">
                    <NumberField
                      id={`${item.id}-qty`}
                      label=""
                      value={item.monthlyUnits}
                      onChange={v => updateItem(item.id, { monthlyUnits: v })}
                      step={1}
                      hint={item.unitLabel}
                    />
                  </td>
                  <td className="py-3 px-2 text-end font-mono font-semibold tabular-nums">
                    {money(item.monthlyTotal)}
                  </td>
                  <td className="py-3 px-2 text-end font-mono text-muted-foreground tabular-nums">
                    {formatPercent(item.sharePercent)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PanelCard>
    </div>
  );
}
