/**
 * CM. Agent Cost Calculator — Module I: Safe Exports & Local Persistence
 *
 * Security protections:
 * - CSV formula-injection neutralization (OWASP CWE-1236): prefixes any cell
 *   starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote `'`.
 * - XML escaping for Excel-compatible SpreadsheetML (`.xls`) exports (zero CVE deps!).
 * - UTF-8 BOM included so Arabic / French diacritics open correctly in Microsoft Excel.
 * - Includes assumptions, currency, FX disclaimer, pricing verification date, and methodology.
 */

import { CurrencyCode, CURRENCIES, convertFromUsd } from './currency';
import { PRICING_REGISTRY_DATE } from './pricing';

export interface ExportRow {
  section: string;
  metric: string;
  value: string | number;
  unit?: string;
  notes?: string;
}

export interface ExportReportPayload {
  title: string;
  scenarioName: string;
  currency: CurrencyCode;
  customFxRate?: number;
  generatedAt: string;
  pricingDate: string;
  methodologyNote: string;
  assumptions: string[];
  rows: ExportRow[];
}

/**
 * Neutralizes CSV formula injection (OWASP CWE-1236).
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  // Protect spreadsheet formulas only for string values starting with dangerous characters
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return /[",\n\r]/.test(escaped) ? `"${escaped}"` : escaped;
}

/**
 * Escapes text for XML SpreadsheetML output.
 */
