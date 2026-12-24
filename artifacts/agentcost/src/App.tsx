import { useRef } from 'react';
import {
  Bot,
  Briefcase,
  Calculator,
  Database,
  FileDown,
  GitCompare,
  Layers,
  RotateCcw,
  Server,
  Sparkles,
  TrendingUp,
  Workflow,
  PieChart,
} from 'lucide-react';
import { WorkspaceProvider, ModuleId, useWorkspace } from '@/lib/workspace-context';
import { Navbar } from '@/components/layout/Navbar';
import { LandingHero } from '@/components/LandingHero';
import { DemoScenariosBar } from '@/components/DemoScenariosBar';
import { Footer } from '@/components/Footer';
import { CommercialCta } from '@/components/shared/CommercialCta';
import { ModelCalculatorModule } from '@/components/modules/ModelCalculatorModule';
import { ModelComparisonModule } from '@/components/modules/ModelComparisonModule';
import { OptimizerModule } from '@/components/modules/OptimizerModule';
import { AgentCalculatorModule } from '@/components/modules/AgentCalculatorModule';
import { RagCalculatorModule } from '@/components/modules/RagCalculatorModule';
import { WorkflowCalculatorModule } from '@/components/modules/WorkflowCalculatorModule';
import { InfraCalculatorModule } from '@/components/modules/InfraCalculatorModule';
import { SaasEconomicsModule } from '@/components/modules/SaasEconomicsModule';
import { AgencyPricingModule } from '@/components/modules/AgencyPricingModule';
import { BudgetPlannerModule } from '@/components/modules/BudgetPlannerModule';
import { ReportsExportModule } from '@/components/modules/ReportsExportModule';
import { PricingRegistryModule } from '@/components/modules/PricingRegistryModule';

function PlatformShell() {
  const { t, locale, activeModule, setActiveModule, activeScenarioName, resetAllDefaults } = useWorkspace();
  const workspaceRef = useRef<HTMLDivElement>(null);

  const jumpToWorkspace = () => {
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const jumpToDemos = () => {
    document.getElementById('demo-scenarios')?.scrollIntoView({ behavior: 'smooth' });
  };

  const tabs: Array<{ id: ModuleId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'model', label: t.modules.model, icon: Calculator },
    { id: 'compare', label: t.modules.compare, icon: GitCompare },
    { id: 'optimizer', label: locale === 'ar' ? 'مستشار النموذج' : locale === 'fr' ? 'Optimiseur IA' : 'Optimizer', icon: Sparkles },
    { id: 'agent', label: t.modules.agent, icon: Bot },
    { id: 'rag', label: locale === 'ar' ? 'تكلفة RAG' : 'RAG Cost', icon: Layers },
    { id: 'workflow', label: t.modules.workflow, icon: Workflow },
    { id: 'infra', label: t.modules.infra, icon: Server },
    { id: 'saas', label: t.modules.saas, icon: PieChart },
    { id: 'agency', label: t.modules.agency, icon: Briefcase },
    { id: 'budget', label: t.modules.budget, icon: TrendingUp },
    { id: 'reports', label: t.modules.reports, icon: FileDown },
    { id: 'pricing', label: t.modules.pricing, icon: Database },
  ];

  const renderModule = () => {
    switch (activeModule) {
      case 'model':
        return <ModelCalculatorModule />;
      case 'compare':
        return <ModelComparisonModule />;
      case 'optimizer':
        return <OptimizerModule />;
      case 'agent':
        return <AgentCalculatorModule />;
      case 'rag':
        return <RagCalculatorModule />;
      case 'workflow':
        return <WorkflowCalculatorModule />;
      case 'infra':
        return <InfraCalculatorModule />;
      case 'saas':
        return <SaasEconomicsModule />;
      case 'agency':
        return <AgencyPricingModule />;
      case 'budget':
        return <BudgetPlannerModule />;
      case 'reports':
        return <ReportsExportModule />;
      case 'pricing':
        return <PricingRegistryModule />;
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
      <Navbar onJumpToWorkspace={jumpToWorkspace} onJumpToDemos={jumpToDemos} />

      <main className="flex-1">
        <LandingHero onLaunchWorkspace={jumpToWorkspace} onExploreDemos={jumpToDemos} />
        <DemoScenariosBar />

        <div
          id="finops-workspace"
          ref={workspaceRef}
          className="mx-auto max-w-7xl px-4 sm:px-6 pt-8 pb-10 scroll-mt-20"
        >
          {/* Workspace Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 no-print">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-foreground tracking-tight">
                {t.brand.name}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Active baseline: <span className="font-medium text-foreground">{activeScenarioName}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={resetAllDefaults}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.common.reset}
            </button>
          </div>

          {/* Module Tabs — clean wrap on desktop, scrollable on narrow mobile */}
          <div
            role="tablist"
            aria-label="FinOps Modules"
            className="flex flex-nowrap sm:flex-wrap gap-1 overflow-x-auto pb-2.5 mb-6 border-b border-border no-print"
          >
            {tabs.map(tab => {
              const Icon = tab.icon;
              const isActive = activeModule === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  data-testid={`tab-${tab.id}`}
                  onClick={() => setActiveModule(tab.id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors shrink-0 ${
                    isActive
                      ? 'bg-[#121929] dark:bg-[#155DFB] text-white'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Active Module Panel */}
          {renderModule()}

          {/* Contextual Commercial CTA (zero private data in URL) */}
          <CommercialCta />
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <WorkspaceProvider>
      <PlatformShell />
    </WorkspaceProvider>
  );
}
