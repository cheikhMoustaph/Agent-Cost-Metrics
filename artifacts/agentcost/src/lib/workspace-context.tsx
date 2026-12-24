/**
 * Central React Workspace Context for CM. Agent Cost Calculator.
 * Keeps all modules synchronized locally (zero backend required, localStorage-persisted).
 */
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AgencyInputs,
  AgentCostInputs,
  BudgetPlannerInputs,
  CurrencyCode,
  CURRENCIES,
  DEMO_SCENARIOS,
  DemoScenario,
  InfraInputs,
  ModelCostInputs,
  ModelPricingEntry,
  SavedCalculationRecord,
  SaasInputs,
  WorkflowInputs,
  defaultAgencyInputs,
  defaultAgentCostInputs,
  defaultBudgetPlannerInputs,
  defaultInfraInputs,
  defaultModelCostInputs,
  defaultSaasInputs,
  defaultWorkflowInputs,
  getAllModels,
  loadCustomModelsFromStorage,
  loadSavedScenarios,
  saveCustomModelsToStorage,
  saveScenarios,
} from '@/lib/finops';
import { LocaleCode, TranslationDict, getTranslation } from '@/lib/i18n';

export type ModuleId =
  | 'model'
  | 'compare'
  | 'optimizer'
  | 'agent'
  | 'rag'
  | 'workflow'
  | 'infra'
  | 'saas'
  | 'agency'
  | 'budget'
  | 'reports'
  | 'pricing';

export type ThemeMode = 'light' | 'dark';

interface WorkspaceContextValue {
  locale: LocaleCode;
  setLocale: (l: LocaleCode) => void;
  t: TranslationDict;
  theme: ThemeMode;
  setTheme: (t: ThemeMode) => void;
  toggleTheme: () => void;
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  customFxRate: number;
  setCustomFxRate: (rate: number) => void;

  activeModule: ModuleId;
  setActiveModule: (m: ModuleId) => void;
  activeScenarioId: string | null;
  activeScenarioName: string;
  loadDemoScenario: (scenario: DemoScenario, switchToRecommended?: boolean) => void;
  resetAllDefaults: () => void;

  customModels: ModelPricingEntry[];
  allModels: ModelPricingEntry[];
  addCustomModel: (model: ModelPricingEntry) => void;
  removeCustomModel: (id: string) => void;

  modelInputs: ModelCostInputs;
  setModelInputs: React.Dispatch<React.SetStateAction<ModelCostInputs>>;
  agentInputs: AgentCostInputs;
  setAgentInputs: React.Dispatch<React.SetStateAction<AgentCostInputs>>;
  workflowInputs: WorkflowInputs;
  setWorkflowInputs: React.Dispatch<React.SetStateAction<WorkflowInputs>>;
  infraInputs: InfraInputs;
  setInfraInputs: React.Dispatch<React.SetStateAction<InfraInputs>>;
  saasInputs: SaasInputs;
  setSaasInputs: React.Dispatch<React.SetStateAction<SaasInputs>>;
  agencyInputs: AgencyInputs;
  setAgencyInputs: React.Dispatch<React.SetStateAction<AgencyInputs>>;
  budgetInputs: BudgetPlannerInputs;
  setBudgetInputs: React.Dispatch<React.SetStateAction<BudgetPlannerInputs>>;

