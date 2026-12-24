/**
 * CM. Agent Cost Calculator V2.2 — Module A & B Calculation Engine
 *
 * Fixes ALL confirmed P0 defects:
 * - BUG 01: OpenAI 272,000 exclusive (`> 272,000`) boundary via `ContextPricingTier`.
 * - BUG 02: Anthropic Haiku 5.5 100,000 exclusive (`> 100,000`) boundary via `ContextPricingTier`.
 * - BUG 03: ENTERPRISE_QUOTE / UNAVAILABLE / DEPRECATED models without override return
 *           `isQuoteRequired: true` and `null` financial totals (never `$0.00`!).
 * - BUG 04: Cache write duration selection (`default | 5m | 30m | 1h | 12h`) respecting
 *           long-context tier cache-write pricing.
 * - BUG 05: Consistent `operatingDaysPerMonth` (default 30) & fixed (`×12`) vs variable scaling.
 */

import {
  DAYS_PER_MONTH_STANDARD,
  DAYS_PER_YEAR,
  MONTHS_PER_YEAR,
  ValidationIssue,
  clamp,
  clampPercent,
  nonNegative,
  preciseSum,
  safeDivide,
  tokenCost,
} from './decimal';
import {
  CacheWriteDuration,
  ContextPricingTier,
  ModelPricingEntry,
  findModel,
  isPricedModel,
} from './pricing';

export type VolumeMode = 'daily' | 'monthly';

export interface CustomPriceOverride {
  enabled: boolean;
  inputPrice: number;
  outputPrice: number;
  cachedInputPrice?: number;
  cacheWritePrice?: number;
  reasoningOutputPrice?: number;
}

export interface ModelCostInputs {
  modelId: string;
  inputTokensPerRequest: number;
  outputTokensPerRequest: number;
  cachedInputTokensPerRequest: number;
  cacheWriteTokensPerRequest: number;
  cacheWriteDuration?: CacheWriteDuration;
  reasoningTokensPerRequest: number;
  reasoningIncludedInOutput: boolean;
  contextSizeTokens: number;
  volumeMode: VolumeMode;
  requestsPerDay: number;
  monthlyRequests: number;
  /** Optional operating days per month (default 30; e.g., 22 for business days) */
  operatingDaysPerMonth?: number;
  useBatchPricing: boolean;
  /** Percentage (0–100) of traffic running in off-peak hours (only applied when model supports it) */
  offPeakTrafficPercent: number;
  fixedMonthlyCost: number;
  customOverride?: CustomPriceOverride;
}

export interface AppliedRates {
  inputPrice: number;
  outputPrice: number;
  cachedInputPrice: number;
  cacheWritePrice: number;
  reasoningOutputPrice: number;
  activeTierLabel: string | null;
  isLongContextApplied: boolean;
  batchDiscountAppliedPercent: number;
  offPeakDiscountAppliedPercent: number;
  isCustomOverride: boolean;
  effectiveMultiplier: number;
  cacheWriteDurationUsed: CacheWriteDuration;
}

export interface ModelCostResults {
  model: ModelPricingEntry;
  /** True when pricing is ENTERPRISE_QUOTE, UNAVAILABLE, or DEPRECATED without override */
  isQuoteRequired: boolean;
  appliedRates: AppliedRates | null;
  dailyRequests: number;
  monthlyRequests: number;
  yearlyRequests: number;
  operatingDaysPerMonth: number;

  billableUncachedInputTokens: number;
  billableCachedInputTokens: number;
  billableCacheWriteTokens: number;
  billableOutputTokens: number;
  billableReasoningTokens: number;
  totalTokensPerRequest: number;

  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  monthlyCachedTokens: number;
  monthlyReasoningTokens: number;

  costPerRequestInput: number;
  costPerRequestCached: number;
  costPerRequestCacheWrite: number;
  costPerRequestOutput: number;
  costPerRequestReasoning: number;
  costPerRequestVariable: number;
  costPerRequestTotal: number | null;

