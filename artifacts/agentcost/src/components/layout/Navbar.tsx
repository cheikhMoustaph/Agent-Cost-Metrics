import { Globe, Moon, Sun, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useWorkspace } from '@/lib/workspace-context';
import { CURRENCIES, CurrencyCode } from '@/lib/finops';
import { LocaleCode } from '@/lib/i18n';

export function Navbar({
  onJumpToWorkspace,
  onJumpToDemos,
}: {
  onJumpToWorkspace: () => void;
  onJumpToDemos: () => void;
}) {
  const { locale, setLocale, t, theme, toggleTheme, currency, setCurrency, setActiveModule } =
    useWorkspace();
  const [mobileOpen, setMobileOpen] = useState(false);

  const openModule = (mod: 'pricing' | 'optimizer' | 'rag') => {
    setActiveModule(mod);
    onJumpToWorkspace();
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/90 backdrop-blur-md no-print">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Official CM. Logo (40px desktop, 32px mobile) */}
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex items-center gap-2.5 text-start hover:opacity-85 transition-opacity shrink-0"
          data-testid="nav-logo"
          aria-label="CM. Agent Cost Calculator Home"
        >
          <img
            src="/logo-cm.png?v=2.2"
            alt="CM. Agent Cost Calculator Logo"
            width={40}
            height={40}
            className="h-8 w-8 sm:h-10 sm:w-10 object-contain shrink-0"
          />
          <span className="hidden sm:flex flex-col leading-none">
            <span className="font-display font-semibold text-sm sm:text-[15px] text-foreground tracking-tight">
              Agent Cost Calculator
            </span>
            <span className="text-[10px] text-muted-foreground tracking-wide mt-0.5 hidden md:inline">
              {t.brand.tagline}
            </span>
          </span>
        </button>

        {/* Desktop nav */}
        <nav className="hidden lg:flex items-center gap-5 text-xs font-medium text-muted-foreground">
          <button
            onClick={onJumpToWorkspace}
            className="hover:text-foreground transition-colors"
            data-testid="nav-workspace"
          >
            {t.nav.calculator}
          </button>
          <button
            onClick={() => openModule('optimizer')}
            className="hover:text-foreground transition-colors"
            data-testid="nav-optimizer"
          >
            {locale === 'ar' ? 'مستشار النموذج' : locale === 'fr' ? 'Optimiseur IA' : 'Optimizer'}
          </button>
          <button
            onClick={() => openModule('rag')}
            className="hover:text-foreground transition-colors"
            data-testid="nav-rag"
          >
            RAG
          </button>
          <button
            onClick={onJumpToDemos}
            className="hover:text-foreground transition-colors"
            data-testid="nav-demos"
          >
            {t.nav.demos}
          </button>
          <button
            onClick={() => openModule('pricing')}
            className="hover:text-foreground transition-colors"
            data-testid="nav-pricing"
          >
            {t.nav.pricing}
          </button>
        </nav>

        {/* Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <label className="sr-only" htmlFor="cm-currency-select">
            {t.common.currency}
          </label>
          <select
            id="cm-currency-select"
            value={currency}
            onChange={e => setCurrency(e.target.value as CurrencyCode)}
            data-testid="select-currency"
            className="h-8 rounded-lg border border-border bg-card px-2 text-xs font-mono font-medium text-foreground focus:border-[#155DFB] focus:outline-none"
          >
            {(Object.keys(CURRENCIES) as CurrencyCode[]).map(code => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>

          <div className="relative flex items-center">
            <Globe className="w-3.5 h-3.5 text-muted-foreground pointer-events-none absolute start-2" />
            <label className="sr-only" htmlFor="cm-lang-select">
              {t.common.language}
            </label>
            <select
              id="cm-lang-select"
              value={locale}
              onChange={e => setLocale(e.target.value as LocaleCode)}
              data-testid="select-language"
              className="h-8 rounded-lg border border-border bg-card ps-7 pe-2 text-xs font-medium text-foreground focus:border-[#155DFB] focus:outline-none"
            >
              <option value="en">EN</option>
              <option value="ar">AR</option>
              <option value="fr">FR</option>
            </select>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t.common.lightMode : t.common.darkMode}
            data-testid="toggle-theme"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-muted transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(o => !o)}
            aria-label="Menu"
            className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-lg border border-border bg-card text-foreground"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-border bg-card px-4 py-3 flex flex-col gap-2 text-sm">
          <div className="flex items-center gap-2 pb-2 mb-1 border-b border-border/70">
            <img src="/logo-cm.png?v=2.2" alt="CM. Logo" width={28} height={28} className="h-7 w-7 object-contain" />
            <span className="font-display font-semibold text-sm text-foreground">CM. Agent Cost Calculator</span>
          </div>
          <button
            onClick={() => {
              onJumpToWorkspace();
              setMobileOpen(false);
            }}
            className="text-start py-1.5 font-medium text-foreground"
          >
            {t.nav.calculator}
          </button>
          <button
            onClick={() => openModule('optimizer')}
            className="text-start py-1.5 font-medium text-foreground"
          >
            {locale === 'ar' ? 'مستشار اختيار النموذج' : locale === 'fr' ? 'Optimiseur IA' : 'Smart Model Optimizer'}
          </button>
          <button
            onClick={() => openModule('rag')}
            className="text-start py-1.5 font-medium text-foreground"
          >
            {locale === 'ar' ? 'تكلفة RAG' : 'RAG Cost Calculator'}
          </button>
          <button
            onClick={() => {
              onJumpToDemos();
              setMobileOpen(false);
            }}
            className="text-start py-1.5 font-medium text-foreground"
          >
            {t.nav.demos}
          </button>
          <button
            onClick={() => openModule('pricing')}
            className="text-start py-1.5 font-medium text-foreground"
          >
            {t.nav.pricing}
          </button>
        </div>
      )}
    </header>
  );
}
