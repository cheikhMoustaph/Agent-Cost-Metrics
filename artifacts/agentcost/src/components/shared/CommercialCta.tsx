import { ArrowUpRight } from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';

/**
 * Phase 11 — Commercial CTA Integration
 * Links strictly to verified https://cheikhmoustaph.com with ZERO private calculation data in URLs.
 */
export function CommercialCta() {
  const { locale } = useWorkspace();

  const copy =
    locale === 'ar'
      ? {
          title: 'هل تريد تحويل هذه التقديرات إلى نظام ذكاء اصطناعي يعمل داخل شركتك؟',
          button: 'اطلب بناء نظامك الذكي',
          note: 'استشارة وتصميم هندسي عبر CM. — Cheikh Moustaph. لا يتم إرسال أي أرقام أو بيانات من حاسبتك عبر الرابط.',
        }
      : locale === 'fr'
      ? {
          title: 'Transformez votre estimation en solution IA opérationnelle.',
          button: 'Planifier votre solution IA',
          note: 'Accompagnement par CM. — Cheikh Moustaph. Aucune donnée de calcul n’est transmise dans l’URL.',
        }
      : {
          title: 'Turn your AI cost estimate into a working solution.',
          button: 'Build Your AI System',
          note: 'Architecture & implementation with CM. — Cheikh Moustaph. Zero calculation data is passed in the URL.',
        };

  return (
    <section
      className="mt-8 rounded-2xl border border-[#155DFB]/25 bg-[#121929] text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 no-print"
      data-testid="commercial-cta"
    >
      <div className="space-y-2 max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#06B6D4]">
          CM. — Cheikh Moustaph
        </p>
        <h3 className="font-display text-lg sm:text-xl font-bold leading-snug">
          {copy.title}
        </h3>
        <p className="text-xs text-slate-300 leading-relaxed">{copy.note}</p>
      </div>
      <a
        href="https://cheikhmoustaph.com"
        target="_blank"
        rel="noopener noreferrer"
        data-testid="commercial-cta-link"
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#155DFB] hover:bg-[#124ED8] px-5 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors shrink-0"
      >
        {copy.button}
        <ArrowUpRight className="w-4 h-4" />
      </a>
    </section>
  );
}