  monthlyInputCost: number;
  monthlyCachedCost: number;
  monthlyCacheWriteCost: number;
  monthlyOutputCost: number;
  monthlyReasoningCost: number;
  monthlyVariableCost: number;
  monthlyFixedCost: number;
  monthlyTotalCost: number | null;

  dailyCost: number | null;
  yearlyCost: number | null;

  effectiveBlendedPer1M: number | null;
  estimatedMonthlySavingsVsStandard: number;
  contextUtilizationPercent: number | null;
  warnings: ValidationIssue[];
}

export const defaultModelCostInputs: ModelCostInputs = {
  modelId: 'gpt-6-2-sol',
  inputTokensPerRequest: 2400,
  outputTokensPerRequest: 650,
  cachedInputTokensPerRequest: 800,
  cacheWriteTokensPerRequest: 0,
  cacheWriteDuration: 'default',
  reasoningTokensPerRequest: 0,
  reasoningIncludedInOutput: false,
  contextSizeTokens: 8000,
  volumeMode: 'daily',
  requestsPerDay: 500,
  monthlyRequests: 15000,
  operatingDaysPerMonth: 30,
  useBatchPricing: false,
  offPeakTrafficPercent: 0,
  fixedMonthlyCost: 0,
};

/**
 * Selects the matching ContextPricingTier honoring strict inclusive/exclusive bounds.
 * Fixes BUG 01 (`> 272,000`) and BUG 02 (`> 100,000`)!
 */
export function selectContextTier(
  tiers: readonly ContextPricingTier[],
  totalInputTokens: number
): ContextPricingTier | null {
  if (!tiers.length) return null;
  const tokens = nonNegative(totalInputTokens);
  for (const tier of tiers) {
    const aboveMin = tier.minExclusive ? tokens > tier.minTokens : tokens >= tier.minTokens;
    const belowMax =
      tier.maxTokens === null
        ? true
        : tier.maxExclusive
        ? tokens < tier.maxTokens
        : tokens <= tier.maxTokens;
    if (aboveMin && belowMax) return tier;
  }
  return tiers[tiers.length - 1];
}

function pickCacheWritePrice(
  prices: ModelPricingEntry['cacheWritePrices'],
  duration: CacheWriteDuration,
  fallbackInputPrice: number
): number {
  if (!prices) return fallbackInputPrice;
  const byDuration: Record<CacheWriteDuration, number | null | undefined> = {
    default: prices.default,
    '5m': prices.ttl5m,
    '30m': prices.ttl30m,
    '1h': prices.ttl1h,
    '12h': prices.ttl12h,
  };
  const selected =
    byDuration[duration] ??
    prices.default ??
    prices.ttl30m ??
    prices.ttl5m ??
    prices.ttl1h ??
    prices.ttl12h;
  return selected !== undefined && selected !== null ? nonNegative(selected) : fallbackInputPrice;
}

