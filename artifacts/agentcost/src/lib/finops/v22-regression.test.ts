/**
 * CM. Agent Cost Calculator V2.2 — Regression & Boundary Test Suite
 *
 * Explicitly tests every confirmed V2.1 defect and V2.2 feature:
 * - BUG 01: OpenAI GPT-6.2 Sol 272,000 exclusive boundary (271,999 / 272,000 / 272,001)
 * - BUG 02: Anthropic Haiku 5.5 100,000 exclusive boundary (99,999 / 100,000 / 100,001)
 * - BUG 03: ENTERPRISE_QUOTE (Groq) returns isQuoteRequired=true, null prices, never $0
 * - BUG 04: Cache write duration tiers (30m/12h/5m/1h) & long-context multiplier
 * - BUG 05: Operating days per month consistency
 * - Smart Model Optimizer (Economy, Balance, honest Insufficient performance data)
 * - RAG Cost Calculator (overlap tokens, storage, rerank, double-counting toggle)
 * - Pricing Registry uniqueness & invariant audit
 */

import { describe, expect, it } from 'vitest';
import {
  EMBEDDING_MODELS,
  OFFICIAL_MODELS,
  calculateModelCosts,
  calculateRagCosts,
  compareModels,
  defaultOptimizerInputs,
  defaultRagInputs,
  runModelOptimizer,
} from './index';

describe('BUG 01 — OpenAI GPT-6.2 Sol 272,000 Exclusive Boundary', () => {
  const base = {
    modelId: 'gpt-6-2-sol',
    outputTokensPerRequest: 1000,
    cachedInputTokensPerRequest: 0,
    cacheWriteTokensPerRequest: 0,
    reasoningTokensPerRequest: 0,
    reasoningIncludedInOutput: false,
    contextSizeTokens: 0,
    volumeMode: 'monthly' as const,
    requestsPerDay: 0,
    monthlyRequests: 1,
    useBatchPricing: false,
    offPeakTrafficPercent: 0,
    fixedMonthlyCost: 0,
  };

  it('271,999 tokens stays in Standard tier ($2/$10)', () => {
    const r = calculateModelCosts({ ...base, inputTokensPerRequest: 271_999 });
    expect(r.appliedRates?.isLongContextApplied).toBe(false);
    expect(r.appliedRates?.inputPrice).toBeCloseTo(2.0, 6);
    expect(r.appliedRates?.outputPrice).toBeCloseTo(10.0, 6);
  });

  it('272,000 tokens EXACT stays in Standard tier ($2/$10)', () => {
    const r = calculateModelCosts({ ...base, inputTokensPerRequest: 272_000 });
    expect(r.appliedRates?.isLongContextApplied).toBe(false);
    expect(r.appliedRates?.inputPrice).toBeCloseTo(2.0, 6);
    expect(r.appliedRates?.outputPrice).toBeCloseTo(10.0, 6);
  });

  it('272,001 tokens switches to Long Context tier ($4/$15)', () => {
    const r = calculateModelCosts({ ...base, inputTokensPerRequest: 272_001 });
    expect(r.appliedRates?.isLongContextApplied).toBe(true);
    expect(r.appliedRates?.inputPrice).toBeCloseTo(4.0, 6);
    expect(r.appliedRates?.outputPrice).toBeCloseTo(15.0, 6);
  });

  it('includes cached input tokens in 272K threshold evaluation', () => {
    // 200,000 uncached + 72,001 cached = 272,001 total input => Long Context!
    const r = calculateModelCosts({
      ...base,
      inputTokensPerRequest: 272_001,
      cachedInputTokensPerRequest: 72_001,
    });
    expect(r.appliedRates?.isLongContextApplied).toBe(true);
    expect(r.appliedRates?.cachedInputPrice).toBeCloseTo(0.2, 6);
  });
});

