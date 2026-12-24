import { useState } from 'react';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';
import {
  PRICING_REGISTRY_DATE,
  buildCustomModelEntry,
  customModelSchema,
} from '@/lib/finops';
import { PanelCard, StatusBadge } from '@/components/shared/FinOpsPrimitives';

export function PricingRegistryModule() {
  const { t, allModels, addCustomModel, removeCustomModel } = useWorkspace();
  const [name, setName] = useState('');
  const [modelIdentifier, setModelIdentifier] = useState('');
  const [hostingProvider, setHostingProvider] = useState('');
  const [inputPrice, setInputPrice] = useState('0.50');
  const [outputPrice, setOutputPrice] = useState('1.50');
  const [cachedPrice, setCachedPrice] = useState('');
  const [contextWindow, setContextWindow] = useState('128000');
  const [sourceUrl, setSourceUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = customModelSchema.safeParse({
      name,
      modelIdentifier,
      hostingProvider: hostingProvider || undefined,
      inputPrice: parseFloat(inputPrice),
      outputPrice: parseFloat(outputPrice),
      cachedInputPrice: cachedPrice === '' ? undefined : parseFloat(cachedPrice),
      contextWindow: contextWindow === '' ? null : Math.round(parseFloat(contextWindow)),
      sourceUrl,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid model input.');
      return;
    }
    addCustomModel(buildCustomModelEntry(parsed.data));
    setName('');
    setModelIdentifier('');
    setHostingProvider('');
    setCachedPrice('');
    setSourceUrl('');
  };

  return (
    <div className="space-y-6">
      {/* Add Custom Model Form */}
      <PanelCard
        title="Add Custom / Self-Hosted Model"
        description="Stored locally in your browser. Custom entries are labeled Unverified until independently validated."
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Display Name</label>
              <input
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Internal vLLM Llama"
                className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Model Identifier</label>
              <input
                required
                value={modelIdentifier}
                onChange={e => setModelIdentifier(e.target.value)}
                placeholder="e.g. org/llama-custom"
                className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Host / Provider</label>
              <input
                value={hostingProvider}
                onChange={e => setHostingProvider(e.target.value)}
                placeholder="e.g. Together / RunPod / AWS"
                className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Context Window</label>
              <input
                type="number"
                value={contextWindow}
                onChange={e => setContextWindow(e.target.value)}
                placeholder="128000"
                className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Input ($ / 1M tok)</label>
              <input
                type="number"
                step="0.001"
                min="0"
                required
                value={inputPrice}
                onChange={e => setInputPrice(e.target.value)}
                className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Output ($ / 1M tok)</label>
              <input
                type="number"
                step="0.001"
                min="0"
                required
                value={outputPrice}
                onChange={e => setOutputPrice(e.target.value)}
                className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Cached Input (opt.)</label>
              <input
                type="number"
                step="0.001"
                min="0"
                value={cachedPrice}
                onChange={e => setCachedPrice(e.target.value)}
                placeholder="Leave blank if N/A"
                className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Source URL (opt.)</label>
              <input
                type="url"
                value={sourceUrl}
                onChange={e => setSourceUrl(e.target.value)}
                placeholder="https://..."
                className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs font-mono"
              />
            </div>
          </div>

          {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#121929] dark:bg-[#155DFB] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Custom Model to Registry
          </button>
        </form>
      </PanelCard>

      {/* Full Registry Table */}
      <PanelCard
        title="Structured Pricing Registry"
        description={`Official list prices verified from provider documentation on ${PRICING_REGISTRY_DATE}. All rates are USD per 1M tokens.`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2.5 px-2 text-start font-semibold">Provider</th>
                <th className="py-2.5 px-2 text-start font-semibold">Model / Identifier</th>
                <th className="py-2.5 px-2 text-end font-semibold">Input</th>
                <th className="py-2.5 px-2 text-end font-semibold">Cached</th>
                <th className="py-2.5 px-2 text-end font-semibold">Output</th>
                <th className="py-2.5 px-2 text-center font-semibold">Batch</th>
                <th className="py-2.5 px-2 text-end font-semibold">Context</th>
                <th className="py-2.5 px-2 text-center font-semibold">Status</th>
                <th className="py-2.5 px-2 text-start font-semibold">{t.common.source}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {allModels.map(m => (
                <tr key={m.id} className="hover:bg-muted/40">
                  <td className="py-2.5 px-2 font-medium text-foreground whitespace-nowrap">
                    {m.providerLabel}
                    {m.hostingProvider && (
                      <div className="text-[10px] text-muted-foreground">{m.hostingProvider}</div>
                    )}
                  </td>
                  <td className="py-2.5 px-2">
                    <div className="font-semibold text-foreground">{m.name}</div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      {m.modelIdentifier}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-end font-mono tabular-nums">
                    {m.verificationStatus === 'enterprise' ? 'Quote' : `$${m.inputPrice.toFixed(3)}`}
                  </td>
                  <td className="py-2.5 px-2 text-end font-mono tabular-nums text-muted-foreground">
                    {m.cachedInputPrice !== undefined ? `$${m.cachedInputPrice.toFixed(3)}` : '—'}
                  </td>
                  <td className="py-2.5 px-2 text-end font-mono tabular-nums">
                    {m.verificationStatus === 'enterprise' ? 'Quote' : `$${m.outputPrice.toFixed(2)}`}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono text-[11px]">
                    {m.batchSupported && m.batchDiscountPercent
                      ? `−${m.batchDiscountPercent}%`
                      : '—'}
                  </td>
                  <td className="py-2.5 px-2 text-end font-mono text-muted-foreground">
                    {m.contextWindow ? `${Math.round(m.contextWindow / 1000)}K` : 'Unlisted'}
                  </td>
                  <td className="py-2.5 px-2 text-center">
                    <StatusBadge
                      status={m.verificationStatus}
                      labels={{
                        verified: t.common.verified,
                        unverified: t.common.unverified,
                        enterprise: t.common.enterprise,
                      }}
                    />
                  </td>
                  <td className="py-2.5 px-2">
                    <div className="flex items-center gap-2">
                      {m.sourceUrl ? (
                        <a
                          href={m.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#155DFB] hover:underline whitespace-nowrap"
                        >
                          <span className="font-mono text-[10px]">{m.verificationDate}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {m.verificationDate}
                        </span>
                      )}
                      {m.isCustom && (
                        <button
                          type="button"
                          onClick={() => removeCustomModel(m.id)}
                          aria-label={`Remove ${m.name}`}
                          className="text-rose-500 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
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
