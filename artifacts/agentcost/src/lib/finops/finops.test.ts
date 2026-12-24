/**
 * CM. Agent Cost Calculator — Comprehensive Financial Engine Verification Suite
 *
 * Tests EVERY module against independently hand-computed expected values,
 * verifying:
 * - Zero double-counting of cached & reasoning tokens
 * - Long-context threshold switching
 * - Batch API discounts & DeepSeek off-peak blending
 * - Fixed (×12) vs Variable (×365/30) annualization
 * - Agent context accumulation arithmetic series & retries
 * - Multi-step workflow step accounting
 * - Infrastructure contingency math
 * - SaaS unit economics, zero denominators, negative contribution margin
 * - Agency Margin vs Markup distinction (50% margin = 2×, 50% markup = 1.5×)
 * - Budget planner growth curves & threshold breach detection
 * - CSV formula-injection neutralization (CWE-1236) & XML escaping
 * - Legacy URL alias mapping & NaN/Infinity rejection
 */

import { describe, expect, it } from 'vitest';
import {
  OFFICIAL_MODELS,
  buildCustomModelEntry,
  calculateAgencyPricing,
  calculateAgentCosts,
  calculateBudgetPlan,
  calculateInfraCosts,
  calculateLegacyCosts,
  calculateModelCosts,
  calculateSaasEconomics,
  calculateWorkflowCosts,
  compareModels,
  customModelSchema,
  defaultInfraInputs,
  escapeXml,
  findModel,
  formatMoney,
  generateCsvContent,
  generateExcelXmlContent,
  preciseSum,
  safeDivide,
  sanitizeCsvCell,
  tokenCost,
} from './index';

describe('Decimal & Precision Helpers', () => {
  it('computes token cost accurately without IEEE drift', () => {
    expect(tokenCost(1_000_000, 2.5)).toBeCloseTo(2.5, 10);
    expect(tokenCost(125_000, 0.1)).toBeCloseTo(0.0125, 10);
    expect(tokenCost(0, 10)).toBe(0);
    expect(tokenCost(-5000, 10)).toBe(0);
  });

  it('guards against division by zero and non-finite inputs', () => {
    expect(safeDivide(100, 0)).toBe(0);
    expect(safeDivide(100, 0, -1)).toBe(-1);
    expect(safeDivide(Infinity, 2)).toBe(0);
    expect(safeDivide(NaN, 5)).toBe(0);
  });

  it('uses Kahan summation to avoid float accumulation drift', () => {
    expect(preciseSum([0.1, 0.2, 0.3])).toBeCloseTo(0.6, 12);
    expect(preciseSum(Array(100).fill(0.01))).toBeCloseTo(1.0, 12);
  });
});

