import { useWorkspace } from '@/lib/workspace-context';
import { PRICING_REGISTRY_DATE } from '@/lib/finops';

export function Footer() {
  const { t } = useWorkspace();

  return (
    <footer className="border-t border-border bg-card/60 mt-14 no-print">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo-cm.png?v=2.2"
                alt="CM. Agent Cost Calculator"
                width={32}
                height={32}
                className="h-8 w-8 object-contain"
              />
              <span className="font-display font-semibold text-sm text-foreground">
                {t.footer.rights}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">{t.footer.localFirst}</p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span className="font-mono">
              {t.common.verifiedDate}: {PRICING_REGISTRY_DATE}
            </span>
            <a
              href="https://cheikhmoustaph.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors underline underline-offset-4"
            >
              cheikhmoustaph.com
            </a>
            <a
              href="https://github.com/cheikhMoustaph/Agent-Cost-Metrics"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors underline underline-offset-4"
            >
              GitHub Repository
            </a>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-border/70 text-[11px] text-muted-foreground leading-relaxed max-w-4xl">
          {t.footer.disclaimer}
        </div>
      </div>
    </footer>
  );
}