describe('BUG 02 — Anthropic Claude Haiku 5.5 100,000 Exclusive Boundary', () => {
  const base = {
    modelId: 'claude-haiku-5-5',
    outputTokensPerRequest: 1000,
    cachedInputTokensPerRequest: 0,
    cacheWriteTokensPerRequest: 1000,
    cacheWriteDuration: '5m' as const,
    reasoningTokensPerRequest: 0,
    reasoningIncludedInOutput: false,
    contextSizeTokens: 0,
    volumeMode: 'monthly' as const,
    requestsPerDay: 0,
    monthlyRequests: 1,
    useBatchPricing: false,
    offPeakTrafficPercent: 0,
    fixedMonthlyCost: 0,
  };

  it('99,999 tokens stays in Standard tier ($0.10/$0.50, 5m write $0.125)', () => {
    const r = calculateModelCosts({ ...base, inputTokensPerRequest: 99_999 });
    expect(r.appliedRates?.isLongContextApplied).toBe(false);
    expect(r.appliedRates?.inputPrice).toBeCloseTo(0.1, 6);
    expect(r.appliedRates?.outputPrice).toBeCloseTo(0.5, 6);
    expect(r.appliedRates?.cacheWritePrice).toBeCloseTo(0.125, 6);
  });

  it('100,000 tokens EXACT stays in Standard tier ($0.10/$0.50, 5m write $0.125)', () => {
    const r = calculateModelCosts({ ...base, inputTokensPerRequest: 100_000 });
    expect(r.appliedRates?.isLongContextApplied).toBe(false);
    expect(r.appliedRates?.inputPrice).toBeCloseTo(0.1, 6);
    expect(r.appliedRates?.outputPrice).toBeCloseTo(0.5, 6);
    expect(r.appliedRates?.cacheWritePrice).toBeCloseTo(0.125, 6);
  });

  it('100,001 tokens switches to Long Context tier ($0.50/$2.50, 5m write $0.625)', () => {
    const r = calculateModelCosts({ ...base, inputTokensPerRequest: 100_001 });
    expect(r.appliedRates?.isLongContextApplied).toBe(true);
    expect(r.appliedRates?.inputPrice).toBeCloseTo(0.5, 6);
    expect(r.appliedRates?.outputPrice).toBeCloseTo(2.5, 6);
    expect(r.appliedRates?.cacheWritePrice).toBeCloseTo(0.625, 6);
  });
});

describe('BUG 03 — Unknown & Enterprise Quote Pricing Never Equal $0', () => {
  it('Groq Enterprise returns null prices, isQuoteRequired=true, zero fake savings', () => {
    const r = calculateModelCosts({
      modelId: 'meta-llama-3-3-70b-groq',
      inputTokensPerRequest: 5000,
      outputTokensPerRequest: 1000,
      cachedInputTokensPerRequest: 0,
      cacheWriteTokensPerRequest: 0,
      reasoningTokensPerRequest: 0,
      reasoningIncludedInOutput: false,
      contextSizeTokens: 5000,
      volumeMode: 'monthly',
      requestsPerDay: 0,
      monthlyRequests: 10_000,
      useBatchPricing: false,
      offPeakTrafficPercent: 0,
      fixedMonthlyCost: 0,
    });

    expect(r.isQuoteRequired).toBe(true);
    expect(r.monthlyTotalCost).toBeNull();
    expect(r.dailyCost).toBeNull();
    expect(r.yearlyCost).toBeNull();
    expect(r.estimatedMonthlySavingsVsStandard).toBe(0);
  });

  it('Custom override unlocks numerical calculation for ENTERPRISE_QUOTE model', () => {
    const r = calculateModelCosts({
      modelId: 'meta-llama-3-3-70b-groq',
      inputTokensPerRequest: 1_000_000,
      outputTokensPerRequest: 0,
      cachedInputTokensPerRequest: 0,
      cacheWriteTokensPerRequest: 0,
      reasoningTokensPerRequest: 0,
      reasoningIncludedInOutput: false,
      contextSizeTokens: 1000,
      volumeMode: 'monthly',
      requestsPerDay: 0,
      monthlyRequests: 1,
      useBatchPricing: false,
      offPeakTrafficPercent: 0,
      fixedMonthlyCost: 0,
      customOverride: { enabled: true, inputPrice: 0.75, outputPrice: 0.75 },
    });

    expect(r.isQuoteRequired).toBe(false);
    expect(r.monthlyTotalCost).toBeCloseTo(0.75, 6);
  });

  it('excludes ENTERPRISE_QUOTE and DEPRECATED entries from cheapest comparison ranking', () => {
    const rows = compareModels(
      {
        modelId: 'gpt-6-luna',
        inputTokensPerRequest: 1000,
        outputTokensPerRequest: 500,
        cachedInputTokensPerRequest: 0,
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
      },
      OFFICIAL_MODELS
    );

    expect(rows.some(r => r.model.pricingStatus === 'ENTERPRISE_QUOTE')).toBe(false);
    expect(rows.some(r => r.model.pricingStatus === 'DEPRECATED')).toBe(false);
    expect(rows[0].isCheapest).toBe(true);
    expect(rows[0].result.monthlyTotalCost).toBeGreaterThan(0);
  });
});