  savedScenarios: SavedCalculationRecord[];
  saveCurrentScenario: (name: string, monthlyUsd: number, yearlyUsd: number) => void;
  deleteSavedScenario: (id: string) => void;
  restoreSavedScenario: (record: SavedCalculationRecord) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>(() => {
    try {
      const saved = localStorage.getItem('cm_locale');
      if (saved === 'ar' || saved === 'fr' || saved === 'en') return saved;
    } catch {
      // ignore storage errors
    }
    return 'en';
  });

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('cm_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  const [currency, setCurrencyState] = useState<CurrencyCode>('USD');
  const [customFxRate, setCustomFxRate] = useState<number>(1);
  const [activeModule, setActiveModule] = useState<ModuleId>('model');
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [activeScenarioName, setActiveScenarioName] = useState<string>('Custom Estimate');

  const [customModels, setCustomModels] = useState<ModelPricingEntry[]>(() =>
    loadCustomModelsFromStorage<ModelPricingEntry>()
  );
  const [savedScenarios, setSavedScenarios] = useState<SavedCalculationRecord[]>(() =>
    loadSavedScenarios()
  );

  const [modelInputs, setModelInputs] = useState<ModelCostInputs>(defaultModelCostInputs);
  const [agentInputs, setAgentInputs] = useState<AgentCostInputs>(defaultAgentCostInputs);
  const [workflowInputs, setWorkflowInputs] = useState<WorkflowInputs>(defaultWorkflowInputs);
  const [infraInputs, setInfraInputs] = useState<InfraInputs>(defaultInfraInputs);
  const [saasInputs, setSaasInputs] = useState<SaasInputs>(defaultSaasInputs);
  const [agencyInputs, setAgencyInputs] = useState<AgencyInputs>(defaultAgencyInputs);
  const [budgetInputs, setBudgetInputs] = useState<BudgetPlannerInputs>(defaultBudgetPlannerInputs);

  const t = useMemo(() => getTranslation(locale), [locale]);
  const allModels = useMemo(() => getAllModels(customModels), [customModels]);

  // Apply lang/dir to document
  useEffect(() => {
    document.documentElement.setAttribute('lang', locale);
    document.documentElement.setAttribute('dir', t.dir);
    try {
      localStorage.setItem('cm_locale', locale);
    } catch {
      // ignore
    }
  }, [locale, t.dir]);

  // Apply light/dark theme class
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem('cm_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const setCurrency = (next: CurrencyCode) => {
    setCurrencyState(next);
    setCustomFxRate(CURRENCIES[next].defaultRateFromUsd);
  };

  const setLocale = (next: LocaleCode) => setLocaleState(next);
  const setTheme = (next: ThemeMode) => setThemeState(next);
  const toggleTheme = () => setThemeState(prev => (prev === 'dark' ? 'light' : 'dark'));

  const addCustomModel = (model: ModelPricingEntry) => {
    setCustomModels(prev => {
      const next = [model, ...prev.filter(m => m.id !== model.id)];
      saveCustomModelsToStorage(next);
      return next;
    });
  };

  const removeCustomModel = (id: string) => {
    setCustomModels(prev => {
      const next = prev.filter(m => m.id !== id);
      saveCustomModelsToStorage(next);
      return next;
    });
  };

  const loadDemoScenario = (scenario: DemoScenario, switchToRecommended = true) => {
    setModelInputs(structuredClone(scenario.model));
    setAgentInputs(structuredClone(scenario.agent));
    setWorkflowInputs(structuredClone(scenario.workflow));
    setInfraInputs(structuredClone(scenario.infra));
    setSaasInputs(structuredClone(scenario.saas));
    setAgencyInputs(structuredClone(scenario.agency));
    setBudgetInputs(structuredClone(scenario.budget));
    setActiveScenarioId(scenario.id);
    setActiveScenarioName(`${scenario.title} (Illustrative)`);
    if (switchToRecommended) {
      setActiveModule(scenario.recommendedModule);
    }
  };

  const resetAllDefaults = () => {
    setModelInputs(defaultModelCostInputs);
    setAgentInputs(defaultAgentCostInputs);
    setWorkflowInputs(defaultWorkflowInputs);
    setInfraInputs(defaultInfraInputs);
    setSaasInputs(defaultSaasInputs);
    setAgencyInputs(defaultAgencyInputs);
    setBudgetInputs(defaultBudgetPlannerInputs);
    setActiveScenarioId(null);
    setActiveScenarioName('Custom Estimate');
  };

  const saveCurrentScenario = (name: string, monthlyUsd: number, yearlyUsd: number) => {
    const cleanName = name.trim().slice(0, 120) || `Scenario ${new Date().toLocaleDateString()}`;
    const record: SavedCalculationRecord = {
      id: `sc-${Date.now()}`,
      name: cleanName,
      createdAt: new Date().toISOString(),
      currency,
      summaryMonthlyUsd: monthlyUsd,
      summaryYearlyUsd: yearlyUsd,
      activeModelId: modelInputs.modelId,
      snapshot: {
        modelInputs,
        agentInputs,
        workflowInputs,
        infraInputs,
        saasInputs,
        agencyInputs,
        budgetInputs,
      },
    };
    setSavedScenarios(prev => {
      const next = [record, ...prev];
      saveScenarios(next);
      return next;
    });
  };

  const deleteSavedScenario = (id: string) => {
    setSavedScenarios(prev => {
      const next = prev.filter(s => s.id !== id);
      saveScenarios(next);
      return next;
    });
  };

  const restoreSavedScenario = (record: SavedCalculationRecord) => {
    const snap = record.snapshot as Partial<{
      modelInputs: ModelCostInputs;
      agentInputs: AgentCostInputs;
      workflowInputs: WorkflowInputs;
      infraInputs: InfraInputs;
      saasInputs: SaasInputs;
      agencyInputs: AgencyInputs;
      budgetInputs: BudgetPlannerInputs;
    }>;
    if (snap.modelInputs) setModelInputs(snap.modelInputs);
    if (snap.agentInputs) setAgentInputs(snap.agentInputs);
    if (snap.workflowInputs) setWorkflowInputs(snap.workflowInputs);
    if (snap.infraInputs) setInfraInputs(snap.infraInputs);
    if (snap.saasInputs) setSaasInputs(snap.saasInputs);
    if (snap.agencyInputs) setAgencyInputs(snap.agencyInputs);
    if (snap.budgetInputs) setBudgetInputs(snap.budgetInputs);
    setActiveScenarioName(record.name);
    setActiveScenarioId(null);
    setActiveModule('model');
  };

  const value: WorkspaceContextValue = {
    locale,
    setLocale,
    t,
    theme,
    setTheme,
    toggleTheme,
    currency,
    setCurrency,
    customFxRate,
    setCustomFxRate,
    activeModule,
    setActiveModule,
    activeScenarioId,
    activeScenarioName,
    loadDemoScenario,
    resetAllDefaults,
    customModels,
    allModels,
    addCustomModel,
    removeCustomModel,
    modelInputs,
    setModelInputs,
    agentInputs,
    setAgentInputs,
    workflowInputs,
    setWorkflowInputs,
    infraInputs,
    setInfraInputs,
    saasInputs,
    setSaasInputs,
    agencyInputs,
    setAgencyInputs,
    budgetInputs,
    setBudgetInputs,
    savedScenarios,
    saveCurrentScenario,
    deleteSavedScenario,
    restoreSavedScenario,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}

export { DEMO_SCENARIOS };
