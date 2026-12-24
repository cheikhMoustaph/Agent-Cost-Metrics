import { Info, Check } from 'lucide-react';
import { DEMO_SCENARIOS, useWorkspace } from '@/lib/workspace-context';

export function DemoScenariosBar() {
  const { t, activeScenarioId, loadDemoScenario } = useWorkspace();

  return (
    <section
      id="demo-scenarios"
      className="mx-auto max-w-7xl px-4 sm:px-6 pt-10 pb-4 scroll-mt-20 no-print"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-base sm:text-lg font-semibold text-foreground">
              {t.demos.heading}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide">
              <Info className="w-3 h-3" />
              {t.common.illustrativeBadge}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{t.demos.subheading}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {DEMO_SCENARIOS.map(scenario => {
          const isActive = activeScenarioId === scenario.id;
          return (
            <button
              key={scenario.id}
              type="button"
              onClick={() => loadDemoScenario(scenario, true)}
              data-testid={`demo-${scenario.id}`}
              className={`text-start rounded-xl border p-3.5 transition-all ${
                isActive
                  ? 'border-[#155DFB] bg-[#155DFB]/5 ring-1 ring-[#155DFB]/30'
                  : 'border-border bg-card hover:border-[#155DFB]/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6160FF] dark:text-[#A5B4FC]">
                  {scenario.category}
                </span>
                {isActive && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <Check className="w-3 h-3" />
                    {t.demos.active}
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-foreground">{scenario.title}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                {scenario.subtitle}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
