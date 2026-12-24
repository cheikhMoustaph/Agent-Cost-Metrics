import { ArrowRight, CheckCircle2, Layers, ShieldCheck, BarChart3 } from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';
import { calculateModelCosts, formatMoney } from '@/lib/finops';

export function LandingHero({
  onLaunchWorkspace,
  onExploreDemos,
}: {
  onLaunchWorkspace: () => void;
  onExploreDemos: () => void;
}) {
  const { t, modelInputs, setModelInputs, allModels, currency, customFxRate } = useWorkspace();
  const previewResult = calculateModelCosts(modelInputs, allModels);

  const modulesOverview = [
    { key: 'model', label: t.modules.model, desc: 'Tokens, caching, reasoning, batch' },
    { key: 'compare', label: t.modules.compare, desc: 'OpenAI, Anthropic, Google, xAI, DeepSeek, Mistral' },
    { key: 'agent', label: t.modules.agent, desc: 'Loops, retries, context growth, review' },
    { key: 'workflow', label: t.modules.workflow, desc: 'n8n, Make, Zapier, Python, APIs' },
    { key: 'infra', label: t.modules.infra, desc: 'Hosting, DB, vector DB, egress' },
    { key: 'saas', label: t.modules.saas, desc: 'Margins, ARPU, break-even count' },
    { key: 'agency', label: t.modules.agency, desc: 'Setup quote, retainer, margin vs markup' },
    { key: 'budget', label: t.modules.budget, desc: '12-month growth & sensitivity' },
  ] as const;

  return (
    <section className="relative border-b border-border cm-subtle-grid no-print">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-semibold text-[#155DFB] dark:text-[#60A5FA] uppercase tracking-wider">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              {t.hero.badge}
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-foreground leading-[1.12]">
              {t.hero.titleStart}{' '}
              <span className="text-[#155DFB] dark:text-[#60A5FA]">{t.hero.titleAccent}</span>
            </h1>

            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl leading-relaxed">
              {t.hero.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onLaunchWorkspace}
                data-testid="button-launch-workspace"
                className="inline-flex items-center gap-2 rounded-lg bg-[#121929] dark:bg-[#155DFB] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
              >
                {t.hero.primaryCta}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={onExploreDemos}
                data-testid="button-explore-demos"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted transition-colors"
              >
                {t.hero.secondaryCta}
              </button>
            </div>

            <p className="text-xs text-muted-foreground flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" />
              <span>{t.hero.trustLine}</span>
            </p>

            {/* Audience tags */}
            <div className="pt-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                {t.hero.whoTitle}
              </p>
              <div className="flex flex-wrap gap-2">
                {t.hero.whoItems.map(item => (
                  <span
                    key={item}
                    className="rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Interactive Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-border bg-[#121929] text-white p-5 sm:p-6 shadow-xl">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                    {t.hero.previewLabel}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">{previewResult.model.name}</p>
                </div>
                <span className="rounded-md bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 uppercase">
                  {previewResult.model.verificationStatus}
                </span>
              </div>

              <div className="py-5 grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[11px] text-slate-400 uppercase tracking-wide">
                    {t.common.monthly}
                  </p>
                  <p
                    className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums mt-1"
                    data-testid="hero-preview-monthly"
                  >
                    {previewResult.monthlyTotalCost !== null
                      ? formatMoney(previewResult.monthlyTotalCost, currency, {
                          locale: t.intlLocale,
                          customRate: customFxRate,
                        })
                      : 'Quote Required'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400 uppercase tracking-wide">
                    {t.common.yearly}
                  </p>
                  <p className="font-mono text-xl sm:text-2xl font-medium text-slate-200 tabular-nums mt-1">
                    {previewResult.yearlyCost !== null
                      ? formatMoney(previewResult.yearlyCost, currency, {
                          locale: t.intlLocale,
                          customRate: customFxRate,
                        })
                      : 'Quote Required'}
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-white/10">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-300">Model</span>
                    <span className="font-mono text-slate-400">
                      {previewResult.appliedRates
                        ? `$${previewResult.appliedRates.inputPrice.toFixed(2)} / $${previewResult.appliedRates.outputPrice.toFixed(2)} per 1M`
                        : 'Quote Required'}
                    </span>
                  </div>
                  <select
                    aria-label="Preview model"
                    value={modelInputs.modelId}
                    onChange={e =>
                      setModelInputs(prev => ({ ...prev, modelId: e.target.value }))
                    }
                    className="w-full h-9 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-mono text-white focus:border-[#155DFB] focus:outline-none"
                  >
                    {allModels
                      .filter(m => m.verificationStatus !== 'enterprise')
                      .map(m => (
                        <option key={m.id} value={m.id} className="bg-[#121929] text-white">
                          {m.providerLabel} · {m.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-300">Requests / Month</span>
                    <span className="font-mono text-white tabular-nums">
                      {Math.round(previewResult.monthlyRequests).toLocaleString('en-US')}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1000}
                    max={200000}
                    step={1000}
                    value={Math.min(200000, Math.max(1000, Math.round(previewResult.monthlyRequests)))}
                    onChange={e => {
                      const val = Number(e.target.value);
                      setModelInputs(prev => ({
                        ...prev,
                        volumeMode: 'monthly',
                        monthlyRequests: val,
                        requestsPerDay: val / 30,
                      }));
                    }}
                    className="w-full accent-[#155DFB]"
                  />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  {t.common.perRun}:{' '}
                  <strong className="font-mono text-white">
                    {previewResult.costPerRequestTotal !== null
                      ? formatMoney(previewResult.costPerRequestTotal, currency, {
                          locale: t.intlLocale,
                          customRate: customFxRate,
                        })
                      : 'Quote Required'}
                  </strong>
                </span>
                <span className="font-mono">{previewResult.model.verificationDate}</span>
              </div>
              <p className="text-[10px] text-slate-400/80 mt-2">{t.hero.previewDisclaimer}</p>
            </div>
          </div>
        </div>

        {/* Why section + Compact Modules Grid */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-4">
          {t.hero.whyPoints.map((pt, idx) => {
            const Icon = idx === 0 ? Layers : idx === 1 ? CheckCircle2 : BarChart3;
            return (
              <div
                key={pt.title}
                className="rounded-xl border border-border bg-card p-5"
              >
                <Icon className="w-5 h-5 text-[#155DFB] mb-2.5" />
                <h2 className="text-sm font-semibold text-foreground">{pt.title}</h2>
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{pt.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {modulesOverview.map(m => (
            <div
              key={m.key}
              className="rounded-lg border border-border bg-card/80 px-3 py-2.5"
            >
              <p className="text-xs font-semibold text-foreground">{m.label}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{m.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
