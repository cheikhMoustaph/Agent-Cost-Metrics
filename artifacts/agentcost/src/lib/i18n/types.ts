/**
 * CM. Agent Cost Calculator — Internationalization (EN default, AR RTL, FR)
 */

export type LocaleCode = 'en' | 'ar' | 'fr';

export interface TranslationDict {
  dir: 'ltr' | 'rtl';
  langName: string;
  intlLocale: string;
  brand: {
    short: string;
    name: string;
    tagline: string;
    byline: string;
  };
  nav: {
    calculator: string;
    modules: string;
    demos: string;
    pricing: string;
    methodology: string;
    openWorkspace: string;
  };
  hero: {
    badge: string;
    titleStart: string;
    titleAccent: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    trustLine: string;
    previewLabel: string;
    previewDisclaimer: string;
    whoTitle: string;
    whoItems: string[];
    whyTitle: string;
    whyPoints: Array<{ title: string; desc: string }>;
  };
  modules: {
    model: string;
    compare: string;
    agent: string;
    workflow: string;
    infra: string;
    saas: string;
    agency: string;
    budget: string;
    reports: string;
    pricing: string;
  };
  common: {
    monthly: string;
    yearly: string;
    daily: string;
    perRun: string;
    perTask: string;
    perCustomer: string;
    perUser: string;
    total: string;
    fixed: string;
    variable: string;
    verified: string;
    unverified: string;
    enterprise: string;
    custom: string;
    illustrativeBadge: string;
    estimateDisclaimer: string;
    exportCsv: string;
    exportExcel: string;
    printPdf: string;
    saveScenario: string;
    copySummary: string;
    copied: string;
    reset: string;
    enabled: string;
    disabled: string;
    addStep: string;
    delete: string;
    search: string;
    allProviders: string;
    lightMode: string;
    darkMode: string;
    language: string;
    currency: string;
    noResults: string;
    source: string;
    verifiedDate: string;
    contextLimit: string;
    batchDiscount: string;
    margin: string;
    markup: string;
    breakEven: string;
    unprofitable: string;
  };
  demos: {
    heading: string;
    subheading: string;
    load: string;
    active: string;
  };
  footer: {
    disclaimer: string;
    rights: string;
    localFirst: string;
  };
}
