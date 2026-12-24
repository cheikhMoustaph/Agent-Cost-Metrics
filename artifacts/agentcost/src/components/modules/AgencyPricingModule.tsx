import { Scale } from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';
import {
  calculateAgencyPricing,
  formatMoney,
  formatPercent,
} from '@/lib/finops';
import { KpiCard, NumberField, PanelCard } from '@/components/shared/FinOpsPrimitives';

export function AgencyPricingModule() {
  const { t, agencyInputs, setAgencyInputs, currency, customFxRate } = useWorkspace();
  const res = calculateAgencyPricing(agencyInputs);
  const money = (usd: number) =>
    formatMoney(usd, currency, { locale: t.intlLocale, customRate: customFxRate });

  const set = <K extends keyof typeof agencyInputs>(key: K, value: (typeof agencyInputs)[K]) =>
    setAgencyInputs(prev => ({ ...prev, [key]: value }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          accent
          label="Suggested Setup Fee"
          value={money(res.setup.price)}
          sublabel={`Cost ${money(res.setup.cost)} · Profit ${money(res.setup.profit)}`}
          testId="agency-kpi-setup"
        />
        <KpiCard
          label="Suggested Retainer / Mo"
          value={money(res.monthlyRetainer.price)}
          sublabel={`Cost ${money(res.monthlyRetainer.cost)} · Profit ${money(res.monthlyRetainer.profit)}`}
          testId="agency-kpi-monthly"
        />
        <KpiCard
          label={`${res.contractMonths}-Month Contract`}
          value={money(res.totalContractRevenue)}
          sublabel={`Net profit ${money(res.totalContractProfit)}`}
          tone="green"
        />
        <KpiCard
          label="Actual Margin / Markup"
          value={`${formatPercent(res.setup.actualMarginPercent)} / ${formatPercent(res.setup.actualMarkupPercent)}`}
          sublabel="Margin ≠ Markup"
        />
      </div>

      {/* Explicit Margin vs Markup educational comparison */}
      <div className="rounded-xl border border-[#155DFB]/30 bg-[#155DFB]/5 p-4 flex items-start gap-3">
        <Scale className="w-5 h-5 text-[#155DFB] shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed space-y-1">
          <p className="font-semibold text-foreground">
            Margin vs. Markup Comparison (same{' '}
            {agencyInputs.strategy === 'margin'
              ? agencyInputs.targetMarginPercent
              : agencyInputs.targetMarkupPercent}
            % target)
          </p>
          <p className="text-muted-foreground">
            Using <strong>{agencyInputs.strategy === 'margin' ? 'Gross Margin' : 'Markup'}</strong>{' '}
            sets your setup quote at <strong className="font-mono text-foreground">{money(res.setup.price)}</strong>{' '}
            and retainer at <strong className="font-mono text-foreground">{money(res.monthlyRetainer.price)}/mo</strong>.
            If you had applied the opposite formula (
            {res.comparisonWithOppositeStrategy.oppositeLabel}), the setup quote would be{' '}
            <strong className="font-mono text-foreground">
              {money(res.comparisonWithOppositeStrategy.setupPriceIfOpposite)}
            </strong>{' '}
            (a difference of{' '}
            <strong className="font-mono">
              {money(Math.abs(res.comparisonWithOppositeStrategy.differenceSetup))}
            </strong>
            ).
          </p>
          <p className="font-mono text-[11px] text-foreground pt-1">
            Gross Margin: Price = Cost ÷ (1 − m) &nbsp;|&nbsp; Markup: Price = Cost × (1 + k)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <PanelCard title="Project Cost & Pricing Strategy">
            {/* Strategy switcher */}
            <div className="flex items-center gap-1 rounded-lg border border-border bg-muted p-0.5 w-fit mb-5">
              <button
                type="button"
                onClick={() => set('strategy', 'margin')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  agencyInputs.strategy === 'margin'
                    ? 'bg-[#121929] dark:bg-[#155DFB] text-white'
                    : 'text-muted-foreground'
                }`}
              >
                Target {t.common.margin}
              </button>
              <button
                type="button"
                onClick={() => set('strategy', 'markup')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  agencyInputs.strategy === 'markup'
                    ? 'bg-[#121929] dark:bg-[#155DFB] text-white'
                    : 'text-muted-foreground'
                }`}
              >
                Target {t.common.markup}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              <NumberField
                id="agp-hrs"
                label="Implementation hours"
                value={agencyInputs.implementationHours}
                onChange={v => set('implementationHours', v)}
                step={5}
              />
              <NumberField
                id="agp-rate"
                label="Hourly labor rate ($)"
                value={agencyInputs.hourlyLaborRateUsd}
                onChange={v => set('hourlyLaborRateUsd', v)}
                prefix="$"
                step={5}
              />
              <NumberField
                id="agp-3p"
                label="Setup 3rd-party ($)"
                value={agencyInputs.setupThirdPartyCostsUsd}
                onChange={v => set('setupThirdPartyCostsUsd', v)}
                prefix="$"
                step={50}
              />
              <NumberField
                id="agp-buf"
                label="QA / PM buffer (%)"
                value={agencyInputs.qaBufferPercent}
                onChange={v => set('qaBufferPercent', v)}
                suffix="%"
                max={100}
              />
              <NumberField
                id="agp-ai"
                label="Monthly AI cost ($)"
                value={agencyInputs.monthlyAiOperatingCostUsd}
                onChange={v => set('monthlyAiOperatingCostUsd', v)}
                prefix="$"
                step={20}
              />
              <NumberField
                id="agp-inf"
                label="Monthly infra ($)"
                value={agencyInputs.monthlyInfraCostUsd}
                onChange={v => set('monthlyInfraCostUsd', v)}
                prefix="$"
                step={15}
              />
              <NumberField
                id="agp-mhrs"
                label="Maint. hours / mo"
                value={agencyInputs.monthlyMaintenanceHours}
                onChange={v => set('monthlyMaintenanceHours', v)}
                step={1}
              />
              <NumberField
                id="agp-sup"
                label="Support tools / mo ($)"
                value={agencyInputs.monthlySupportToolsCostUsd}
                onChange={v => set('monthlySupportToolsCostUsd', v)}
                prefix="$"
                step={10}
              />
              {agencyInputs.strategy === 'margin' ? (
                <NumberField
                  id="agp-margin"
                  label="Target Margin (%)"
                  value={agencyInputs.targetMarginPercent}
                  onChange={v => set('targetMarginPercent', v)}
                  suffix="%"
                  max={99}
                  step={5}
                />
              ) : (
                <NumberField
                  id="agp-markup"
                  label="Target Markup (%)"
                  value={agencyInputs.targetMarkupPercent}
                  onChange={v => set('targetMarkupPercent', v)}
                  suffix="%"
                  max={500}
                  step={5}
                />
              )}
              <NumberField
                id="agp-contract"
                label="Contract months"
                value={agencyInputs.contractMonths}
                onChange={v => set('contractMonths', v)}
                min={1}
                max={60}
              />
            </div>
            {res.isMarginClamped && (
              <p className="mt-3 text-xs text-amber-600 dark:text-amber-400">
                Gross margin ≥ 100% is mathematically undefined; clamped safely to 99%.
              </p>
            )}
          </PanelCard>
        </div>

        <div className="lg:col-span-5">
          <PanelCard title="Client Proposal Summary">
            <div className="divide-y divide-border/60 text-xs">
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Implementation Labor</span>
                <span className="font-mono">{money(res.implementationLaborCost)}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">QA / PM Buffer</span>
                <span className="font-mono">{money(res.implementationBufferCost)}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Total Setup Cost Basis</span>
                <span className="font-mono font-semibold">{money(res.implementationTotalCost)}</span>
              </div>
              <div className="flex justify-between py-2 bg-[#155DFB]/5 px-2 -mx-2 rounded">
                <span className="font-semibold text-foreground">Recommended Setup Fee</span>
                <span className="font-mono font-bold text-[#155DFB]">{money(res.setup.price)}</span>
              </div>
              <div className="flex justify-between py-2 mt-2">
                <span className="text-muted-foreground">Monthly Maintenance Labor</span>
                <span className="font-mono">{money(res.monthlyMaintenanceLaborCost)}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Total Monthly Operating Cost</span>
                <span className="font-mono font-semibold">{money(res.monthlyTotalCost)}</span>
              </div>
              <div className="flex justify-between py-2 bg-emerald-500/10 px-2 -mx-2 rounded">
                <span className="font-semibold text-foreground">Recommended Monthly Retainer</span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                  {money(res.monthlyRetainer.price)}
                </span>
              </div>
              <div className="flex justify-between py-2 pt-3">
                <span className="text-muted-foreground">Annual Recurring Retainer Rev</span>
                <span className="font-mono">{money(res.effectiveAnnualRetainerRevenue)}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="font-semibold text-foreground">Total Contract Profit</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {money(res.totalContractProfit)}
                </span>
              </div>
            </div>
          </PanelCard>
        </div>
      </div>
    </div>
  );
}