export function resolveAppliedRates(
  model: ModelPricingEntry,
  inputs: Pick<
    ModelCostInputs,
    | 'inputTokensPerRequest'
    | 'contextSizeTokens'
    | 'useBatchPricing'
    | 'offPeakTrafficPercent'
    | 'customOverride'
    | 'cacheWriteDuration'
  >
): AppliedRates | null {
  const override = inputs.customOverride;
  const isCustomOverride = Boolean(override?.enabled);
  const durationUsed: CacheWriteDuration = inputs.cacheWriteDuration ?? 'default';

  if (!isCustomOverride && !isPricedModel(model)) {
    return null;
  }

  let baseInput = isCustomOverride
    ? nonNegative(override!.inputPrice)
    : nonNegative(model.inputPricePerMillion ?? 0);
  let baseOutput = isCustomOverride
    ? nonNegative(override!.outputPrice)
    : nonNegative(model.outputPricePerMillion ?? 0);
  let baseCached = isCustomOverride
    ? nonNegative(override?.cachedInputPrice ?? override!.inputPrice)
    : nonNegative(model.cachedInputPricePerMillion ?? model.inputPricePerMillion ?? 0);
  let baseCacheWrite = isCustomOverride
    ? nonNegative(override?.cacheWritePrice ?? override!.inputPrice)
    : pickCacheWritePrice(model.cacheWritePrices, durationUsed, baseInput);
  let baseReasoning = isCustomOverride
    ? nonNegative(override?.reasoningOutputPrice ?? override!.outputPrice)
    : nonNegative(model.reasoningOutputPricePerMillion ?? model.outputPricePerMillion ?? 0);

  // Use total input tokens (which includes cached tokens!) for threshold comparison
  const effectiveContext = Math.max(
    nonNegative(inputs.contextSizeTokens),
    nonNegative(inputs.inputTokensPerRequest)
  );

  let isLongContextApplied = false;
  let activeTierLabel: string | null = null;
  if (!isCustomOverride && model.contextPricingTiers.length > 0) {
    const tier = selectContextTier(model.contextPricingTiers, effectiveContext);
    if (tier) {
      activeTierLabel = tier.label;
      isLongContextApplied = tier.minTokens > 0;
      baseInput = nonNegative(tier.inputPricePerMillion);
      baseOutput = nonNegative(tier.outputPricePerMillion);
      baseCached = nonNegative(tier.cachedInputPricePerMillion ?? tier.inputPricePerMillion);
      baseCacheWrite = pickCacheWritePrice(
        tier.cacheWritePrices ?? model.cacheWritePrices,
        durationUsed,
        baseInput
      );
      baseReasoning =
        model.reasoningBillingPolicy === 'separate_rate'
          ? nonNegative(tier.reasoningOutputPricePerMillion ?? baseOutput)
          : baseOutput;
    }
  }

  const batchDiscountAppliedPercent =
    inputs.useBatchPricing && model.batchPricing.supported && model.batchPricing.discountPercent
      ? clampPercent(model.batchPricing.discountPercent)
      : 0;
  const batchMultiplier = 1 - batchDiscountAppliedPercent / 100;

  const offPeakFraction = clampPercent(inputs.offPeakTrafficPercent) / 100;
  const offPeakDiscountMax = model.peakOffPeak ? clampPercent(model.peakOffPeak.offPeakDiscountPercent) : 0;
  const offPeakDiscountAppliedPercent = offPeakFraction * offPeakDiscountMax;
  const offPeakMultiplier = 1 - offPeakDiscountAppliedPercent / 100;

  const effectiveMultiplier = batchMultiplier * offPeakMultiplier;

  return {
    inputPrice: baseInput * effectiveMultiplier,
    outputPrice: baseOutput * effectiveMultiplier,
    cachedInputPrice: baseCached * effectiveMultiplier,
    cacheWritePrice: baseCacheWrite * effectiveMultiplier,
    reasoningOutputPrice: baseReasoning * effectiveMultiplier,
    activeTierLabel,
    isLongContextApplied,
    batchDiscountAppliedPercent,
    offPeakDiscountAppliedPercent,
    isCustomOverride,
    effectiveMultiplier,
    cacheWriteDurationUsed: durationUsed,
  };
}

