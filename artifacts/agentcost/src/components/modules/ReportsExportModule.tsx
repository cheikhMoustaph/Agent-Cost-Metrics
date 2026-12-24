import { useState } from 'react';
import { Check, Copy, Download, FileSpreadsheet, Printer, Save, Trash2, RotateCcw } from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';
import {
  ExportReportPayload,
  PRICING_REGISTRY_DATE,
  calculateAgencyPricing,
  calculateAgentCosts,
  calculateBudgetPlan,
  calculateInfraCosts,
  calculateModelCosts,
  calculateSaasEconomics,
  calculateWorkflowCosts,
  exportAmount,
  formatMoney,
  formatPercent,
  generateCsvContent,
  generateExcelXmlContent,
  triggerFileDownload,
} from '@/lib/finops';
import { PanelCard } from '@/components/shared/FinOpsPrimitives';

export function ReportsExportModule() {
  const {
    t,
    currency,
    customFxRate,
    activeScenarioName,
    allModels,
    modelInputs,
    agentInputs,
    workflowInputs,
    infraInputs,
    saasInputs,
    agencyInputs,
    budgetInputs,
    savedScenarios,
    saveCurrentScenario,
    deleteSavedScenario,
    restoreSavedScenario,
  } = useWorkspace();

  const [scenarioLabel, setScenarioLabel] = useState('');
  const [copied, setCopied] = useState(false);

  const modelRes = calculateModelCosts(modelInputs, allModels);
  const agentRes = calculateAgentCosts(agentInputs, allModels);
  const workflowRes = calculateWorkflowCosts(workflowInputs, allModels);
  const infraRes = calculateInfraCosts(infraInputs);
  const saasRes = calculateSaasEconomics(saasInputs);
  const agencyRes = calculateAgencyPricing(agencyInputs);
  const budgetRes = calculateBudgetPlan(budgetInputs);

  const money = (usd: number | null) =>
    usd === null
      ? 'Quote Required'
      : formatMoney(usd, currency, { locale: t.intlLocale, customRate: customFxRate });

  const combinedMonthlyUsd =
    (modelRes.monthlyTotalCost ?? 0) +
    workflowRes.monthlyTotalCost +
    infraRes.monthlyTotal;

  const buildPayload = (): ExportReportPayload => ({
    title: 'Executive AI Cost & FinOps Report',
    scenarioName: activeScenarioName,
    currency,
    customFxRate,
    generatedAt: new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC',
    pricingDate: PRICING_REGISTRY_DATE,
    methodologyNote:
      'High-precision client-side FinOps calculation engine. Cached input tokens are subtracted from uncached input; reasoning tokens avoid double-counting when bundled in output; fixed monthly costs annualize ×12 while variable daily costs scale ×365. CSV/Excel outputs sanitize formula prefixes per OWASP CWE-1236.',
    assumptions: [
      `Selected Model: ${modelRes.model.name} (${modelRes.model.modelIdentifier}) — Source: ${modelRes.model.sourceUrl || 'Custom'}`,
      `Pricing Verification Date: ${modelRes.model.verificationDate} (${modelRes.model.verificationStatus})`,
      `Monthly Requests (Module A): ${Math.round(modelRes.monthlyRequests).toLocaleString('en-US')}`,
      `Batch API: ${modelInputs.useBatchPricing ? 'Enabled' : 'Disabled'} | Off-Peak %: ${modelInputs.offPeakTrafficPercent}%`,
      `Display Currency: ${currency}${currency !== 'USD' ? ` (illustrative rate 1 USD = ${customFxRate} ${currency})` : ''}`,
      'All values are estimates — NOT actual provider invoices.',
    ],
    rows: [
      { section: 'Model Cost (A)', metric: 'Monthly Total', value: modelRes.monthlyTotalCost !== null ? exportAmount(modelRes.monthlyTotalCost, currency, customFxRate) : 'Quote Required', unit: currency, notes: modelRes.model.name },
      { section: 'Model Cost (A)', metric: 'Annual Total', value: modelRes.yearlyCost !== null ? exportAmount(modelRes.yearlyCost, currency, customFxRate) : 'Quote Required', unit: currency },
      { section: 'Model Cost (A)', metric: 'Cost per Request', value: modelRes.costPerRequestTotal !== null ? exportAmount(modelRes.costPerRequestTotal, currency, customFxRate) : 'Quote Required', unit: currency },
      { section: 'AI Agent (C)', metric: 'Monthly Total', value: exportAmount(agentRes.monthlyTotalCost, currency, customFxRate), unit: currency, notes: `${agentInputs.agentCount} agents` },
      { section: 'AI Agent (C)', metric: 'Cost per Task', value: exportAmount(agentRes.costPerTask, currency, customFxRate), unit: currency },
      { section: 'AI Agent (C)', metric: 'Human Review Labor / Mo', value: exportAmount(agentRes.monthlyHumanReviewCost, currency, customFxRate), unit: currency },
      { section: 'Workflow (D)', metric: 'Monthly Total', value: exportAmount(workflowRes.monthlyTotalCost, currency, customFxRate), unit: currency, notes: `${workflowRes.monthlyRuns} runs/mo` },
      { section: 'Infrastructure (E)', metric: 'Monthly Total (incl. buffer)', value: exportAmount(infraRes.monthlyTotal, currency, customFxRate), unit: currency },
      { section: 'SaaS Economics (F)', metric: 'MRR', value: exportAmount(saasRes.totalMrr, currency, customFxRate), unit: currency },
      { section: 'SaaS Economics (F)', metric: 'Gross Margin %', value: saasRes.grossMarginPercent !== null ? Number(saasRes.grossMarginPercent.toFixed(2)) : 'N/A', unit: '%' },
      { section: 'SaaS Economics (F)', metric: 'Break-Even Customers', value: saasRes.breakEvenCustomers ?? 'Unprofitable', unit: 'customers' },
      { section: 'Agency Pricing (G)', metric: 'Suggested Setup Fee', value: exportAmount(agencyRes.setup.price, currency, customFxRate), unit: currency, notes: agencyInputs.strategy },
      { section: 'Agency Pricing (G)', metric: 'Suggested Monthly Retainer', value: exportAmount(agencyRes.monthlyRetainer.price, currency, customFxRate), unit: currency },
      { section: 'Budget Planner (H)', metric: 'Horizon Expected Total', value: exportAmount(budgetRes.annualExpected, currency, customFxRate), unit: currency, notes: `${budgetInputs.horizonMonths} months` },
      { section: 'Budget Planner (H)', metric: 'Horizon Worst Case', value: exportAmount(budgetRes.annualWorstCase, currency, customFxRate), unit: currency },
    ],
  });

  const handleExportCsv = () => {
    const csv = generateCsvContent(buildPayload());
    triggerFileDownload(
      `cm-agent-cost-report-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8;'
    );
  };

  const handleExportExcel = () => {
    const xml = generateExcelXmlContent(buildPayload());
    triggerFileDownload(
      `cm-agent-cost-report-${new Date().toISOString().slice(0, 10)}.xls`,
      xml,
      'application/vnd.ms-excel;charset=utf-8;'
    );
  };

  const handleCopySummary = async () => {
    const lines = [
      `CM. Agent Cost Calculator — ${activeScenarioName}`,
      `Currency: ${currency} | Pricing Date: ${PRICING_REGISTRY_DATE}`,
      `────────────────────────────────────────────`,
      `Model (${modelRes.model.name}): ${money(modelRes.monthlyTotalCost)}/mo (${money(modelRes.yearlyCost)}/yr)`,
      `AI Agent Stack: ${money(agentRes.monthlyTotalCost)}/mo (${money(agentRes.costPerTask)}/task)`,
      `Workflow Automation: ${money(workflowRes.monthlyTotalCost)}/mo`,
      `Infrastructure (incl. buffer): ${money(infraRes.monthlyTotal)}/mo`,
      `SaaS MRR / Gross Margin: ${money(saasRes.totalMrr)} / ${formatPercent(saasRes.grossMarginPercent)}`,
      `Agency Setup / Retainer: ${money(agencyRes.setup.price)} / ${money(agencyRes.monthlyRetainer.price)}/mo`,
      `Budget Expected (${budgetInputs.horizonMonths}m): ${money(budgetRes.annualExpected)}`,
      `────────────────────────────────────────────`,
      `Disclaimer: Estimates only — verify with official provider invoices.`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveCurrentScenario(scenarioLabel || activeScenarioName, combinedMonthlyUsd, combinedMonthlyUsd * 12);
    setScenarioLabel('');
  };

  return (
    <div className="space-y-6">
      <PanelCard
        title="Export Audit-Ready Reports"
        description="Includes pricing verification dates, official sources, assumptions, currency disclaimer, and formula methodology."
      >
        <div className="flex flex-wrap gap-3 no-print">
          <button
            type="button"
            onClick={handleExportCsv}
            data-testid="button-export-csv"
            className="inline-flex items-center gap-2 rounded-lg bg-[#121929] dark:bg-[#155DFB] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            <Download className="w-4 h-4" />
            {t.common.exportCsv}
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            data-testid="button-export-excel"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            {t.common.exportExcel}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            data-testid="button-export-pdf"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
          >
            <Printer className="w-4 h-4 text-[#155DFB]" />
            {t.common.printPdf}
          </button>
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            {copied ? t.common.copied : t.common.copySummary}
          </button>
        </div>

        {/* Printable Executive Summary */}
        <div className="mt-6 rounded-xl border border-border bg-background p-5 print-break-inside-avoid">
          <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-border">
            <div className="flex items-center gap-3">
              <img
                src="/logo-cm.png?v=2.2"
                alt="CM. Agent Cost Calculator"
                width={36}
                height={36}
                className="h-9 w-9 object-contain shrink-0"
              />
              <div>
                <h4 className="font-display text-base font-bold text-foreground">
                  CM. Agent Cost Calculator — Executive Summary
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Scenario: {activeScenarioName} · Currency: {currency} · Registry Verified:{' '}
                  {PRICING_REGISTRY_DATE}
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              Estimates ≠ Invoices
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 py-4 text-xs">
            <div>
              <p className="text-muted-foreground">Module A · Model ({modelRes.model.name})</p>
              <p className="font-mono font-semibold text-base text-foreground mt-0.5">
                {money(modelRes.monthlyTotalCost)}/mo
              </p>
              <p className="text-[11px] text-muted-foreground">{money(modelRes.yearlyCost)}/yr</p>
            </div>
            <div>
              <p className="text-muted-foreground">Module C · AI Agent Stack</p>
              <p className="font-mono font-semibold text-base text-foreground mt-0.5">
                {money(agentRes.monthlyTotalCost)}/mo
              </p>
              <p className="text-[11px] text-muted-foreground">{money(agentRes.costPerTask)}/task</p>
            </div>
            <div>
              <p className="text-muted-foreground">Module D · Automation Workflows</p>
              <p className="font-mono font-semibold text-base text-foreground mt-0.5">
                {money(workflowRes.monthlyTotalCost)}/mo
              </p>
              <p className="text-[11px] text-muted-foreground">{workflowRes.monthlyRuns} runs/mo</p>
            </div>
            <div>
              <p className="text-muted-foreground">Module E · Infrastructure</p>
              <p className="font-mono font-semibold text-base text-foreground mt-0.5">
                {money(infraRes.monthlyTotal)}/mo
              </p>
              <p className="text-[11px] text-muted-foreground">Incl. {infraInputs.contingencyPercent}% buffer</p>
            </div>
            <div>
              <p className="text-muted-foreground">Module F · SaaS Gross Margin</p>
              <p className="font-mono font-semibold text-base text-foreground mt-0.5">
                {formatPercent(saasRes.grossMarginPercent)}
              </p>
              <p className="text-[11px] text-muted-foreground">MRR {money(saasRes.totalMrr)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Module G · Agency Setup / Retainer</p>
              <p className="font-mono font-semibold text-base text-foreground mt-0.5">
                {money(agencyRes.setup.price)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                + {money(agencyRes.monthlyRetainer.price)}/mo
              </p>
            </div>
          </div>

          <p className="text-[10px] text-muted-foreground border-t border-border/70 pt-3 leading-relaxed">
            {t.common.estimateDisclaimer}
          </p>
        </div>
      </PanelCard>

      {/* Save / Load local scenarios */}
      <PanelCard
        title="Saved Local Scenarios"
        description="Snapshots are stored strictly in your browser's localStorage — nothing leaves your device."
        className="no-print"
      >
        <form onSubmit={handleSave} className="flex flex-col sm:flex-row gap-2.5 mb-5">
          <input
            type="text"
            value={scenarioLabel}
            onChange={e => setScenarioLabel(e.target.value)}
            placeholder="e.g. Client Retail Bot Q1 Baseline"
            className="flex-1 h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#121929] dark:bg-[#155DFB] px-4 h-9 text-xs font-semibold text-white hover:opacity-90"
          >
            <Save className="w-3.5 h-3.5" />
            {t.common.saveScenario}
          </button>
        </form>

        {savedScenarios.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">
            No saved scenarios yet. Save your current workspace to compare revisions later.
          </p>
        ) : (
          <div className="divide-y divide-border/60">
            {savedScenarios.map(rec => (
              <div
                key={rec.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-foreground">{rec.name}</p>
                  <p className="text-[11px] text-muted-foreground font-mono">
                    {rec.createdAt.slice(0, 10)} · A+D+E: {money(rec.summaryMonthlyUsd)}/mo
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => restoreSavedScenario(rec)}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:bg-muted"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Load
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSavedScenario(rec.id)}
                    aria-label={t.common.delete}
                    className="text-rose-500 hover:text-rose-600 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </PanelCard>
    </div>
  );
}