describe('BUG 04 — Cache Write Multipliers (30m vs 12h & Long Context Doubling)', () => {
  it('applies 30m (1.25x) and 12h (2.5x) cache writes and doubles above 272K', () => {
    const r30Short = calculateModelCosts({
      modelId: 'gpt-6-2-sol', // $2/M standard => 30m=$2.50, 12h=$5.00
      inputTokensPerRequest: 100_000,
      outputTokensPerRequest: 0,
      cachedInputTokensPerRequest: 0,
      cacheWriteTokensPerRequest: 1_000_000,
      cacheWriteDuration: '30m',
      reasoningTokensPerRequest: 0,
      reasoningIncludedInOutput: false,
      contextSizeTokens: 100_000,
      volumeMode: 'monthly',
      requestsPerDay: 0,
      monthlyRequests: 1,
      useBatchPricing: false,
      offPeakTrafficPercent: 0,
      fixedMonthlyCost: 0,
    });
    expect(r30Short.appliedRates?.cacheWritePrice).toBeCloseTo(2.5, 6);

    const r12Long = calculateModelCosts({
      modelId: 'gpt-6-2-sol', // >272K => $4/M => 12h=$10.00
      inputTokensPerRequest: 272_001,
      outputTokensPerRequest: 0,
      cachedInputTokensPerRequest: 0,
      cacheWriteTokensPerRequest: 1_000_000,
      cacheWriteDuration: '12h',
      reasoningTokensPerRequest: 0,
      reasoningIncludedInOutput: false,
      contextSizeTokens: 272_001,
      volumeMode: 'monthly',
      requestsPerDay: 0,
      monthlyRequests: 1,
      useBatchPricing: false,
      offPeakTrafficPercent: 0,
      fixedMonthlyCost: 0,
    });
    expect(r12Long.appliedRates?.cacheWritePrice).toBeCloseTo(10.0, 6);
  });
});

describe('BUG 05 — Operating Days Consistency', () => {
  it('scales daily requests by operatingDaysPerMonth (e.g. 22 business days)', () => {
    const r = calculateModelCosts({
      modelId: 'gpt-6-luna',
      inputTokensPerRequest: 1000,
      outputTokensPerRequest: 0,
      cachedInputTokensPerRequest: 0,
      cacheWriteTokensPerRequest: 0,
      reasoningTokensPerRequest: 0,
      reasoningIncludedInOutput: false,
      contextSizeTokens: 1000,
      volumeMode: 'daily',
      requestsPerDay: 1000,
      monthlyRequests: 0,
      operatingDaysPerMonth: 22,
      useBatchPricing: false,
      offPeakTrafficPercent: 0,
      fixedMonthlyCost: 0,
    });

    expect(r.monthlyRequests).toBe(22_000);
    expect(r.yearlyRequests).toBe(264_000);
  });
});

describe('Phase 7 — Smart Model Optimizer', () => {
  it('returns Economy & Balance models and honestly flags Insufficient performance data', () => {
    const res = runModelOptimizer(defaultOptimizerInputs, OFFICIAL_MODELS);
    expect(res.eligibleCount).toBeGreaterThan(0);
    expect(res.recommendations.economy.model).not.toBeNull();
    expect(res.recommendations.balance.model).not.toBeNull();
    expect(res.recommendations.performance.model).toBeNull();
    expect(res.recommendations.performance.insufficientDataMessage).toBe(
      'Insufficient performance data'
    );
  });
});

describe('Phase 9 — RAG Cost Calculator', () => {
  it('separates one-time indexing, recurring monthly, and prevents generation double-counting', () => {
    const withGen = calculateRagCosts(
      { ...defaultRagInputs, includeGenerationCost: true },
      OFFICIAL_MODELS
    );
    const noGen = calculateRagCosts(
      { ...defaultRagInputs, includeGenerationCost: false },
      OFFICIAL_MODELS
    );

    expect(withGen.oneTimeIndexingCostUsd).toBeGreaterThan(0);
    expect(withGen.monthlyGenerationCostUsd).toBeGreaterThan(0);
    expect(noGen.monthlyGenerationCostUsd).toBe(0);
    expect(withGen.monthlyRecurringTotalUsd!).toBeGreaterThan(noGen.monthlyRecurringTotalUsd!);
    expect(EMBEDDING_MODELS.some(e => e.id === 'jina-manual' && e.pricePerMillion === null)).toBe(
      true
    );
  });
});

describe('Registry Integrity (V2.2 Expanded Catalog)', () => {
  it('contains 45+ unique entries with strict null invariants for unpriced statuses', () => {
    expect(OFFICIAL_MODELS.length).toBeGreaterThanOrEqual(45);
    const ids = new Set(OFFICIAL_MODELS.map(m => m.id));
    expect(ids.size).toBe(OFFICIAL_MODELS.length);
    for (const m of OFFICIAL_MODELS) {
      if (m.pricingStatus === 'ENTERPRISE_QUOTE' || m.pricingStatus === 'DEPRECATED') {
        expect(m.inputPricePerMillion).toBeNull();
        expect(m.outputPricePerMillion).toBeNull();
      }
    }
  });
});