export function calculateModelCosts(
  inputs: ModelCostInputs,
  customModels: readonly ModelPricingEntry[] = []
): ModelCostResults {
  const { model, legacyNote, isFallback } = findModel(inputs.modelId, customModels);
  const warnings: ValidationIssue[] = [];

  if (legacyNote) warnings.push({ field: 'modelId', severity: 'info', message: legacyNote });
  if (isFallback) {
    warnings.push({
      field: 'modelId',
      severity: 'warning',
      message: `Model "${inputs.modelId}" not found; defaulted to ${model.modelName}.`,
    });
  }

  const operatingDaysPerMonth = clamp(inputs.operatingDaysPerMonth ?? DAYS_PER_MONTH_STANDARD, 1, 31);
  const operatingDaysPerYear =
    operatingDaysPerMonth === DAYS_PER_MONTH_STANDARD
      ? DAYS_PER_YEAR
      : operatingDaysPerMonth * MONTHS_PER_YEAR;

  const dailyRequests =
    inputs.volumeMode === 'daily'
      ? nonNegative(inputs.requestsPerDay)
      : safeDivide(nonNegative(inputs.monthlyRequests), operatingDaysPerMonth);
  const monthlyRequests =
    inputs.volumeMode === 'monthly'
      ? nonNegative(inputs.monthlyRequests)
      : dailyRequests * operatingDaysPerMonth;
  const yearlyRequests = dailyRequests * operatingDaysPerYear;

  const rawInput = nonNegative(inputs.inputTokensPerRequest);
  const rawCached = nonNegative(inputs.cachedInputTokensPerRequest);
  const billableCachedInputTokens = Math.min(rawCached, rawInput);
  if (rawCached > rawInput) {
    warnings.push({
      field: 'cachedInputTokensPerRequest',
      severity: 'warning',
      message: 'Cached tokens exceeded total input tokens and were capped to prevent negative uncached tokens.',
    });
  }
  const billableUncachedInputTokens = Math.max(0, rawInput - billableCachedInputTokens);
  const billableCacheWriteTokens = nonNegative(inputs.cacheWriteTokensPerRequest);

  const rawOutput = nonNegative(inputs.outputTokensPerRequest);
  const rawReasoning = nonNegative(inputs.reasoningTokensPerRequest);

  let billableOutputTokens: number;
  let billableReasoningTokens: number;
  if (inputs.reasoningIncludedInOutput) {
    billableReasoningTokens = Math.min(rawReasoning, rawOutput);
    billableOutputTokens = Math.max(0, rawOutput - billableReasoningTokens);
    if (rawReasoning > rawOutput) {
      warnings.push({
        field: 'reasoningTokensPerRequest',
        severity: 'warning',
        message: 'Reasoning tokens exceeded total output tokens while bundled mode is enabled; capped cleanly.',
      });
    }
  } else {
    billableOutputTokens = rawOutput;
    billableReasoningTokens = rawReasoning;
  }

  const totalTokensPerRequest =
    billableUncachedInputTokens +
    billableCachedInputTokens +
    billableCacheWriteTokens +
    billableOutputTokens +
    billableReasoningTokens;

  const appliedRates = resolveAppliedRates(model, inputs);

  // BUG 03 FIX: Unknown / Enterprise / Deprecated pricing returns Quote Required (null costs!)
  if (!appliedRates) {
    const statusLabel =
      model.pricingStatus === 'DEPRECATED'
        ? 'deprecated/retired'
        : model.pricingStatus === 'ENTERPRISE_QUOTE'
        ? 'an Enterprise Quote model'
        : 'unavailable/unpriced';
    warnings.push({
      field: 'modelId',
      severity: 'warning',
      message: `${model.modelName} is ${statusLabel}. Financial results are hidden to avoid misleading $0 estimates. Enable Custom Price Override to enter a contracted rate.`,
    });

    return {
      model,
      isQuoteRequired: true,
      appliedRates: null,
      dailyRequests,
      monthlyRequests,
      yearlyRequests,
      operatingDaysPerMonth,
      billableUncachedInputTokens,
      billableCachedInputTokens,
      billableCacheWriteTokens,
      billableOutputTokens,
      billableReasoningTokens,
      totalTokensPerRequest,
      monthlyInputTokens: billableUncachedInputTokens * monthlyRequests,
      monthlyOutputTokens: billableOutputTokens * monthlyRequests,
      monthlyCachedTokens: billableCachedInputTokens * monthlyRequests,
      monthlyReasoningTokens: billableReasoningTokens * monthlyRequests,
      costPerRequestInput: 0,
      costPerRequestCached: 0,
      costPerRequestCacheWrite: 0,
      costPerRequestOutput: 0,
      costPerRequestReasoning: 0,
      costPerRequestVariable: 0,
      costPerRequestTotal: null,
      monthlyInputCost: 0,
      monthlyCachedCost: 0,
      monthlyCacheWriteCost: 0,
      monthlyOutputCost: 0,
      monthlyReasoningCost: 0,
      monthlyVariableCost: 0,
      monthlyFixedCost: nonNegative(inputs.fixedMonthlyCost),
      monthlyTotalCost: null,
      dailyCost: null,
      yearlyCost: null,
      effectiveBlendedPer1M: null,
      estimatedMonthlySavingsVsStandard: 0,
      contextUtilizationPercent: null,
      warnings,
    };
  }

  if (model.pricingStatus === 'UNVERIFIED' && !appliedRates.isCustomOverride) {
    warnings.push({
      field: 'modelId',
      severity: 'info',
      message: `${model.modelName} pricing is marked UNVERIFIED. Confirm with the provider before production budgeting.`,
    });
  }
  if (appliedRates.isLongContextApplied && appliedRates.activeTierLabel) {
    warnings.push({
      field: 'contextSizeTokens',
      severity: 'info',
      message: `Context pricing tier applied: ${appliedRates.activeTierLabel}.`,
    });
  }
  if (inputs.useBatchPricing && !model.batchPricing.supported) {
    warnings.push({
      field: 'useBatchPricing',
      severity: 'warning',
      message: `${model.modelName} does not list an official Batch API discount; standard rate applied.`,
    });
  }

  const effectiveContext = Math.max(nonNegative(inputs.contextSizeTokens), rawInput);
  let contextUtilizationPercent: number | null = null;
  if (model.contextWindow && model.contextWindow > 0) {
    contextUtilizationPercent = (effectiveContext / model.contextWindow) * 100;
    if (effectiveContext > model.contextWindow) {
      warnings.push({
        field: 'contextSizeTokens',
        severity: 'error',
        message: `Context size (${effectiveContext.toLocaleString('en-US')}) exceeds ${model.modelName}'s limit (${model.contextWindow.toLocaleString('en-US')}).`,
      });
    }
  }

  const costPerRequestInput = tokenCost(billableUncachedInputTokens, appliedRates.inputPrice);
  const costPerRequestCached = tokenCost(billableCachedInputTokens, appliedRates.cachedInputPrice);
  const costPerRequestCacheWrite = tokenCost(billableCacheWriteTokens, appliedRates.cacheWritePrice);
  const costPerRequestOutput = tokenCost(billableOutputTokens, appliedRates.outputPrice);
  const effectiveReasoningRate =
    model.reasoningBillingPolicy === 'separate_rate' || appliedRates.isCustomOverride
      ? appliedRates.reasoningOutputPrice
      : appliedRates.outputPrice;
  const costPerRequestReasoning = tokenCost(billableReasoningTokens, effectiveReasoningRate);

  const costPerRequestVariable = preciseSum([
    costPerRequestInput,
    costPerRequestCached,
    costPerRequestCacheWrite,
    costPerRequestOutput,
    costPerRequestReasoning,
  ]);

  const monthlyFixedCost = nonNegative(inputs.fixedMonthlyCost);
  const monthlyInputCost = costPerRequestInput * monthlyRequests;
  const monthlyCachedCost = costPerRequestCached * monthlyRequests;
  const monthlyCacheWriteCost = costPerRequestCacheWrite * monthlyRequests;
  const monthlyOutputCost = costPerRequestOutput * monthlyRequests;
  const monthlyReasoningCost = costPerRequestReasoning * monthlyRequests;
  const monthlyVariableCost = preciseSum([
    monthlyInputCost,
    monthlyCachedCost,
    monthlyCacheWriteCost,
    monthlyOutputCost,
    monthlyReasoningCost,
  ]);
  const monthlyTotalCost = monthlyVariableCost + monthlyFixedCost;

  const costPerRequestTotal =
    monthlyRequests > 0 ? costPerRequestVariable + safeDivide(monthlyFixedCost, monthlyRequests) : 0;

  const dailyCost = costPerRequestVariable * dailyRequests + safeDivide(monthlyFixedCost, operatingDaysPerMonth);
  const yearlyCost = costPerRequestVariable * yearlyRequests + monthlyFixedCost * MONTHS_PER_YEAR;
  const monthlyTotalTokens = totalTokensPerRequest * monthlyRequests;
  const effectiveBlendedPer1M = safeDivide(monthlyVariableCost * 1_000_000, monthlyTotalTokens);

  const baselineRates = resolveAppliedRates(model, {
    ...inputs,
    useBatchPricing: false,
    offPeakTrafficPercent: 0,
  });
  const baselineRequestCost = baselineRates
    ? preciseSum([
        tokenCost(rawInput, baselineRates.inputPrice),
        tokenCost(billableOutputTokens + billableReasoningTokens, baselineRates.outputPrice),
      ])
    : costPerRequestVariable;
  const estimatedMonthlySavingsVsStandard = Math.max(
    0,
    baselineRequestCost * monthlyRequests - monthlyVariableCost
  );

  return {
    model,
    isQuoteRequired: false,
    appliedRates,
    dailyRequests,
    monthlyRequests,
    yearlyRequests,
    operatingDaysPerMonth,
    billableUncachedInputTokens,
    billableCachedInputTokens,
    billableCacheWriteTokens,
    billableOutputTokens,
    billableReasoningTokens,
    totalTokensPerRequest,
    monthlyInputTokens: billableUncachedInputTokens * monthlyRequests,
    monthlyOutputTokens: billableOutputTokens * monthlyRequests,
    monthlyCachedTokens: billableCachedInputTokens * monthlyRequests,
    monthlyReasoningTokens: billableReasoningTokens * monthlyRequests,
    costPerRequestInput,
    costPerRequestCached,
    costPerRequestCacheWrite,
    costPerRequestOutput,
    costPerRequestReasoning,
    costPerRequestVariable,
    costPerRequestTotal,
    monthlyInputCost,
    monthlyCachedCost,
    monthlyCacheWriteCost,
    monthlyOutputCost,
    monthlyReasoningCost,
    monthlyVariableCost,
    monthlyFixedCost,
    monthlyTotalCost,
    dailyCost,
    yearlyCost,
    effectiveBlendedPer1M,
    estimatedMonthlySavingsVsStandard,
    contextUtilizationPercent,
    warnings,
  };
}

