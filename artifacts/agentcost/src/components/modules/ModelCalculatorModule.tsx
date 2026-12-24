import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkspace } from '@/lib/workspace-context';
import {
  calculateModelCosts,
  formatCompactNumber,
  formatMoney,
} from '@/lib/finops';
import { KpiCard, NumberField, PanelCard, StatusBadge } from '@/components/shared/FinOpsPrimitives';

export function ModelCalculatorModule() {
  const { t, modelInputs, setModelInputs, allModels, currency, customFxRate } = useWorkspace();
  const results = calculateModelCosts(modelInputs, allModels);
  const money = (usd: number | null) =>
    usd === null
      ? 'Quote Required'
      : formatMoney(usd, currency, { locale: t.intlLocale, customRate: customFxRate });

  const breakdownData = [
    { name: 'Input', value: results.monthlyInputCost, color: '#155DFB' },
    { name: 'Cached', value: results.monthlyCachedCost, color: '#10B981' },
    { name: 'Cache Write', value: results.monthlyCacheWriteCost, color: '#0EA5E9' },
    { name: 'Output', value: results.monthlyOutputCost, color: '#6160FF' },
    { name: 'Reasoning', value: results.monthlyReasoningCost, color: '#8B5CF6' },
    { name: 'Fixed', value: results.monthlyFixedCost, color: '#64748B' },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          accent
          label={t.common.monthly}
          value={money(results.monthlyTotalCost)}
          sublabel={`${formatCompactNumber(results.monthlyRequests, t.intlLocale)} req/mo · ${results.model.name}`}
          testId="model-kpi-monthly"
        />
        <KpiCard
          label={t.common.daily}
          value={money(results.dailyCost)}
          sublabel={`${formatCompactNumber(results.dailyRequests, t.intlLocale)} req/day`}
          testId="model-kpi-daily"
        />
        <KpiCard
          label={t.common.perRun}
          value={money(results.costPerRequestTotal)}
          sublabel={`Blended ${money(results.effectiveBlendedPer1M)} / 1M tok`}
          testId="model-kpi-per-req"
        />
        <KpiCard
          label={t.common.yearly}
          value={money(results.yearlyCost)}
          sublabel={
            !results.isQuoteRequired && results.estimatedMonthlySavingsVsStandard > 0.005
              ? `Saves ${money(results.estimatedMonthlySavingsVsStandard)}/mo vs standard`
              : `Fixed ×12 + Variable ×365`
          }
          tone={
            !results.isQuoteRequired && results.estimatedMonthlySavingsVsStandard > 0.005
              ? 'green'
              : 'default'
          }
          testId="model-kpi-yearly"
        />
      </div>

      {/* Warnings */}
      {results.warnings.length > 0 && (
        <div className="space-y-2">
          {results.warnings.map((w, i) => {
            const Icon =
              w.severity === 'error'
                ? ShieldAlert
                : w.severity === 'warning'
                ? AlertTriangle
                : Info;
            const style =
              w.severity === 'error'
                ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                : w.severity === 'warning'
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                : 'border-[#155DFB]/30 bg-[#155DFB]/5 text-[#121929] dark:text-blue-300';
            return (
              <div
                key={`${w.field}-${i}`}
                className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs ${style}`}
              >
                <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{w.message}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Controls */}
        <div className="lg:col-span-5 space-y-5">
          <PanelCard
            title="Model & Workload Parameters"
            description="Cached tokens are subtracted from total input to prevent double-counting."
          >
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="m-select" className="text-xs font-medium text-foreground">
                    Model
                  </label>
                  <StatusBadge
                    status={results.model.verificationStatus}
                    labels={{
                      verified: t.common.verified,
                      unverified: t.common.unverified,
                      enterprise: t.common.enterprise,
                    }}
                  />
                </div>
                <select
                  id="m-select"
                  value={modelInputs.modelId}
                  onChange={e =>
                    setModelInputs(prev => ({ ...prev, modelId: e.target.value }))
                  }
                  data-testid="model-select"
                  className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs font-mono text-foreground focus:border-[#155DFB] focus:outline-none"
                >
                  {allModels.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.providerLabel} — {m.modelName} (
                      {m.inputPricePerMillion !== null && m.outputPricePerMillion !== null
                        ? `$${m.inputPricePerMillion}/$${m.outputPricePerMillion}`
                        : m.pricingStatus}
                      )
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-muted-foreground">
                  {t.common.verifiedDate}: <span className="font-mono">{results.model.verificationDate}</span>
                  {results.model.contextWindow
                    ? ` · Max context ${results.model.contextWindow.toLocaleString('en-US')}`
                    : ''}
                </p>
              </div>

              {/* Volume Mode Toggle */}
              <div className="space-y-2">
                <div className="flex items-center gap-1 rounded-lg border border-border bg-muted p-0.5 w-fit">
                  <button
                    type="button"
                    onClick={() =>
                      setModelInputs(prev => ({
                        ...prev,
                        volumeMode: 'daily',
                        requestsPerDay: Math.round(prev.monthlyRequests / 30),
                      }))
                    }
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                      modelInputs.volumeMode === 'daily'
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground'
                    }`}
                  >
                    Requests / Day
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setModelInputs(prev => ({
                        ...prev,
                        volumeMode: 'monthly',
                        monthlyRequests: Math.round(prev.requestsPerDay * 30),
                      }))
                    }
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                      modelInputs.volumeMode === 'monthly'
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground'
                    }`}
                  >
                    Monthly Volume
                  </button>
                </div>

                {modelInputs.volumeMode === 'daily' ? (
                  <NumberField
                    id="m-req-day"
                    label="Requests per day"
                    value={modelInputs.requestsPerDay}
                    onChange={val => setModelInputs(prev => ({ ...prev, requestsPerDay: val }))}
                    min={0}
                    step={50}
                    testId="input-req-day"
                  />
                ) : (
                  <NumberField
                    id="m-req-month"
                    label="Monthly requests"
                    value={modelInputs.monthlyRequests}
                    onChange={val => setModelInputs(prev => ({ ...prev, monthlyRequests: val }))}
                    min={0}
                    step={1000}
                    testId="input-req-month"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <NumberField
                  id="m-in-tok"
                  label="Input tokens / req"
                  value={modelInputs.inputTokensPerRequest}
                  onChange={val =>
                    setModelInputs(prev => ({ ...prev, inputTokensPerRequest: val }))
                  }
                  step={100}
                  testId="input-model-in-tok"
                />
                <NumberField
                  id="m-out-tok"
                  label="Output tokens / req"
                  value={modelInputs.outputTokensPerRequest}
                  onChange={val =>
                    setModelInputs(prev => ({ ...prev, outputTokensPerRequest: val }))
                  }
                  step={50}
                  testId="input-model-out-tok"
                />
                <NumberField
                  id="m-cached-tok"
                  label="Cached input tokens"
                  value={modelInputs.cachedInputTokensPerRequest}
                  onChange={val =>
                    setModelInputs(prev => ({ ...prev, cachedInputTokensPerRequest: val }))
                  }
                  step={100}
                  hint={`Uncached: ${results.billableUncachedInputTokens.toLocaleString('en-US')}`}
                />
                <NumberField
                  id="m-cache-write"
                  label="Cache write tokens"
                  value={modelInputs.cacheWriteTokensPerRequest}
                  onChange={val =>
                    setModelInputs(prev => ({ ...prev, cacheWriteTokensPerRequest: val }))
                  }
                  step={100}
                />
                <div className="space-y-1.5">
                  <label htmlFor="m-cw-ttl" className="block text-xs font-medium text-foreground">
                    Cache write TTL
                  </label>
                  <select
                    id="m-cw-ttl"
                    value={modelInputs.cacheWriteDuration ?? 'default'}
                    onChange={e =>
                      setModelInputs(prev => ({
                        ...prev,
                        cacheWriteDuration: e.target.value as 'default' | '5m' | '30m' | '1h' | '12h',
                      }))
                    }
                    className="w-full h-9 rounded-lg border border-border bg-background px-2.5 text-xs font-mono"
                  >
                    <option value="default">Default</option>
                    <option value="5m">5 min (Anthropic/Kimi)</option>
                    <option value="30m">30 min (OpenAI 1.25×)</option>
                    <option value="1h">1 hour (Anthropic/Kimi 2×)</option>
                    <option value="12h">12 hours (OpenAI 2.5×)</option>
                  </select>
                </div>
                <NumberField
                  id="m-op-days"
                  label="Operating days / mo"
                  value={modelInputs.operatingDaysPerMonth ?? 30}
                  onChange={val =>
                    setModelInputs(prev => ({ ...prev, operatingDaysPerMonth: val }))
                  }
                  min={1}
                  max={31}
                />
                <NumberField
                  id="m-reasoning-tok"
                  label="Reasoning / thinking"
                  value={modelInputs.reasoningTokensPerRequest}
                  onChange={val =>
                    setModelInputs(prev => ({ ...prev, reasoningTokensPerRequest: val }))
                  }
                  step={100}
                />
                <NumberField
                  id="m-ctx-size"
                  label="Peak context size"
                  value={modelInputs.contextSizeTokens}
                  onChange={val =>
                    setModelInputs(prev => ({ ...prev, contextSizeTokens: val }))
                  }
                  step={1000}
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={modelInputs.reasoningIncludedInOutput}
                  onChange={e =>
                    setModelInputs(prev => ({
                      ...prev,
                      reasoningIncludedInOutput: e.target.checked,
                    }))
                  }
                  className="rounded accent-[#155DFB]"
                />
                Output tokens already include reasoning tokens (prevent double-counting)
              </label>

              <div className="pt-2 border-t border-border/70 space-y-3">
                <label className="flex items-center justify-between gap-2 text-xs text-foreground cursor-pointer">
                  <span>
                    Use Batch API pricing
                    {results.model.batchSupported && results.model.batchDiscountPercent
                      ? ` (−${results.model.batchDiscountPercent}%)`
                      : ' (not listed for model)'}
                  </span>
                  <input
                    type="checkbox"
                    checked={modelInputs.useBatchPricing}
                    onChange={e =>
                      setModelInputs(prev => ({ ...prev, useBatchPricing: e.target.checked }))
                    }
                    className="rounded accent-[#155DFB]"
                  />
                </label>

                {results.model.offPeakDiscountPercent && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>Off-Peak traffic share (DeepSeek −50%)</span>
                      <span className="font-mono">{modelInputs.offPeakTrafficPercent}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={modelInputs.offPeakTrafficPercent}
                      onChange={e =>
                        setModelInputs(prev => ({
                          ...prev,
                          offPeakTrafficPercent: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#155DFB]"
                    />
                  </div>
                )}

                <NumberField
                  id="m-fixed-cost"
                  label="Fixed monthly overhead (USD)"
                  value={modelInputs.fixedMonthlyCost}
                  onChange={val => setModelInputs(prev => ({ ...prev, fixedMonthlyCost: val }))}
                  prefix="$"
                  step={10}
                  hint="Dedicated endpoints, reserved throughput, or fixed platform fee."
                />
              </div>

              {/* Custom pricing override */}
              <div className="pt-3 border-t border-border/70 space-y-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(modelInputs.customOverride?.enabled)}
                    onChange={e =>
                      setModelInputs(prev => ({
                        ...prev,
                        customOverride: {
                          enabled: e.target.checked,
                          inputPrice: prev.customOverride?.inputPrice ?? results.model.inputPrice,
                          outputPrice: prev.customOverride?.outputPrice ?? results.model.outputPrice,
                          cachedInputPrice:
                            prev.customOverride?.cachedInputPrice ??
                            results.model.cachedInputPrice ??
                            results.model.inputPrice,
                        },
                      }))
                    }
                    className="rounded accent-[#155DFB]"
                  />
                  Enable Custom Price Override (USD / 1M tokens)
                </label>

                {modelInputs.customOverride?.enabled && (
                  <div className="grid grid-cols-3 gap-2">
                    <NumberField
                      id="m-ovr-in"
                      label="Input"
                      value={modelInputs.customOverride.inputPrice}
                      onChange={val =>
                        setModelInputs(prev => ({
                          ...prev,
                          customOverride: { ...prev.customOverride!, inputPrice: val },
                        }))
                      }
                      prefix="$"
                      step={0.05}
                    />
                    <NumberField
                      id="m-ovr-cached"
                      label="Cached"
                      value={modelInputs.customOverride.cachedInputPrice ?? 0}
                      onChange={val =>
                        setModelInputs(prev => ({
                          ...prev,
                          customOverride: { ...prev.customOverride!, cachedInputPrice: val },
                        }))
                      }
                      prefix="$"
                      step={0.01}
                    />
                    <NumberField
                      id="m-ovr-out"
                      label="Output"
                      value={modelInputs.customOverride.outputPrice}
                      onChange={val =>
                        setModelInputs(prev => ({
                          ...prev,
                          customOverride: { ...prev.customOverride!, outputPrice: val },
                        }))
                      }
                      prefix="$"
                      step={0.1}
                    />
                  </div>
                )}
              </div>
            </div>
          </PanelCard>
        </div>

        {/* Right Breakdown */}
        <div className="lg:col-span-7 space-y-5">
          <PanelCard
            title="Monthly Cost Breakdown"
            description="Effective rates applied after tier, batch, or off-peak adjustments."
          >
            <div className="h-60 w-full mb-5" dir="ltr">
              {breakdownData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={breakdownData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--cm-border)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--cm-muted-fg)' }} />
                    <YAxis
                      tick={{ fontSize: 11, fill: 'var(--cm-muted-fg)' }}
                      tickFormatter={v => `$${v}`}
                    />
                    <Tooltip
                      formatter={(val: number) => [money(val), 'Monthly']}
                      contentStyle={{
                        backgroundColor: 'var(--cm-card)',
                        borderColor: 'var(--cm-border)',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                      {breakdownData.map(entry => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                  Enter non-zero tokens or requests to visualize cost breakdown.
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-2 text-start font-semibold">Line Item</th>
                    <th className="py-2 text-end font-semibold">Tok / Req</th>
                    <th className="py-2 text-end font-semibold">Rate ($/1M)</th>
                    <th className="py-2 text-end font-semibold">Per Req</th>
                    <th className="py-2 text-end font-semibold">Monthly</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums divide-y divide-border/60">
                  <tr>
                    <td className="py-2 font-sans text-foreground">Uncached Input</td>
                    <td className="py-2 text-end">{results.billableUncachedInputTokens.toLocaleString('en-US')}</td>
                    <td className="py-2 text-end">{results.appliedRates ? `$${results.appliedRates.inputPrice.toFixed(4)}` : 'Quote'}</td>
                    <td className="py-2 text-end">{results.isQuoteRequired ? '—' : money(results.costPerRequestInput)}</td>
                    <td className="py-2 text-end font-semibold">{results.isQuoteRequired ? 'Quote' : money(results.monthlyInputCost)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-foreground">Cached Input</td>
                    <td className="py-2 text-end">{results.billableCachedInputTokens.toLocaleString('en-US')}</td>
                    <td className="py-2 text-end">{results.appliedRates ? `$${results.appliedRates.cachedInputPrice.toFixed(4)}` : 'Quote'}</td>
                    <td className="py-2 text-end">{results.isQuoteRequired ? '—' : money(results.costPerRequestCached)}</td>
                    <td className="py-2 text-end font-semibold">{results.isQuoteRequired ? 'Quote' : money(results.monthlyCachedCost)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-foreground">Cache Writes</td>
                    <td className="py-2 text-end">{results.billableCacheWriteTokens.toLocaleString('en-US')}</td>
                    <td className="py-2 text-end">{results.appliedRates ? `$${results.appliedRates.cacheWritePrice.toFixed(4)}` : 'Quote'}</td>
                    <td className="py-2 text-end">{results.isQuoteRequired ? '—' : money(results.costPerRequestCacheWrite)}</td>
                    <td className="py-2 text-end font-semibold">{results.isQuoteRequired ? 'Quote' : money(results.monthlyCacheWriteCost)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-foreground">Output Tokens</td>
                    <td className="py-2 text-end">{results.billableOutputTokens.toLocaleString('en-US')}</td>
                    <td className="py-2 text-end">{results.appliedRates ? `$${results.appliedRates.outputPrice.toFixed(4)}` : 'Quote'}</td>
                    <td className="py-2 text-end">{results.isQuoteRequired ? '—' : money(results.costPerRequestOutput)}</td>
                    <td className="py-2 text-end font-semibold">{results.isQuoteRequired ? 'Quote' : money(results.monthlyOutputCost)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-foreground">Reasoning / Thinking</td>
                    <td className="py-2 text-end">{results.billableReasoningTokens.toLocaleString('en-US')}</td>
                    <td className="py-2 text-end">
                      {results.appliedRates
                        ? `$${(results.model.reasoningBilledSeparately ||
                          results.appliedRates.isCustomOverride
                            ? results.appliedRates.reasoningOutputPrice
                            : results.appliedRates.outputPrice
                          ).toFixed(4)}`
                        : 'Quote'}
                    </td>
                    <td className="py-2 text-end">{results.isQuoteRequired ? '—' : money(results.costPerRequestReasoning)}</td>
                    <td className="py-2 text-end font-semibold">{results.isQuoteRequired ? 'Quote' : money(results.monthlyReasoningCost)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-foreground">Fixed Monthly Overhead</td>
                    <td className="py-2 text-end">—</td>
                    <td className="py-2 text-end">—</td>
                    <td className="py-2 text-end">—</td>
                    <td className="py-2 text-end font-semibold">{money(results.monthlyFixedCost)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </PanelCard>

          <PanelCard title="Provenance & Formula Notes">
            <div className="text-xs text-muted-foreground space-y-2 leading-relaxed">
              <p>
                <strong className="text-foreground">Source:</strong>{' '}
                {results.model.sourceUrl ? (
                  <a
                    href={results.model.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#155DFB] underline underline-offset-2"
                  >
                    {results.model.sourceUrl}
                  </a>
                ) : (
                  'User-defined custom pricing'
                )}
              </p>
              {results.model.notes && <p>{results.model.notes}</p>}
              <p className="font-mono text-[11px] bg-muted rounded-lg p-2.5 text-foreground">
                cost = (uncachedIn × r_in + cachedIn × r_cached + write × r_write + out × r_out +
                reasoning × r_reason) / 1,000,000
              </p>
              <p className="text-[11px]">{t.common.estimateDisclaimer}</p>
            </div>
          </PanelCard>
        </div>
      </div>
    </div>
  );
}
