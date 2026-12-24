import { useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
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
  PROVIDER_META,
  ProviderId,
  compareModels,
  formatMoney,
} from '@/lib/finops';
import { PanelCard, StatusBadge } from '@/components/shared/FinOpsPrimitives';

export function ModelComparisonModule() {
  const { t, modelInputs, setModelInputs, allModels, currency, customFxRate } = useWorkspace();
  const [providerFilter, setProviderFilter] = useState<'all' | ProviderId>('all');
  const [query, setQuery] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [requireVision, setRequireVision] = useState(false);
  const [requireBatch, setRequireBatch] = useState(false);
  const [requireCaching, setRequireCaching] = useState(false);
  const [requireReasoning, setRequireReasoning] = useState(false);
  const [requireTools, setRequireTools] = useState(false);

  const money = (usd: number | null) =>
    usd === null
      ? 'Quote Required'
      : formatMoney(usd, currency, { locale: t.intlLocale, customRate: customFxRate });

  const comparison = useMemo(
    () => compareModels(modelInputs, allModels),
    [modelInputs, allModels]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return comparison.filter(item => {
      const m = item.model;
      if (providerFilter !== 'all' && m.inferenceProvider !== providerFilter) return false;
      if (verifiedOnly && m.pricingStatus !== 'VERIFIED') return false;
      if (requireVision && !m.supportedModalities.includes('image')) return false;
      if (requireBatch && !m.batchPricing.supported) return false;
      if (requireCaching && !m.supportedCapabilities.includes('prompt_caching')) return false;
      if (requireReasoning && !m.supportedCapabilities.includes('reasoning')) return false;
      if (requireTools && !m.supportedCapabilities.includes('tool_calling')) return false;
      if (
        q &&
        !m.modelName.toLowerCase().includes(q) &&
        !m.providerLabel.toLowerCase().includes(q) &&
        !m.developer.toLowerCase().includes(q) &&
        !m.modelApiId.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    comparison,
    providerFilter,
    query,
    verifiedOnly,
    requireVision,
    requireBatch,
    requireCaching,
    requireReasoning,
    requireTools,
  ]);

  const chartData = filtered.slice(0, 14).map(row => ({
    name: row.model.modelName
      .replace(' (OpenRouter)', ' (OR)')
      .replace(' (Fireworks AI)', ' (FW)')
      .replace(' (Workers AI)', ' (CF)')
      .replace(' (V4.1-Flash-1214)', ''),
    cost: Number((row.result.monthlyTotalCost ?? 0).toFixed(2)),
    isSelected: row.isSelected,
    isCheapest: row.isCheapest,
  }));

  const providers = Array.from(new Set(allModels.map(m => m.inferenceProvider)));

  return (
    <div className="space-y-6">
      <PanelCard
        title="Cross-Provider Model Comparison (V2.2)"
        description="Compares identical workloads across 55+ models & 17 inference providers. ENTERPRISE_QUOTE and DEPRECATED entries are strictly excluded from cheapest ranking."
      >
        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted-foreground absolute start-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={t.common.search}
              className="w-full h-9 rounded-lg border border-border bg-background ps-9 pe-3 text-xs text-foreground focus:border-[#155DFB] focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter provider"
            value={providerFilter}
            onChange={e => setProviderFilter(e.target.value as 'all' | ProviderId)}
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:border-[#155DFB] focus:outline-none"
          >
            <option value="all">{t.common.allProviders}</option>
            {providers.map(p => (
              <option key={p} value={p}>
                {PROVIDER_META[p].label}
              </option>
            ))}
          </select>
        </div>

        {/* Capability Chips */}
        <div className="flex flex-wrap gap-x-4 gap-y-2 mb-5 text-xs">
          {[
            { label: 'Verified Only', checked: verifiedOnly, set: setVerifiedOnly },
            { label: 'Tool Calling', checked: requireTools, set: setRequireTools },
            { label: 'Prompt Caching', checked: requireCaching, set: setRequireCaching },
            { label: 'Batch API', checked: requireBatch, set: setRequireBatch },
            { label: 'Reasoning', checked: requireReasoning, set: setRequireReasoning },
            { label: 'Vision / Image', checked: requireVision, set: setRequireVision },
          ].map(f => (
            <label key={f.label} className="inline-flex items-center gap-1.5 cursor-pointer text-muted-foreground hover:text-foreground">
              <input
                type="checkbox"
                checked={f.checked}
                onChange={e => f.set(e.target.checked)}
                className="rounded accent-[#155DFB]"
              />
              <span>{f.label}</span>
            </label>
          ))}
        </div>

        {/* Chart */}
        <div className="h-64 w-full mb-6" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 38 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--cm-border)" vertical={false} />
              <XAxis
                dataKey="name"
                angle={-25}
                textAnchor="end"
                interval={0}
                tick={{ fontSize: 10, fill: 'var(--cm-muted-fg)' }}
              />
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
              <Bar dataKey="cost" radius={[5, 5, 0, 0]}>
                {chartData.map(entry => (
                  <Cell
                    key={entry.name}
                    fill={
                      entry.isSelected
                        ? '#155DFB'
                        : entry.isCheapest
                        ? '#10B981'
                        : '#6366F1'
                    }
                    fillOpacity={entry.isSelected || entry.isCheapest ? 1 : 0.72}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2.5 px-2 text-start font-semibold">Model / Developer / Host</th>
                <th className="py-2.5 px-2 text-end font-semibold">In $/1M</th>
                <th className="py-2.5 px-2 text-end font-semibold">Cached $/1M</th>
                <th className="py-2.5 px-2 text-end font-semibold">Out $/1M</th>
                <th className="py-2.5 px-2 text-end font-semibold">{t.common.contextLimit}</th>
                <th className="py-2.5 px-2 text-end font-semibold">{t.common.monthly}</th>
                <th className="py-2.5 px-2 text-end font-semibold">Δ vs Selected</th>
                <th className="py-2.5 px-2 text-center font-semibold">Status</th>
                <th className="py-2.5 px-2 text-center font-semibold no-print">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filtered.map(row => (
                <tr
                  key={row.model.id}
                  className={
                    row.isSelected ? 'bg-[#155DFB]/5' : 'hover:bg-muted/50 transition-colors'
                  }
                >
                  <td className="py-2.5 px-2">
                    <div className="font-semibold text-foreground flex items-center gap-1.5 flex-wrap">
                      <span>{row.model.modelName}</span>
                      {row.isSelected && (
                        <span className="rounded bg-[#155DFB] px-1.5 py-0.5 text-[9px] font-semibold text-white uppercase">
                          Selected
                        </span>
                      )}
                      {row.isCheapest && (
                        <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[9px] font-semibold text-white uppercase">
                          Lowest
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5 flex-wrap">
                      <span>{row.model.developer}</span>
                      <span>via {row.model.providerLabel}</span>
                      <span className="font-mono text-[10px]">
                        {row.model.verifiedAt ?? 'Unverified'}
                      </span>
                      {row.model.officialPricingUrl && (
                        <a
                          href={row.model.officialPricingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-[#155DFB] hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-end font-mono tabular-nums">
                    {row.model.inputPricePerMillion !== null
                      ? `$${row.model.inputPricePerMillion.toFixed(3)}`
                      : 'Quote'}
                  </td>
                  <td className="py-2.5 px-2 text-end font-mono tabular-nums text-muted-foreground">
                    {row.model.cachedInputPricePerMillion !== null
                      ? `$${row.model.cachedInputPricePerMillion.toFixed(3)}`
                      : '—'}
                  </td>
                  <td className="py-2.5 px-2 text-end font-mono tabular-nums">
                    {row.model.outputPricePerMillion !== null
                      ? `$${row.model.outputPricePerMillion.toFixed(2)}`
                      : 'Quote'}
                  </td>
                  <td className="py-2.5 px-2 text-end font-mono tabular-nums text-muted-foreground">
                    {row.model.contextWindow
                      ? `${Math.round(row.model.contextWindow / 1000)}K`
                      : 'Unlisted'}
                  </td>
                  <td className="py-2.5 px-2 text-end font-mono font-semibold tabular-nums">
                    {money(row.result.monthlyTotalCost)}
                  </td>
                  <td className="py-2.5 px-2 text-end font-mono tabular-nums">
                    {row.isSelected || row.deltaVsSelectedMonthly === null ? (
                      <span className="text-muted-foreground">—</span>
                    ) : row.deltaVsSelectedMonthly > 0 ? (
                      <span className="text-rose-600 dark:text-rose-400">
                        +{money(row.deltaVsSelectedMonthly)}
                      </span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        {money(row.deltaVsSelectedMonthly)}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-2 text-center">
                    <StatusBadge
                      status={row.model.verificationStatus}
                      labels={{
                        verified: t.common.verified,
                        unverified: t.common.unverified,
                        enterprise: t.common.enterprise,
                      }}
                    />
                  </td>
                  <td className="py-2.5 px-2 text-center no-print">
                    <button
                      type="button"
                      onClick={() =>
                        setModelInputs(prev => ({
                          ...prev,
                          modelId: row.model.id,
                          customOverride: undefined,
                        }))
                      }
                      className="rounded-md border border-border bg-card px-2 py-1 text-[11px] font-medium hover:bg-muted transition-colors"
                    >
                      Use
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-muted-foreground">
                    {t.common.noResults}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </PanelCard>
    </div>
  );
}