export interface ComparisonRow {
  model: ModelPricingEntry;
  result: ModelCostResults;
  deltaVsSelectedMonthly: number | null;
  deltaPercent: number | null;
  isSelected: boolean;
  isCheapest: boolean;
}

/**
 * Compares supplied models on the exact same workload (Module B).
 * Unpriced / Enterprise Quote / Deprecated models are excluded from lowest-price ranking
 * and NEVER falsely ranked as $0.00!
 */
export function compareModels(
  inputs: ModelCostInputs,
  modelsToCompare: readonly ModelPricingEntry[]
): ComparisonRow[] {
  const selected = calculateModelCosts(inputs, modelsToCompare);
  const selectedMonthly = selected.monthlyTotalCost;

  const priced = modelsToCompare
    .filter(m => isPricedModel(m))
    .map(model => {
      const result = calculateModelCosts(
        { ...inputs, modelId: model.id, customOverride: undefined },
        modelsToCompare
      );
      const modelMonthly = result.monthlyTotalCost;
      const deltaVsSelectedMonthly =
        modelMonthly !== null && selectedMonthly !== null ? modelMonthly - selectedMonthly : null;
      const deltaPercent =
        deltaVsSelectedMonthly !== null && selectedMonthly && selectedMonthly > 0
          ? (deltaVsSelectedMonthly / selectedMonthly) * 100
          : null;
      return {
        model,
        result,
        deltaVsSelectedMonthly,
        deltaPercent,
        isSelected: model.id === selected.model.id,
        isCheapest: false,
      };
    })
    .sort((a, b) => (a.result.monthlyTotalCost ?? Infinity) - (b.result.monthlyTotalCost ?? Infinity));

  if (priced.length > 0 && priced[0].result.monthlyTotalCost !== null) {
    priced[0].isCheapest = true;
  }

  return priced;
}

export { clamp };
