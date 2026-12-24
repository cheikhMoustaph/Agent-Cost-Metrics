import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';
import {
  calculateSaasEconomics,
  formatMoney,
  formatPercent,
} from '@/lib/finops';
import { KpiCard, NumberField, PanelCard } from '@/components/shared/FinOpsPrimitives';

export function SaasEconomicsModule() {
  const { t, saasInputs, setSaasInputs, currency, customFxRate } = useWorkspace();
  const res = calculateSaasEconomics(saasInputs);
  const money = (usd: number) =>
    formatMoney(usd, currency, { locale: t.intlLocale, customRate: customFxRate });

  const set = <K extends keyof typeof saasInputs>(key: K, value: number) =>
    setSaasInputs(prev => ({ ...prev, [key]: value }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          accent
          label="MRR / ARR"
          value={money(res.totalMrr)}
          sublabel={`ARR ${money(res.arr)} · ARPU ${money(res.arpu)}`}
          testId="saas-kpi-mrr"
        />
        <KpiCard
          label="Gross Margin"
          value={formatPercent(res.grossMarginPercent)}
          sublabel={`Gross Profit ${money(res.grossProfitMonthly)}/mo`}
          tone={
            res.grossMarginPercent === null
              ? 'default'
              : res.grossMarginPercent >= 65
              ? 'green'
              : res.grossMarginPercent >= 40
              ? 'amber'
              : 'red'
          }
          testId="saas-kpi-gm"
        />
        <KpiCard
          label={t.common.breakEven}
          value={
            res.breakEvenCustomers !== null
              ? res.breakEvenCustomers.toLocaleString('en-US')
              : t.common.unprofitable
          }
          sublabel={`Contribution margin ${money(res.contributionMarginPerCustomer)}/cust`}
          tone={res.breakEvenCustomers !== null ? 'default' : 'red'}
          testId="saas-kpi-breakeven"
        />
        <KpiCard
          label="Operating Profit / Mo"
          value={money(res.operatingProfitMonthly)}
          sublabel={`Yearly ${money(res.operatingProfitYearly)}`}
          tone={res.isProfitable ? 'green' : 'red'}
          testId="saas-kpi-op"
        />
      </div>

      {/* Health banner */}
      <div
        className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs ${
          res.isProfitable
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
            : 'border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300'
        }`}
      >
        {res.isProfitable ? (
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        )}
        <span>
          {res.breakEvenCustomers === null
            ? 'Unit economics alert: variable cost per customer equals or exceeds ARPU. Raise pricing or reduce per-customer AI token spend.'
            : res.isProfitable
            ? `Profitable scenario. Current customer base exceeds break-even (${res.breakEvenCustomers} customers).`
            : `Pre-profit scenario: ${Math.max(0, res.breakEvenCustomers - res.customers)} more paying customers needed to reach operating break-even.`}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6">
          <PanelCard
            title="Revenue & Cost Drivers"
            description="Zero customers and unprofitable contribution margins are handled cleanly without NaN or Infinity."
          >
            <div className="grid grid-cols-2 gap-3.5">
              <NumberField
                id="saas-cust"
                label="Paying customers"
                value={saasInputs.customers}
                onChange={v => set('customers', v)}
                testId="input-saas-customers"
              />
              <NumberField
                id="saas-users"
                label="Active users"
                value={saasInputs.activeUsers}
                onChange={v => set('activeUsers', v)}
              />
              <NumberField
                id="saas-sub"
                label="Subscription / cust ($)"
                value={saasInputs.subscriptionPricePerCustomer}
                onChange={v => set('subscriptionPricePerCustomer', v)}
                prefix="$"
                step={5}
              />
              <NumberField
                id="saas-usage"
                label="Usage add-on / cust ($)"
                value={saasInputs.usageRevenuePerCustomer}
                onChange={v => set('usageRevenuePerCustomer', v)}
                prefix="$"
                step={1}
              />
              <NumberField
                id="saas-ai"
                label="AI COGS / cust ($)"
                value={saasInputs.aiCostPerCustomer}
                onChange={v => set('aiCostPerCustomer', v)}
                prefix="$"
                step={0.5}
              />
              <NumberField
                id="saas-vinfra"
                label="Var. infra / cust ($)"
                value={saasInputs.variableInfraPerCustomer}
                onChange={v => set('variableInfraPerCustomer', v)}
                prefix="$"
                step={0.5}
              />
              <NumberField
                id="saas-sup"
                label="Support / cust ($)"
                value={saasInputs.supportCostPerCustomer}
                onChange={v => set('supportCostPerCustomer', v)}
                prefix="$"
                step={0.5}
              />
              <NumberField
                id="saas-fee"
                label="Payment fee (%)"
                value={saasInputs.paymentFeePercent}
                onChange={v => set('paymentFeePercent', v)}
                suffix="%"
                max={50}
                step={0.1}
              />
              <NumberField
                id="saas-finfra"
                label="Fixed infra / mo ($)"
                value={saasInputs.fixedInfraMonthly}
                onChange={v => set('fixedInfraMonthly', v)}
                prefix="$"
                step={25}
              />
              <NumberField
                id="saas-opex"
                label="Fixed OpEx / mo ($)"
                value={saasInputs.fixedOpexMonthly}
                onChange={v => set('fixedOpexMonthly', v)}
                prefix="$"
                step={100}
              />
            </div>
          </PanelCard>
        </div>

        <div className="lg:col-span-6">
          <PanelCard title="Unit Economics Statement (Monthly)">
            <div className="divide-y divide-border/60 text-xs">
              {[
                { label: 'Subscription MRR', val: money(res.subscriptionMrr) },
                { label: 'Usage-Based MRR', val: money(res.usageMrr) },
                { label: 'Total MRR', val: money(res.totalMrr), bold: true },
                { label: 'AI Variable COGS', val: `-${money(res.aiCogsMonthly)}` },
                { label: 'Variable Infra + Support', val: `-${money(res.variableInfraCogsMonthly + res.supportCogsMonthly)}` },
                { label: 'Payment Processing Fees', val: `-${money(res.paymentFeesMonthly)}` },
                { label: 'Fixed Platform Infra', val: `-${money(res.fixedCogsMonthly)}` },
                { label: 'Total COGS', val: money(res.totalCogsMonthly), bold: true },
                { label: 'Gross Profit', val: money(res.grossProfitMonthly), bold: true },
                { label: 'Fixed Operating Expenses', val: `-${money(saasInputs.fixedOpexMonthly)}` },
                { label: 'Operating Profit', val: money(res.operatingProfitMonthly), bold: true },
                { label: 'Total Cost / Paying Customer', val: money(res.costPerCustomer) },
                { label: 'Total Cost / Active User', val: money(res.costPerActiveUser) },
                { label: 'Contribution Margin %', val: formatPercent(res.contributionMarginPercent) },
              ].map(row => (
                <div key={row.label} className="flex items-center justify-between py-2">
                  <span className={row.bold ? 'font-semibold text-foreground' : 'text-muted-foreground'}>
                    {row.label}
                  </span>
                  <span className={`font-mono tabular-nums ${row.bold ? 'font-semibold text-foreground' : ''}`}>
                    {row.val}
                  </span>
                </div>
              ))}
            </div>
          </PanelCard>
        </div>
      </div>
    </div>
  );
}