describe('Module A — AI Model Cost Calculator', () => {
  it('matches hand-computed GPT-6.2 Sol workload with cached tokens (zero double-counting)', () => {
    // GPT-6.2 Sol: $2.00/M input, $0.10/M cached, $10.00/M output
    // 10,000 req/month; 3,000 total input (1,000 cached => 2,000 uncached); 500 output
    // Per request:
    //   uncached = 2000 / 1M * 2.00 = $0.0040
    //   cached   = 1000 / 1M * 0.10 = $0.0001
    //   output   =  500 / 1M * 10.00 = $0.0050
    //   total/req = $0.0091
    // Monthly (10,000 req): $91.00
    const res = calculateModelCosts({
      modelId: 'gpt-6-2-sol',
      inputTokensPerRequest: 3000,
      outputTokensPerRequest: 500,
      cachedInputTokensPerRequest: 1000,
      cacheWriteTokensPerRequest: 0,
      reasoningTokensPerRequest: 0,
      reasoningIncludedInOutput: false,
      contextSizeTokens: 3000,
      volumeMode: 'monthly',
      requestsPerDay: 0,
      monthlyRequests: 10_000,
      useBatchPricing: false,
      offPeakTrafficPercent: 0,
      fixedMonthlyCost: 0,
    });

    expect(res.billableUncachedInputTokens).toBe(2000);
    expect(res.billableCachedInputTokens).toBe(1000);
    expect(res.costPerRequestTotal).toBeCloseTo(0.0091, 8);
    expect(res.monthlyInputCost).toBeCloseTo(40, 6);
    expect(res.monthlyCachedCost).toBeCloseTo(1, 6);
    expect(res.monthlyOutputCost).toBeCloseTo(50, 6);
    expect(res.monthlyTotalCost).toBeCloseTo(91, 6);
  });

  it('caps cached tokens when cached > total input (no negative billing)', () => {
    const res = calculateModelCosts({
      modelId: 'gpt-6-luna',
      inputTokensPerRequest: 1000,
      outputTokensPerRequest: 200,
      cachedInputTokensPerRequest: 2500,
      cacheWriteTokensPerRequest: 0,
      reasoningTokensPerRequest: 0,
      reasoningIncludedInOutput: false,
      contextSizeTokens: 1000,
      volumeMode: 'monthly',
      requestsPerDay: 0,
      monthlyRequests: 1000,
      useBatchPricing: false,
      offPeakTrafficPercent: 0,
      fixedMonthlyCost: 0,
    });

    expect(res.billableCachedInputTokens).toBe(1000);
    expect(res.billableUncachedInputTokens).toBe(0);
    expect(res.warnings.some(w => w.field === 'cachedInputTokensPerRequest')).toBe(true);
  });

  it('prevents double-counting reasoning tokens when included in output', () => {
    // 1000 output INCLUDING 600 reasoning => 400 regular + 600 reasoning = 1000 total billed once at output rate
    const included = calculateModelCosts({
      modelId: 'gemini-4-carbon', // $4 in / $20 out
      inputTokensPerRequest: 1000,
      outputTokensPerRequest: 1000,
      cachedInputTokensPerRequest: 0,
      cacheWriteTokensPerRequest: 0,
      reasoningTokensPerRequest: 600,
      reasoningIncludedInOutput: true,
      contextSizeTokens: 1000,
      volumeMode: 'monthly',
      requestsPerDay: 0,
      monthlyRequests: 1_000,
      useBatchPricing: false,
      offPeakTrafficPercent: 0,
      fixedMonthlyCost: 0,
    });

    expect(included.billableOutputTokens).toBe(400);
    expect(included.billableReasoningTokens).toBe(600);
    // (1000 * $4 + 1000 * $20) / 1M * 1000 = $24.00
    expect(included.monthlyTotalCost).toBeCloseTo(24.0, 6);
  });

  it('adds reasoning tokens separately when NOT included in output', () => {
    const separate = calculateModelCosts({
      modelId: 'gemini-4-carbon', // $4 in / $20 out
      inputTokensPerRequest: 1000,
      outputTokensPerRequest: 400,
      cachedInputTokensPerRequest: 0,
      cacheWriteTokensPerRequest: 0,
      reasoningTokensPerRequest: 600,
      reasoningIncludedInOutput: false,
      contextSizeTokens: 1000,
      volumeMode: 'monthly',
      requestsPerDay: 0,
      monthlyRequests: 1_000,
      useBatchPricing: false,
      offPeakTrafficPercent: 0,
      fixedMonthlyCost: 0,
    });

    expect(separate.billableOutputTokens).toBe(400);
    expect(separate.billableReasoningTokens).toBe(600);
    expect(separate.monthlyTotalCost).toBeCloseTo(24.0, 6);
  });

  it('applies long-context pricing tier automatically when threshold reached', () => {
    // Claude Haiku 5.5: ≤100K is $0.10/$0.50; >100K is $0.50/$2.50
    const res = calculateModelCosts({
      modelId: 'claude-haiku-5-5',
      inputTokensPerRequest: 120_000,
      outputTokensPerRequest: 1_000,
      cachedInputTokensPerRequest: 0,
      cacheWriteTokensPerRequest: 0,
      reasoningTokensPerRequest: 0,
      reasoningIncludedInOutput: false,
      contextSizeTokens: 120_000,
      volumeMode: 'monthly',
      requestsPerDay: 0,
      monthlyRequests: 100,
      useBatchPricing: false,
      offPeakTrafficPercent: 0,
      fixedMonthlyCost: 0,
    });

    expect(res.appliedRates?.isLongContextApplied).toBe(true);
    expect(res.appliedRates?.inputPrice).toBeCloseTo(0.5, 6);
    expect(res.appliedRates?.outputPrice).toBeCloseTo(2.5, 6);
    // 100 * (0.12M * $0.5 + 0.001M * $2.5) = 100 * (0.06 + 0.0025) = $6.25
    expect(res.monthlyTotalCost).toBeCloseTo(6.25, 6);
  });

  it('applies Batch API 50% discount (short & long context) and DeepSeek 50% off-peak blend correctly', () => {
    // Short context (<272K): 100K in ($0.20) + 100K out ($1.00) = $1.20 -> 50% Batch = $0.60
    const shortBatch = calculateModelCosts({
      modelId: 'gpt-6-2-sol',
      inputTokensPerRequest: 100_000,
      outputTokensPerRequest: 100_000,
      cachedInputTokensPerRequest: 0,
      cacheWriteTokensPerRequest: 0,
      reasoningTokensPerRequest: 0,
      reasoningIncludedInOutput: false,
      contextSizeTokens: 100_000,
      volumeMode: 'monthly',
      requestsPerDay: 0,
      monthlyRequests: 1,
      useBatchPricing: true,
      offPeakTrafficPercent: 0,
      fixedMonthlyCost: 0,
    });
    expect(shortBatch.appliedRates?.isLongContextApplied).toBe(false);
    expect(shortBatch.monthlyTotalCost).toBeCloseTo(0.6, 6);
    expect(shortBatch.estimatedMonthlySavingsVsStandard).toBeCloseTo(0.6, 6);

    // Long context (>=272K): 1M in ($4) + 1M out ($15) = $19 -> 50% Batch = $9.50
    const batchRes = calculateModelCosts({
      modelId: 'gpt-6-2-sol',
      inputTokensPerRequest: 1_000_000,
      outputTokensPerRequest: 1_000_000,
      cachedInputTokensPerRequest: 0,
      cacheWriteTokensPerRequest: 0,
      reasoningTokensPerRequest: 0,
      reasoningIncludedInOutput: false,
      contextSizeTokens: 10_000,
      volumeMode: 'monthly',
      requestsPerDay: 0,
      monthlyRequests: 1,
      useBatchPricing: true,
      offPeakTrafficPercent: 0,
      fixedMonthlyCost: 0,
    });
    expect(batchRes.appliedRates?.isLongContextApplied).toBe(true);
    expect(batchRes.monthlyTotalCost).toBeCloseTo(9.5, 6);
    expect(batchRes.estimatedMonthlySavingsVsStandard).toBeCloseTo(9.5, 6);

    const dsRes = calculateModelCosts({
      modelId: 'deepseek-flash', // Peak $0.30 in / $1.20 out; off-peak 50% off
      inputTokensPerRequest: 1_000_000,
      outputTokensPerRequest: 1_000_000,
      cachedInputTokensPerRequest: 0,
      cacheWriteTokensPerRequest: 0,
      reasoningTokensPerRequest: 0,
      reasoningIncludedInOutput: false,
      contextSizeTokens: 10_000,
      volumeMode: 'monthly',
      requestsPerDay: 0,
      monthlyRequests: 1,
      useBatchPricing: false,
      offPeakTrafficPercent: 100,
      fixedMonthlyCost: 0,
    });
    // Peak $1.50 -> 100% off-peak $0.75
    expect(dsRes.monthlyTotalCost).toBeCloseTo(0.75, 6);
  });

  it('annualizes fixed monthly costs by 12 months (NOT 365/30!)', () => {
    const res = calculateModelCosts({
      modelId: 'gpt-6-luna',
      inputTokensPerRequest: 0,
      outputTokensPerRequest: 0,
      cachedInputTokensPerRequest: 0,
      cacheWriteTokensPerRequest: 0,
      reasoningTokensPerRequest: 0,
      reasoningIncludedInOutput: false,
      contextSizeTokens: 0,
      volumeMode: 'daily',
      requestsPerDay: 0,
      monthlyRequests: 0,
      useBatchPricing: false,
      offPeakTrafficPercent: 0,
      fixedMonthlyCost: 100,
    });

    expect(res.monthlyTotalCost).toBe(100);
    expect(res.yearlyCost).toBe(1200);
  });
});

