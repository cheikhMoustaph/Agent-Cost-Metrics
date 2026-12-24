import { useMemo, useState } from 'react';
import { useWorkspace } from '@/lib/workspace-context';
import {
  EMBEDDING_MODELS,
  RERANK_MODELS,
  RagInputs,
  calculateRagCosts,
  defaultRagInputs,
  formatCompactNumber,
  formatMoney,
} from '@/lib/finops';
import { KpiCard, NumberField, PanelCard } from '@/components/shared/FinOpsPrimitives';

export function RagCalculatorModule() {
  const { t, allModels, currency, customFxRate } = useWorkspace();
  const [inputs, setInputs] = useState<RagInputs>(defaultRagInputs);
  const res = useMemo(() => calculateRagCosts(inputs, allModels), [inputs, allModels]);
  const money = (usd: number | null) =>
    usd === null
      ? '—'
      : formatMoney(usd, currency, { locale: t.intlLocale, customRate: customFxRate });

  const set = <K extends keyof RagInputs>(key: K, value: RagInputs[K]) =>
    setInputs(prev => ({ ...prev, [key]: value }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          accent
          label="Monthly Recurring"
          value={money(res.monthlyRecurringTotalUsd)}
          sublabel={`${formatCompactNumber(inputs.monthlyQueries, t.intlLocale)} queries/mo`}
          testId="rag-kpi-monthly"
        />
        <KpiCard
          label="One-Time Indexing"
          value={money(res.oneTimeIndexingCostUsd)}
          sublabel={`${formatCompactNumber(res.totalChunks, t.intlLocale)} chunks`}
        />
        <KpiCard
          label="Cost / Query"
          value={money(res.costPerQueryUsd)}
          sublabel={`Storage ~${res.estimatedVectorStorageGb.toFixed(3)} GB`}
        />
        <KpiCard
          label={t.common.yearly}
          value={money(res.yearlyRecurringTotalUsd)}
          sublabel={inputs.includeGenerationCost ? 'Includes generation' : 'Excludes generation'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-5">
          <PanelCard
            title="Knowledge Base & Indexing Parameters"
            description="Chunk overlap tokens are billed cleanly at index time. Jina AI uses a manual rate slot because no verified 2026 rate is bundled."
          >
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              <div className="col-span-2 sm:col-span-3 space-y-1.5">
                <label className="block text-xs font-medium text-foreground">Embedding Model</label>
                <select
                  value={inputs.embeddingModelId}
                  onChange={e => {
                    const spec = EMBEDDING_MODELS.find(x => x.id === e.target.value);
                    setInputs(prev => ({
                      ...prev,
                      embeddingModelId: e.target.value,
                      embeddingDimensions: spec?.defaultDimensions ?? prev.embeddingDimensions,
                    }));
                  }}
                  className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs font-mono"
                >
                  {EMBEDDING_MODELS.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.provider} — {m.name} ({m.pricePerMillion !== null ? `$${m.pricePerMillion}/1M` : 'Manual rate'})
                    </option>
                  ))}
                </select>
              </div>

              {res.needsManualEmbeddingPrice && (
                <NumberField
                  id="rag-manual-emb"
                  label="Manual $/1M tokens"
                  value={inputs.manualEmbeddingPricePerMillion}
                  onChange={v => set('manualEmbeddingPricePerMillion', v)}
                  prefix="$"
                  step={0.01}
                />
              )}

              <NumberField id="rag-docs" label="Documents" value={inputs.documentCount} onChange={v => set('documentCount', v)} step={1000} />
              <NumberField id="rag-doc-tok" label="Avg tokens / doc" value={inputs.avgTokensPerDocument} onChange={v => set('avgTokensPerDocument', v)} step={100} />
              <NumberField id="rag-chunk" label="Chunk size (tok)" value={inputs.chunkSizeTokens} onChange={v => set('chunkSizeTokens', v)} min={50} step={50} />
              <NumberField id="rag-overlap" label="Chunk overlap (tok)" value={inputs.chunkOverlapTokens} onChange={v => set('chunkOverlapTokens', v)} step={25} />
              <NumberField id="rag-dims" label="Embedding dims" value={inputs.embeddingDimensions} onChange={v => set('embeddingDimensions', v)} step={256} />
              <NumberField id="rag-update" label="Monthly re-index %" value={inputs.monthlyUpdatePercent} onChange={v => set('monthlyUpdatePercent', v)} suffix="%" max={100} />
            </div>

            <label className="mt-4 flex items-center gap-2 text-xs text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={inputs.useBatchIndexing}
                onChange={e => set('useBatchIndexing', e.target.checked)}
                className="rounded accent-[#155DFB]"
              />
              Use Batch Indexing Discount (when supported: {res.embeddingSpec.batchDiscountPercent}%)
            </label>
          </PanelCard>

          <PanelCard title="Retrieval, Reranking, Storage & Generation">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              <NumberField id="rag-q" label="Queries / month" value={inputs.monthlyQueries} onChange={v => set('monthlyQueries', v)} step={5000} />
              <NumberField id="rag-qtok" label="Avg query tokens" value={inputs.avgQueryTokens} onChange={v => set('avgQueryTokens', v)} step={10} />
              <NumberField id="rag-topk" label="Retrieved chunks (k)" value={inputs.retrievedChunksPerQuery} onChange={v => set('retrievedChunksPerQuery', v)} min={1} />
              <div className="col-span-2 sm:col-span-2 space-y-1.5">
                <label className="block text-xs font-medium text-foreground">Rerank Model</label>
                <select
                  value={inputs.rerankModelId}
                  onChange={e => set('rerankModelId', e.target.value)}
                  className="w-full h-9 rounded-lg border border-border bg-background px-2.5 text-xs font-mono"
                >
                  {RERANK_MODELS.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.provider} — {r.name} (${r.pricePerMillion}/1M)
                    </option>
                  ))}
                </select>
              </div>
              <NumberField id="rag-rr-cand" label="Rerank candidates" value={inputs.rerankCandidateChunks} onChange={v => set('rerankCandidateChunks', v)} />
              <NumberField id="rag-vdb" label="Vector DB fixed ($)" value={inputs.vectorDbFixedMonthlyUsd} onChange={v => set('vectorDbFixedMonthlyUsd', v)} prefix="$" />
              <NumberField id="rag-vgb" label="Storage $/GB/mo" value={inputs.vectorStorageCostPerGbUsd} onChange={v => set('vectorStorageCostPerGbUsd', v)} prefix="$" step={0.1} />
              <NumberField id="rag-dbfix" label="Metadata DB fixed ($)" value={inputs.databaseFixedMonthlyUsd} onChange={v => set('databaseFixedMonthlyUsd', v)} prefix="$" />
            </div>

            <div className="mt-4 pt-3 border-t border-border/70 space-y-3">
              <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={inputs.includeGenerationCost}
                  onChange={e => set('includeGenerationCost', e.target.checked)}
                  className="rounded accent-[#155DFB]"
                />
                Include LLM Generation Cost (uncheck when linked to AI Agent Calculator to prevent double-counting)
              </label>
              {inputs.includeGenerationCost && (
                <div className="grid grid-cols-2 gap-3 max-w-md">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-foreground">Generation Model</label>
                    <select
                      value={inputs.generationModelId}
                      onChange={e => set('generationModelId', e.target.value)}
                      className="w-full h-9 rounded-lg border border-border bg-background px-2 text-xs font-mono"
                    >
                      {allModels.filter(m => m.inputPricePerMillion !== null && m.pricingStatus !== 'DEPRECATED').map(m => (
                        <option key={m.id} value={m.id}>{m.modelName}</option>
                      ))}
                    </select>
                  </div>
                  <NumberField id="rag-gen-out" label="Output tokens / query" value={inputs.generationOutputTokens} onChange={v => set('generationOutputTokens', v)} step={50} />
                </div>
              )}
            </div>
          </PanelCard>
        </div>

        <div className="lg:col-span-5">
          <PanelCard title="RAG Cost Breakdown">
            <div className="divide-y divide-border/60 text-xs">
              <div className="flex justify-between py-2.5"><span className="text-muted-foreground">Total Chunks ({res.effectiveChunksPerDoc}/doc)</span><span className="font-mono">{res.totalChunks.toLocaleString('en-US')}</span></div>
              <div className="flex justify-between py-2.5"><span className="text-muted-foreground">Total Indexed Tokens</span><span className="font-mono">{formatCompactNumber(res.totalIndexedTokens, t.intlLocale)}</span></div>
              <div className="flex justify-between py-2.5"><span className="text-muted-foreground">Est. Vector Storage (float32 + 40%)</span><span className="font-mono">{res.estimatedVectorStorageGb.toFixed(3)} GB</span></div>
              <div className="flex justify-between py-2.5 bg-muted/40 px-2 -mx-2 rounded"><span className="font-semibold text-foreground">One-Time Initial Indexing</span><span className="font-mono font-bold">{money(res.oneTimeIndexingCostUsd)}</span></div>
              <div className="flex justify-between py-2.5"><span className="text-muted-foreground">Monthly Re-indexing</span><span className="font-mono">{money(res.monthlyReindexCostUsd)}</span></div>
              <div className="flex justify-between py-2.5"><span className="text-muted-foreground">Query Embeddings</span><span className="font-mono">{money(res.monthlyQueryEmbeddingCostUsd)}</span></div>
              <div className="flex justify-between py-2.5"><span className="text-muted-foreground">Reranking</span><span className="font-mono">{money(res.monthlyRerankCostUsd)}</span></div>
              <div className="flex justify-between py-2.5"><span className="text-muted-foreground">Vector + Metadata DB Storage</span><span className="font-mono">{money(res.monthlyStorageAndDbCostUsd)}</span></div>
              <div className="flex justify-between py-2.5"><span className="text-muted-foreground">LLM Generation</span><span className="font-mono">{money(res.monthlyGenerationCostUsd)}</span></div>
              <div className="flex justify-between py-2.5 bg-[#155DFB]/5 px-2 -mx-2 rounded"><span className="font-semibold text-foreground">Monthly Recurring Total</span><span className="font-mono font-bold text-[#155DFB]">{money(res.monthlyRecurringTotalUsd)}</span></div>
            </div>
          </PanelCard>
        </div>
      </div>
    </div>
  );
}