export function escapeXml(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateCsvContent(report: ExportReportPayload): string {
  const lines: string[] = [];
  const fxNote =
    report.currency === 'USD'
      ? 'USD (base official billing currency)'
      : `${report.currency} (illustrative rate: 1 USD = ${report.customFxRate ?? CURRENCIES[report.currency].defaultRateFromUsd} ${report.currency})`;

  lines.push(['CM. Agent Cost Calculator — Report', report.title].map(sanitizeCsvCell).join(','));
  lines.push(['Scenario', report.scenarioName].map(sanitizeCsvCell).join(','));
  lines.push(['Generated At', report.generatedAt].map(sanitizeCsvCell).join(','));
  lines.push(['Pricing Registry Date', report.pricingDate || PRICING_REGISTRY_DATE].map(sanitizeCsvCell).join(','));
  lines.push(['Currency', fxNote].map(sanitizeCsvCell).join(','));
  lines.push(['Methodology', report.methodologyNote].map(sanitizeCsvCell).join(','));
  lines.push(['Disclaimer', 'Estimates only — verify with official provider pricing and invoices before committing budget.'].map(sanitizeCsvCell).join(','));
  lines.push('');

  lines.push(['Assumptions'].map(sanitizeCsvCell).join(','));
  report.assumptions.forEach(a => lines.push(sanitizeCsvCell(a)));
  lines.push('');

  lines.push(['Section', 'Metric', 'Value', 'Unit', 'Notes'].map(sanitizeCsvCell).join(','));
  report.rows.forEach(row => {
    lines.push(
      [row.section, row.metric, row.value, row.unit ?? '', row.notes ?? '']
        .map(sanitizeCsvCell)
        .join(',')
    );
  });

  // Prefix UTF-8 BOM for proper Arabic/French rendering in Excel
  return '\uFEFF' + lines.join('\r\n');
}

/**
 * Generates an Excel-compatible SpreadsheetML 2003 XML workbook (`.xls`)
 * with two sheets: Summary & Methodology. Requires zero external vulnerable libraries.
 */
export function generateExcelXmlContent(report: ExportReportPayload): string {
  const summaryRows = report.rows
    .map(
      row => `<Row>
        <Cell><Data ss:Type="String">${escapeXml(row.section)}</Data></Cell>
        <Cell><Data ss:Type="String">${escapeXml(row.metric)}</Data></Cell>
        <Cell><Data ss:Type="${typeof row.value === 'number' && Number.isFinite(row.value) ? 'Number' : 'String'}">${escapeXml(row.value)}</Data></Cell>
        <Cell><Data ss:Type="String">${escapeXml(row.unit ?? '')}</Data></Cell>
        <Cell><Data ss:Type="String">${escapeXml(row.notes ?? '')}</Data></Cell>
      </Row>`
    )
    .join('\n');

  const assumptionRows = report.assumptions
    .map(
      a => `<Row><Cell><Data ss:Type="String">${escapeXml(a)}</Data></Cell></Row>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Header">
   <Font ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#121929" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="Title">
   <Font ss:Bold="1" ss:Size="14" ss:Color="#121929"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Cost Estimate">
  <Table>
   <Column ss:Width="150"/>
   <Column ss:Width="240"/>
   <Column ss:Width="130"/>
   <Column ss:Width="100"/>
   <Column ss:Width="280"/>
   <Row><Cell ss:StyleID="Title"><Data ss:Type="String">${escapeXml(`CM. Agent Cost Calculator — ${report.title}`)}</Data></Cell></Row>
   <Row><Cell><Data ss:Type="String">Scenario</Data></Cell><Cell><Data ss:Type="String">${escapeXml(report.scenarioName)}</Data></Cell></Row>
   <Row><Cell><Data ss:Type="String">Currency</Data></Cell><Cell><Data ss:Type="String">${escapeXml(report.currency)}</Data></Cell></Row>
   <Row><Cell><Data ss:Type="String">Pricing Date</Data></Cell><Cell><Data ss:Type="String">${escapeXml(report.pricingDate)}</Data></Cell></Row>
   <Row><Cell><Data ss:Type="String">Generated At</Data></Cell><Cell><Data ss:Type="String">${escapeXml(report.generatedAt)}</Data></Cell></Row>
   <Row/>
   <Row>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Section</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Metric</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Value</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Unit</Data></Cell>
    <Cell ss:StyleID="Header"><Data ss:Type="String">Notes</Data></Cell>
   </Row>
   ${summaryRows}
  </Table>
 </Worksheet>
 <Worksheet ss:Name="Assumptions &amp; Methodology">
  <Table>
   <Column ss:Width="640"/>
   <Row><Cell ss:StyleID="Title"><Data ss:Type="String">Methodology &amp; Assumptions</Data></Cell></Row>
   <Row><Cell><Data ss:Type="String">${escapeXml(report.methodologyNote)}</Data></Cell></Row>
   <Row><Cell><Data ss:Type="String">Notice: All figures are estimates, NOT actual provider invoices.</Data></Cell></Row>
   <Row/>
   <Row><Cell ss:StyleID="Header"><Data ss:Type="String">Assumptions</Data></Cell></Row>
   ${assumptionRows}
  </Table>
 </Worksheet>
</Workbook>`;
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 120);
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = safeName;
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Convert USD numeric value cleanly for export columns */
export function exportAmount(usdValue: number, currency: CurrencyCode, customRate?: number): number {
  const converted = convertFromUsd(usdValue, currency, customRate);
  return Math.round(converted * 10000) / 10000;
}

// ── Saved Scenarios in localStorage ──────────────────────────────────────
const SAVED_SCENARIOS_KEY = 'cm_agent_cost_saved_scenarios_v2';
const CUSTOM_MODELS_KEY = 'cm_agent_cost_custom_models_v2';

export interface SavedCalculationRecord {
  id: string;
  name: string;
  createdAt: string;
  currency: CurrencyCode;
  summaryMonthlyUsd: number;
  summaryYearlyUsd: number;
  activeModelId: string;
  snapshot: Record<string, unknown>;
}

export function loadSavedScenarios(): SavedCalculationRecord[] {
  try {
    const raw = localStorage.getItem(SAVED_SCENARIOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveScenarios(records: SavedCalculationRecord[]): boolean {
  try {
    localStorage.setItem(SAVED_SCENARIOS_KEY, JSON.stringify(records.slice(0, 50)));
    return true;
  } catch {
    return false;
  }
}

export function loadCustomModelsFromStorage<T>(): T[] {
  try {
    const raw = localStorage.getItem(CUSTOM_MODELS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomModelsToStorage<T>(models: T[]): boolean {
  try {
    localStorage.setItem(CUSTOM_MODELS_KEY, JSON.stringify(models.slice(0, 100)));
    return true;
  } catch {
    return false;
  }
}
