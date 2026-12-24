import { useMemo, useState } from 'react';
import { Award, CheckCircle2, Info, Scale } from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';
import {
  BusinessActivity,
  OptimizerInputs,
  defaultOptimizerInputs,
  formatMoney,
  runModelOptimizer,
} from '@/lib/finops';
import { NumberField, PanelCard, StatusBadge } from '@/components/shared/FinOpsPrimitives';

export function OptimizerModule() {
  const { t, locale, allModels, currency, customFxRate, setModelInputs, setActiveModule } =
    useWorkspace();
  const [inputs, setInputs] = useState<OptimizerInputs>(defaultOptimizerInputs);

  const res = useMemo(() => runModelOptimizer(inputs, allModels), [inputs, allModels]);
  const money = (usd: number | null) =>
    usd === null
      ? '—'
      : formatMoney(usd, currency, { locale: t.intlLocale, customRate: customFxRate });

  const heading =
    locale === 'ar'
      ? 'مستشار اختيار النموذج'
      : locale === 'fr'
      ? 'Optimiseur de modèles IA'
      : 'Smart Model Optimizer';

  const set = <K extends keyof OptimizerInputs>(key: K, value: OptimizerInputs[K]) =>
    setInputs(prev => ({ ...prev, [key]: value }));

  const applyModel = (modelId: string) => {
    setModelInputs(prev => ({
      ...prev,
      modelId,
      inputTokensPerRequest: inputs.avgInputTokens,
      outputTokensPerRequest: inputs.avgOutputTokens,
      contextSizeTokens: inputs.requiredContextTokens,
      volumeMode: 'daily',
      requestsPerDay: inputs.conversationsPerDay,
      operatingDaysPerMonth: inputs.operatingDaysPerMonth,
      useBatchPricing: inputs.requireBatch,
      customOverride: undefined,
    }));
    setActiveModule('model');
  };

  return (
    <div className="space-y-6">
      <PanelCard
        title={heading}
        description="Deterministic local recommendation engine. Never ranks intelligence by price and never fabricates benchmark scores."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Business Activity</label>
            <select
              value={inputs.activity}
              onChange={e => set('activity', e.target.value as BusinessActivity)}
              className="w-full h-9 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground"
            >
              <option value="customer_support">Customer Support Agent</option>
              <option value="sales_whatsapp">Sales & WhatsApp Automation</option>
              <option value="coding_agent">Coding & Dev Agent</option>
              <option value="research_rag">Research & RAG Assistant</option>
              <option value="document_finance">Document & Finance Extraction</option>
              <option value="general_saas">General AI SaaS</option>
            </select>
          </div>
          <NumberField id="opt-budget" label="Monthly budget (USD)" value={inputs.monthlyBudgetUsd} onChange={v => set('monthlyBudgetUsd', v)} prefix="$" step={25} />
          <NumberField id="opt-conv" label="Conversations / day" value={inputs.conversationsPerDay} onChange={v => set('conversationsPerDay', v)} step={50} />
          <NumberField id="opt-days" label="Operating days / mo" value={inputs.operatingDaysPerMonth} onChange={v => set('operatingDaysPerMonth', v)} min={1} max={31} />
          <NumberField id="opt-in" label="Avg. input tokens" value={inputs.avgInputTokens} onChange={v => set('avgInputTokens', v)} step={100} />
          <NumberField id="opt-out" label="Avg. output tokens" value={inputs.avgOutputTokens} onChange={v => set('avgOutputTokens', v)} step={50} />
          <NumberField id="opt-ctx" label="Required context size" value={inputs.requiredContextTokens} onChange={v => set('requiredContextTokens', v)} step={4000} />
          <NumberField id="opt-users" label="Expected users" value={inputs.users} onChange={v => set('users', v)} step={25} />
        </div>

        <div className="flex flex-wrap gap-4 pt-3 border-t border-border/70 text-xs">
          {[
            { key: 'requireTools' as const, label: 'Tool Calling' },
            { key: 'requireReasoning' as const, label: 'Reasoning' },
            { key: 'requireVision' as const, label: 'Image / Vision' },
            { key: 'requireBatch' as const, label: 'Batch API' },
            { key: 'requireCaching' as const, label: 'Prompt Caching' },
            { key: 'verifiedOnly' as const, label: 'Verified Only' },
          ].map(opt => (
            <label key={opt.key} className="inline-flex items-center gap-2 cursor-pointer text-foreground">
              <input
                type="checkbox"
                checked={inputs[opt.key]}
                onChange={e => set(opt.key, e.target.checked)}
                className="rounded accent-[#155DFB]"
              />
              {opt.label}
            </label>
          ))}
        </div>

        <p className="text-[11px] text-muted-foreground mt-4">
          Eligible models matching requirements: <strong className="font-mono text-foreground">{res.eligibleCount}</strong> · Excluded: <strong className="font-mono">{res.excludedCount}</strong>
          {res.medianMonthlyUsd !== null && ` · Median eligible spend: ${money(res.medianMonthlyUsd)}/mo`}
        </p>
      </PanelCard>

      {/* 3 Recommendation Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Economy */}
        <div className="rounded-xl border border-emerald-500/35 bg-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-3">
              <CheckCircle2 className="w-4 h-4" />
              Best Economy
            </div>
            {res.recommendations.economy.model ? (
              <>
                <h4 className="font-display text-lg font-bold text-foreground">
                  {res.recommendations.economy.model.modelName}
                </h4>
                <p className="text-xs text-muted-foreground mb-3">
                  {res.recommendations.economy.model.providerLabel} · <span className="font-mono">{res.recommendations.economy.model.modelApiId}</span>
                </p>
                <p className="font-mono text-2xl font-bold text-foreground tabular-nums" data-testid="optimizer-economy-cost">
                  {money(res.recommendations.economy.monthlyCostUsd)}<span className="text-xs font-normal text-muted-foreground">/mo</span>
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 mb-3">
                  {money(res.recommendations.economy.yearlyCostUsd)}/yr
                  {res.recommendations.economy.savingsVsMedianUsd && res.recommendations.economy.savingsVsMedianUsd > 0
                    ? ` · Saves ${money(res.recommendations.economy.savingsVsMedianUsd)}/mo vs median`
                    : ''}
                </p>
                <StatusBadge
                  status={res.recommendations.economy.model.verificationStatus}
                  labels={{ verified: t.common.verified, unverified: t.common.unverified, enterprise: t.common.enterprise }}
                />
                <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
                  {res.recommendations.economy.whySelected}
                </p>
                <ul className="mt-3 space-y-1 text-[11px] text-muted-foreground list-disc ps-4">
                  {res.recommendations.economy.limitations.map(l => <li key={l}>{l}</li>)}
                </ul>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">{res.recommendations.economy.whySelected}</p>
            )}
          </div>
          {res.recommendations.economy.model && (
            <button
              type="button"
              onClick={() => applyModel(res.recommendations.economy.model!.id)}
              className="mt-5 w-full rounded-lg bg-[#121929] dark:bg-[#155DFB] px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              Load in Model Calculator
            </button>
          )}
        </div>

        {/* Balance */}
        <div className="rounded-xl border border-[#155DFB]/40 bg-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#155DFB] dark:text-[#60A5FA] text-xs font-semibold uppercase tracking-wider mb-3">
              <Scale className="w-4 h-4" />
              Best Balance
            </div>
            {res.recommendations.balance.model ? (
              <>
                <h4 className="font-display text-lg font-bold text-foreground">
                  {res.recommendations.balance.model.modelName}
                </h4>
                <p className="text-xs text-muted-foreground mb-3">
                  {res.recommendations.balance.model.providerLabel} · <span className="font-mono">{res.recommendations.balance.model.modelApiId}</span>
                </p>
                <p className="font-mono text-2xl font-bold text-foreground tabular-nums">
                  {money(res.recommendations.balance.monthlyCostUsd)}<span className="text-xs font-normal text-muted-foreground">/mo</span>
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 mb-3">
                  {money(res.recommendations.balance.yearlyCostUsd)}/yr
                </p>
                <StatusBadge
                  status={res.recommendations.balance.model.verificationStatus}
                  labels={{ verified: t.common.verified, unverified: t.common.unverified, enterprise: t.common.enterprise }}
                />
                <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
                  {res.recommendations.balance.whySelected}
                </p>
                <ul className="mt-3 space-y-1 text-[11px] text-muted-foreground list-disc ps-4">
                  {res.recommendations.balance.limitations.map(l => <li key={l}>{l}</li>)}
                </ul>
              </>
            ) : (
              <p className="text-xs text-muted-foreground">{res.recommendations.balance.whySelected}</p>
            )}
          </div>
          {res.recommendations.balance.model && (
            <button
              type="button"
              onClick={() => applyModel(res.recommendations.balance.model!.id)}
              className="mt-5 w-full rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted"
            >
              Load in Model Calculator
            </button>
          )}
        </div>

        {/* Performance — Honest disclosure */}
        <div className="rounded-xl border border-amber-500/35 bg-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-xs font-semibold uppercase tracking-wider mb-3">
              <Award className="w-4 h-4" />
              Best Performance
            </div>
            <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-3 flex items-start gap-2 mb-3">
              <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="text-xs font-semibold text-amber-800 dark:text-amber-300" data-testid="optimizer-performance-disclosure">
                {res.recommendations.performance.insufficientDataMessage}
              </p>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {res.recommendations.performance.whySelected}
            </p>
            <ul className="mt-3 space-y-1 text-[11px] text-muted-foreground list-disc ps-4">
              {res.recommendations.performance.limitations.map(l => <li key={l}>{l}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