describe('Module B — Model Comparison & Registry Integrity', () => {
  it('verifies every official entry has provider, URL, date, and billing unit', () => {
    expect(OFFICIAL_MODELS.length).toBeGreaterThanOrEqual(20);
    for (const m of OFFICIAL_MODELS) {
      expect(m.provider).toBeTruthy();
      expect(m.billingUnit).toBe('per_1m_tokens');
      expect(m.currency).toBe('USD');
      expect(m.sourceUrl).toMatch(/^https:\/\//);
      expect(m.verificationDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('excludes enterprise quote-only models from lowest-cost winner ranking', () => {
    const compared = compareModels(
      {
        modelId: 'gpt-6-luna',
        inputTokensPerRequest: 1000,
        outputTokensPerRequest: 500,
        cachedInputTokensPerRequest: 0,
        cacheWriteTokensPerRequest: 0,
        reasoningTokensPerRequest: 0,
        reasoningIncludedInOutput: false,
        contextSizeTokens: 2000,
        volumeMode: 'monthly',
        requestsPerDay: 0,
        monthlyRequests: 10_000,
        useBatchPricing: false,
        offPeakTrafficPercent: 0,
        fixedMonthlyCost: 0,
      },
      OFFICIAL_MODELS
    );

    expect(compared[0].isCheapest).toBe(true);
    expect(compared.some(c => c.model.verificationStatus === 'enterprise')).toBe(false);
    expect(compared[0].result.monthlyTotalCost).toBeGreaterThan(0);
  });

  it('maps legacy model IDs transparently', () => {
    const mapped = findModel('gpt-4o-mini');
    expect(mapped.model.id).toBe('gpt-6-luna');
    expect(mapped.legacyNote).toBeTruthy();
  });
});

describe('Module C — AI Agent Calculator', () => {
  it('computes exact arithmetic context growth and retry amplification', () => {
    // 1 agent, 100 tasks, 4 calls/task, base 1000, growth 500, retry 0%
    // Calls tokens: 1000 + 1500 + 2000 + 2500 = 7,000 input/task
    const res = calculateAgentCosts({
      modelId: 'gpt-6-2-sol', // $2 in / $10 out
      agentCount: 1,
      tasksPerAgentPerMonth: 100,
      modelCallsPerTask: 4,
      baseInputTokensPerCall: 1000,
      contextGrowthTokensPerCall: 500,
      outputTokensPerCall: 250, // 4 * 250 = 1,000 output/task
      cacheHitRatePercent: 0,
      toolCallsPerTask: 2,
      costPerToolCall: 0.01,
      retryRatePercent: 0,
      memoryRetrievalsPerTask: 0,
      costPerMemoryRetrieval: 0,
      fixedMemoryMonthlyCost: 10,
      orchestrationOverheadPercent: 0,
      fixedOrchestrationMonthlyCost: 0,
      humanReviewRatePercent: 10, // 10 tasks
      humanReviewMinutesPerTask: 6, // 1.0 hour total
      humanHourlyRateUsd: 50,
    });

    expect(res.inputTokensPerTask).toBe(7000);
    expect(res.outputTokensPerTask).toBe(1000);
    // LLM: 100 * (0.007 * 2 + 0.001 * 10) = 100 * (0.014 + 0.01) = $2.40
    expect(res.monthlyLlmCost).toBeCloseTo(2.4, 6);
    // Tools: 100 * 2 * 0.01 = $2.00
    expect(res.monthlyToolCost).toBeCloseTo(2.0, 6);
    // Memory fixed = $10.00
    expect(res.monthlyMemoryCost).toBeCloseTo(10.0, 6);
    // Human review: 10 tasks * 6m = 1h * $50 = $50.00
    expect(res.monthlyHumanReviewCost).toBeCloseTo(50.0, 6);
    expect(res.monthlyTotalCost).toBeCloseTo(64.4, 6);
    expect(res.costPerTask).toBeCloseTo(0.644, 6);
  });
});

describe('Module D — Automation Workflow Calculator', () => {
  it('combines platform fee, non-AI steps, and AI token steps accurately', () => {
    const res = calculateWorkflowCosts({
      monthlyRuns: 1000,
      platformBaseMonthlyFee: 20,
      steps: [
        {
          id: 's1',
          name: 'Zapier',
          type: 'zapier',
          enabled: true,
          executionsPerRun: 1,
          unitCostUsd: 0.01, // $10
          retryRatePercent: 0,
        },
        {
          id: 's2',
          name: 'Disabled Step',
          type: 'make',
          enabled: false,
          executionsPerRun: 10,
          unitCostUsd: 1,
          retryRatePercent: 0,
        },
        {
          id: 's3',
          name: 'LLM Step',
          type: 'ai_step',
          enabled: true,
          executionsPerRun: 1,
          unitCostUsd: 0,
          retryRatePercent: 0,
          modelId: 'gpt-6-luna', // $0.10 in / $0.50 out
          inputTokens: 10_000,   // $0.001/run => $1.00
          outputTokens: 2_000,   // $0.001/run => $1.00
        },
      ],
    });

    // Total: $20 base + $10 Zapier + $2 AI = $32
    expect(res.monthlyTotalCost).toBeCloseTo(32, 6);
    expect(res.costPerRun).toBeCloseTo(0.032, 6);
    expect(res.yearlyTotalCost).toBeCloseTo(384, 6);
  });
});

describe('Module E — Infrastructure Calculator', () => {
  it('calculates fixed + variable + contingency accurately', () => {
    const res = calculateInfraCosts({
      contingencyPercent: 10,
      items: [
        {
          ...defaultInfraInputs.items[0],
          enabled: true,
          fixedMonthlyUsd: 50,
          unitPriceUsd: 5,
          monthlyUnits: 10, // 50 + 50 = 100
        },
      ],
    });
    expect(res.subtotalMonthly).toBeCloseTo(100, 6);
    expect(res.contingencyMonthly).toBeCloseTo(10, 6);
    expect(res.monthlyTotal).toBeCloseTo(110, 6);
    expect(res.yearlyTotal).toBeCloseTo(1320, 6);
  });
});

describe('Module F — SaaS Unit Economics', () => {
  it('calculates margins and break-even cleanly', () => {
    // 100 customers * $100 ARPU = $10,000 MRR
    // Var cost/cust: $10 AI + $5 infra + $5 support + 0% fee = $20
    // Contribution margin/cust = $80
    // Fixed infra = $200, Fixed opex = $3,000 => Total fixed = $3,200
    // Break-even = 3200 / 80 = 40 customers
    const res = calculateSaasEconomics({
      customers: 100,
      activeUsers: 500,
      subscriptionPricePerCustomer: 80,
      usageRevenuePerCustomer: 20,
      aiCostPerCustomer: 10,
      variableInfraPerCustomer: 5,
      paymentFeePercent: 0,
      fixedInfraMonthly: 200,
      fixedOpexMonthly: 3000,
      supportCostPerCustomer: 5,
    });

    expect(res.totalMrr).toBeCloseTo(10_000, 6);
    expect(res.grossProfitMonthly).toBeCloseTo(7_800, 6);
    expect(res.grossMarginPercent).toBeCloseTo(78, 6);
    expect(res.contributionMarginPerCustomer).toBeCloseTo(80, 6);
    expect(res.breakEvenCustomers).toBe(40);
    expect(res.operatingProfitMonthly).toBeCloseTo(4_800, 6);
    expect(res.costPerActiveUser).toBeCloseTo(5200 / 500, 6);
  });

  it('handles zero customers and unprofitable unit economics without Infinity/NaN', () => {
    const unprofitable = calculateSaasEconomics({
      customers: 0,
      activeUsers: 0,
      subscriptionPricePerCustomer: 10,
      usageRevenuePerCustomer: 0,
      aiCostPerCustomer: 15,
      variableInfraPerCustomer: 2,
      paymentFeePercent: 3,
      fixedInfraMonthly: 100,
      fixedOpexMonthly: 1000,
      supportCostPerCustomer: 0,
    });

    expect(unprofitable.breakEvenCustomers).toBeNull();
    expect(unprofitable.grossMarginPercent).toBeNull();
    expect(unprofitable.costPerCustomer).toBe(0);
    expect(unprofitable.costPerActiveUser).toBe(0);
    expect(unprofitable.isProfitable).toBe(false);
    expect(Number.isFinite(unprofitable.operatingProfitMonthly)).toBe(true);
  });
});

describe('Module G — Agency Pricing Simulator (Margin vs Markup)', () => {
  it('distinguishes 50% Gross Margin (2x cost) from 50% Markup (1.5x cost)', () => {
    const marginRes = calculateAgencyPricing({
      strategy: 'margin',
      implementationHours: 10,
      hourlyLaborRateUsd: 100, // $1,000 cost
      setupThirdPartyCostsUsd: 0,
      qaBufferPercent: 0,
      monthlyAiOperatingCostUsd: 500,
      monthlyInfraCostUsd: 0,
      monthlyMaintenanceHours: 0,
      monthlySupportToolsCostUsd: 0,
      targetMarginPercent: 50,
      targetMarkupPercent: 50,
      contractMonths: 12,
    });

    // 50% Margin on $1,000 => $2,000 (100% markup)
    expect(marginRes.setup.price).toBeCloseTo(2000, 6);
    expect(marginRes.setup.actualMarginPercent).toBeCloseTo(50, 6);
    expect(marginRes.setup.actualMarkupPercent).toBeCloseTo(100, 6);
    // Opposite (50% markup) on $1,000 => $1,500
    expect(marginRes.comparisonWithOppositeStrategy.setupPriceIfOpposite).toBeCloseTo(1500, 6);
    expect(marginRes.comparisonWithOppositeStrategy.differenceSetup).toBeCloseTo(500, 6);

    const markupRes = calculateAgencyPricing({
      strategy: 'markup',
      implementationHours: 10,
      hourlyLaborRateUsd: 100,
      setupThirdPartyCostsUsd: 0,
      qaBufferPercent: 0,
      monthlyAiOperatingCostUsd: 500,
      monthlyInfraCostUsd: 0,
      monthlyMaintenanceHours: 0,
      monthlySupportToolsCostUsd: 0,
      targetMarginPercent: 50,
      targetMarkupPercent: 50,
      contractMonths: 12,
    });

    // 50% Markup on $1,000 => $1,500 (33.33% margin)
    expect(markupRes.setup.price).toBeCloseTo(1500, 6);
    expect(markupRes.setup.actualMarkupPercent).toBeCloseTo(50, 6);
    expect(markupRes.setup.actualMarginPercent).toBeCloseTo(33.3333, 3);
  });

  it('safely clamps target margin >= 100% to prevent division by zero', () => {
    const res = calculateAgencyPricing({
      strategy: 'margin',
      implementationHours: 10,
      hourlyLaborRateUsd: 100,
      setupThirdPartyCostsUsd: 0,
      qaBufferPercent: 0,
      monthlyAiOperatingCostUsd: 0,
      monthlyInfraCostUsd: 0,
      monthlyMaintenanceHours: 0,
      monthlySupportToolsCostUsd: 0,
      targetMarginPercent: 100,
      targetMarkupPercent: 50,
      contractMonths: 12,
    });

    expect(res.isMarginClamped).toBe(true);
    expect(Number.isFinite(res.setup.price)).toBe(true);
  });
});

describe('Module H — Budget Planner', () => {
  it('detects threshold breach month with compound growth', () => {
    const res = calculateBudgetPlan({
      baseMonthlyVariableCostUsd: 100,
      baseMonthlyFixedCostUsd: 0,
      monthlyGrowthRatePercent: 100, // doubles every month: 100, 200, 400, 800...
      bestCaseMultiplier: 0.5,
      worstCaseMultiplier: 2.0,
      monthlyBudgetThresholdUsd: 350,
      horizonMonths: 4,
    });

    expect(res.projections[0].expected).toBeCloseTo(100, 6);
    expect(res.projections[1].expected).toBeCloseTo(200, 6);
    expect(res.projections[2].expected).toBeCloseTo(400, 6);
    expect(res.firstBreachMonthExpected).toBe(3);
    expect(res.firstBreachMonthWorst).toBe(2); // 200 * 2 = 400 > 350 in M2
  });
});

describe('Module I — Safe Exports & Security', () => {
  it('neutralizes CSV formula injection payloads (OWASP CWE-1236)', () => {
    expect(sanitizeCsvCell('=CMD|"/C calc"!A0')).toBe(`"'=CMD|""/C calc""!A0"`);
    expect(sanitizeCsvCell('+SUM(A1:A5)')).toBe("'+SUM(A1:A5)");
    expect(sanitizeCsvCell('-1+1')).toBe("'-1+1");
    expect(sanitizeCsvCell('@IMPORTXML()')).toBe("'@IMPORTXML()");
    // Numeric negative values remain numeric strings for spreadsheet math
    expect(sanitizeCsvCell(-42.5)).toBe('-42.5');
  });

  it('escapes XML special characters and formula prefixes', () => {
    expect(escapeXml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'
    );
    expect(escapeXml('=1+1')).toBe('&apos;=1+1');
  });

  it('generates UTF-8 BOM CSV and valid Excel SpreadsheetML XML', () => {
    const payload = {
      title: 'Test Estimate',
      scenarioName: 'Illustrative Support',
      currency: 'USD' as const,
      generatedAt: '2026-12-24',
      pricingDate: '2026-12-24',
      methodologyNote: 'Test methodology',
      assumptions: ['Assumption 1'],
      rows: [{ section: 'Summary', metric: 'Monthly Total', value: 123.45, unit: 'USD' }],
    };
    const csv = generateCsvContent(payload);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Monthly Total,123.45,USD');

    const xml = generateExcelXmlContent(payload);
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<Worksheet ss:Name="Cost Estimate">');
    expect(xml).toContain('123.45');
  });
});

describe('Validation & Legacy Compatibility', () => {
  it('validates custom models via Zod and rejects unsafe URLs', () => {
    const bad = customModelSchema.safeParse({
      name: 'Evil Model',
      modelIdentifier: 'evil-1',
      inputPrice: 1,
      outputPrice: 2,
      contextWindow: 128000,
      sourceUrl: 'javascript:alert(1)',
    });
    expect(bad.success).toBe(false);

    const good = customModelSchema.parse({
      name: 'Internal vLLM',
      modelIdentifier: 'org/llama-custom',
      inputPrice: 0.25,
      outputPrice: 0.5,
      contextWindow: 128000,
      sourceUrl: 'https://example.com/pricing',
    });
    const entry = buildCustomModelEntry(good);
    expect(entry.isCustom).toBe(true);
    expect(entry.verificationStatus).toBe('unverified');
  });

  it('fixes legacy fixed-memory annualization (12 months instead of 365/30)', () => {
    const res = calculateLegacyCosts({
      users: 1,
      runsPerUserPerDay: 0,
      stepsPerRun: 1,
      inputTokensPerStep: 0,
      outputTokensPerStep: 0,
      modelId: 'gpt-6-luna',
      toolCostPerRun: 0,
      memoryCostPerMonth: 50,
      workflowCostPerRun: 0,
    });
    expect(res.yearlyCost).toBe(600);
  });

  it('formats negative and micro currency values properly', () => {
    expect(formatMoney(-12.5, 'USD')).toBe('-$12.50');
    expect(formatMoney(0.0025, 'USD')).toBe('$0.0025');
    expect(formatMoney(0.000042, 'USD')).toBe('$0.000042');
  });
});
