/**
 * CM. Agent Cost Calculator — Module A: AI Model Cost Calculator Engine
 *
 * Key Financial Rules & Double-Counting Protections:
 * 1. Cached input tokens are subtracted from total input tokens:
 *    `uncachedInputTokens = max(0, totalInputTokens - cachedInputTokens)`
 *    Users can never accidentally pay both full input + cached rate on the same token.
 * 2. Reasoning/thinking tokens:
 *    - If `model.reasoningBilledSeparately === false` (OpenAI, Anthropic, Gemini, xAI, DeepSeek, Mistral):
 *      reasoning tokens are billed at the output rate (`outputTokens + reasoningTokens` total output tokens).
 *      If the user specifies `reasoningIncludedInOutput = true`, we do NOT double-count them!
 *    - If `model.reasoningBilledSeparately === true`:
 *      reasoning tokens are multiplied by `model.reasoningOutputPrice ?? model.outputPrice`.
 * 3. Long-context tiering:
 *    When `contextSizeTokens` (or `inputTokensPerRequest`) >= `model.longContextThreshold`,
 *    long-context input/output/cached rates are automatically applied.
 * 4. Batch API pricing:
 *    Applies `model.batchDiscountPercent` only when `useBatchPricing === true && model.batchSupported`.
 * 5. Off-Peak blend (DeepSeek):
 *    Weighted average multiplier based on `offPeakTrafficPercent` (0–100%).
 * 6. Fixed vs Variable annualization:
 *    - Variable costs scale strictly by calendar days: `yearlyVariable = dailyVariable * 365`.
 *    - Fixed monthly costs scale strictly by months: `yearlyFixed = monthlyFixed * 12`.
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
import { ModelPricingEntry, findModel } from './pricing';

export type VolumeMode = 'daily' | 'monthly';

export interface CustomPriceOverride {
  enabled: boolean;
  inputPrice: number;
  outputPrice: number;
  cachedInputPrice?: number;
  reasoningOutputPrice?: number;
}

export interface ModelCostInputs {
  modelId: string;
  inputTokensPerRequest: number;
  outputTokensPerRequest: number;
  cachedInputTokensPerRequest: number;
  cacheWriteTokensPerRequest: number;
  reasoningTokensPerRequest: number;
  /** True when `outputTokensPerRequest` ALREADY includes `reasoningTokensPerRequest` */
  reasoningIncludedInOutput: boolean;
  /** Maximum prompt/context window per request (defaults to inputTokensPerRequest if 0) */
  contextSizeTokens: number;
  volumeMode: VolumeMode;
  requestsPerDay: number;
  monthlyRequests: number;
  useBatchPricing: boolean;
  /** Percentage (0–100) of traffic running in off-peak hours (used for DeepSeek) */
  offPeakTrafficPercent: number;
  /** Optional fixed monthly overhead attached to this workload (e.g. dedicated endpoint) */
  fixedMonthlyCost: number;
  /** Optional per-model price override */
  customOverride?: CustomPriceOverride;
}

export interface AppliedRates {
  inputPrice: number;
  outputPrice: number;
  cachedInputPrice: number;
  cacheWritePrice: number;
  reasoningOutputPrice: number;
  isLongContextApplied: boolean;
  batchDiscountAppliedPercent: number;
  offPeakDiscountAppliedPercent: number;
  isCustomOverride: boolean;
  effectiveMultiplier: number;
}

export interface ModelCostResults {
  model: ModelPricingEntry;
  appliedRates: AppliedRates;
  dailyRequests: number;
  monthlyRequests: number;
  yearlyRequests: number;

  // Per-request token breakdown (zero double counting)
  billableUncachedInputTokens: number;
  billableCachedInputTokens: number;
  billableCacheWriteTokens: number;
  billableOutputTokens: number;
  billableReasoningTokens: number;
  totalTokensPerRequest: number;

  // Monthly token totals
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  monthlyCachedTokens: number;
  monthlyReasoningTokens: number;

  // Per-request costs (USD)
  costPerRequestInput: number;
  costPerRequestCached: number;
  costPerRequestCacheWrite: number;
  costPerRequestOutput: number;
  costPerRequestReasoning: number;
  costPerRequestVariable: number;
  costPerRequestTotal: number;

  // Period totals (USD)
  monthlyInputCost: number;
  monthlyCachedCost: number;
  monthlyCacheWriteCost: number;
  monthlyOutputCost: number;
  monthlyReasoningCost: number;
  monthlyVariableCost: number;
  monthlyFixedCost: number;
  monthlyTotalCost: number;

  dailyCost: number;
  yearlyCost: number;

  /** Effective blended cost per 1M total tokens (variable token spend only) */
  effectiveBlendedPer1M: number;
  /** Estimated monthly savings from caching + batch + off-peak vs standard uncached rate */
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
  reasoningTokensPerRequest: 0,
  reasoningIncludedInOutput: false,
  contextSizeTokens: 8000,
  volumeMode: 'daily',
  requestsPerDay: 500,
  monthlyRequests: 15000,
  useBatchPricing: false,
  offPeakTrafficPercent: 0,
  fixedMonthlyCost: 0,
};

export function resolveAppliedRates(
  model: ModelPricingEntry,
  inputs: Pick<
    ModelCostInputs,
    'inputTokensPerRequest' | 'contextSizeTokens' | 'useBatchPricing' | 'offPeakTrafficPercent' | 'customOverride'
  >
): AppliedRates {
  const override = inputs.customOverride;
  const isCustomOverride = Boolean(override?.enabled);

  let baseInput = isCustomOverride ? nonNegative(override!.inputPrice) : nonNegative(model.inputPrice);
  let baseOutput = isCustomOverride ? nonNegative(override!.outputPrice) : nonNegative(model.outputPrice);
  let baseCached = isCustomOverride
    ? nonNegative(override?.cachedInputPrice ?? override!.inputPrice)
    : nonNegative(model.cachedInputPrice ?? model.inputPrice);
  const baseCacheWrite = isCustomOverride
    ? nonNegative(override!.inputPrice)
    : nonNegative(model.cacheWritePrice ?? model.inputPrice);
  let baseReasoning = isCustomOverride
    ? nonNegative(override?.reasoningOutputPrice ?? override!.outputPrice)
    : nonNegative(model.reasoningOutputPrice ?? model.outputPrice);

  const effectiveContext = Math.max(
    nonNegative(inputs.contextSizeTokens),
    nonNegative(inputs.inputTokensPerRequest)
  );

  let isLongContextApplied = false;
  if (
    !isCustomOverride &&
    model.longContextThreshold !== undefined &&
    effectiveContext >= model.longContextThreshold
  ) {
    isLongContextApplied = true;
    if (model.longContextInputPrice !== undefined) baseInput = nonNegative(model.longContextInputPrice);
    if (model.longContextOutputPrice !== undefined) baseOutput = nonNegative(model.longContextOutputPrice);
    if (model.longContextCachedInputPrice !== undefined) {
      baseCached = nonNegative(model.longContextCachedInputPrice);
    }
    baseReasoning = model.reasoningBilledSeparately ? baseReasoning : baseOutput;
  }

  // Batch discount
  const batchDiscountAppliedPercent =
    inputs.useBatchPricing && model.batchSupported && model.batchDiscountPercent
      ? clampPercent(model.batchDiscountPercent)
      : 0;
  const batchMultiplier = 1 - batchDiscountAppliedPercent / 100;

  // Off-peak blend (e.g. DeepSeek)
  const offPeakFraction = clampPercent(inputs.offPeakTrafficPercent) / 100;
  const offPeakDiscountMax = model.offPeakDiscountPercent ? clampPercent(model.offPeakDiscountPercent) : 0;
  const offPeakDiscountAppliedPercent = offPeakFraction * offPeakDiscountMax;
  const offPeakMultiplier = 1 - offPeakDiscountAppliedPercent / 100;

  const effectiveMultiplier = batchMultiplier * offPeakMultiplier;

  return {
    inputPrice: baseInput * effectiveMultiplier,
    outputPrice: baseOutput * effectiveMultiplier,
    cachedInputPrice: baseCached * effectiveMultiplier,
    cacheWritePrice: baseCacheWrite * effectiveMultiplier,
    reasoningOutputPrice: baseReasoning * effectiveMultiplier,
    isLongContextApplied,
    batchDiscountAppliedPercent,
    offPeakDiscountAppliedPercent,
    isCustomOverride,
    effectiveMultiplier,
  };
}

export function calculateModelCosts(
  inputs: ModelCostInputs,
  customModels: readonly ModelPricingEntry[] = []
): ModelCostResults {
  const { model, legacyNote, isFallback } = findModel(inputs.modelId, customModels);
  const warnings: ValidationIssue[] = [];

  if (legacyNote) {
    warnings.push({ field: 'modelId', severity: 'info', message: legacyNote });
  }
  if (isFallback) {
    warnings.push({
      field: 'modelId',
      severity: 'warning',
      message: `Model "${inputs.modelId}" not found; defaulted to ${model.name}.`,
    });
  }
  if (model.verificationStatus === 'enterprise' && !inputs.customOverride?.enabled) {
    warnings.push({
      field: 'modelId',
      severity: 'warning',
      message: `${model.name} requires an enterprise quote. Enable Custom Price Override to enter your contracted rate.`,
    });
  } else if (model.verificationStatus === 'unverified' && !inputs.customOverride?.enabled) {
    warnings.push({
      field: 'modelId',
      severity: 'info',
      message: `${model.name} pricing is marked unverified. Verify with the hosting provider before production budgeting.`,
    });
  }

  // Request volumes
  const dailyRequests =
    inputs.volumeMode === 'daily'
      ? nonNegative(inputs.requestsPerDay)
      : safeDivide(nonNegative(inputs.monthlyRequests), DAYS_PER_MONTH_STANDARD);
  const monthlyRequests =
    inputs.volumeMode === 'monthly'
      ? nonNegative(inputs.monthlyRequests)
      : dailyRequests * DAYS_PER_MONTH_STANDARD;
  const yearlyRequests = dailyRequests * DAYS_PER_YEAR;

  // Token accounting (preventing double-counting!)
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
    // User says outputTokensPerRequest already includes reasoning tokens
    billableReasoningTokens = Math.min(rawReasoning, rawOutput);
    billableOutputTokens = Math.max(0, rawOutput - billableReasoningTokens);
    if (rawReasoning > rawOutput) {
      warnings.push({
        field: 'reasoningTokensPerRequest',
        severity: 'warning',
        message: 'Reasoning tokens exceeded total output tokens while "Included in Output" is enabled; capped to prevent double-counting.',
      });
    }
  } else {
    billableOutputTokens = rawOutput;
    billableReasoningTokens = rawReasoning;
  }

  const appliedRates = resolveAppliedRates(model, inputs);
  if (appliedRates.isLongContextApplied) {
    warnings.push({
      field: 'contextSizeTokens',
      severity: 'info',
      message: `Long-context pricing tier applied (context ≥ ${model.longContextThreshold?.toLocaleString('en-US')} tokens).`,
    });
  }
  if (inputs.useBatchPricing && !model.batchSupported) {
    warnings.push({
      field: 'useBatchPricing',
      severity: 'warning',
      message: `${model.name} does not list an official Batch API discount; standard rate applied.`,
    });
  }

  // Context window overflow check
  const effectiveContext = Math.max(nonNegative(inputs.contextSizeTokens), rawInput);
  let contextUtilizationPercent: number | null = null;
  if (model.contextWindow && model.contextWindow > 0) {
    contextUtilizationPercent = (effectiveContext / model.contextWindow) * 100;
    if (effectiveContext > model.contextWindow) {
      warnings.push({
        field: 'contextSizeTokens',
        severity: 'error',
        message: `Context size (${effectiveContext.toLocaleString('en-US')}) exceeds ${model.name}'s verified limit (${model.contextWindow.toLocaleString('en-US')}).`,
      });
    }
  }

  // Per-request variable costs
  const costPerRequestInput = tokenCost(billableUncachedInputTokens, appliedRates.inputPrice);
  const costPerRequestCached = tokenCost(billableCachedInputTokens, appliedRates.cachedInputPrice);
  const costPerRequestCacheWrite = tokenCost(billableCacheWriteTokens, appliedRates.cacheWritePrice);
  const costPerRequestOutput = tokenCost(billableOutputTokens, appliedRates.outputPrice);
  // Reasoning billed at reasoningOutputPrice if separate, or outputPrice if bundled
  const effectiveReasoningRate = model.reasoningBilledSeparately || appliedRates.isCustomOverride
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

  // Consistent fixed vs variable annualization
  const dailyVariableCost = costPerRequestVariable * dailyRequests;
  const dailyFixedCost = safeDivide(monthlyFixedCost, DAYS_PER_MONTH_STANDARD);
  const dailyCost = dailyVariableCost + dailyFixedCost;
  const yearlyCost = costPerRequestVariable * yearlyRequests + monthlyFixedCost * MONTHS_PER_YEAR;

  const totalTokensPerRequest =
    billableUncachedInputTokens +
    billableCachedInputTokens +
    billableCacheWriteTokens +
    billableOutputTokens +
    billableReasoningTokens;

  const monthlyTotalTokens = totalTokensPerRequest * monthlyRequests;
  const effectiveBlendedPer1M = safeDivide(monthlyVariableCost * 1_000_000, monthlyTotalTokens);

  // Baseline uncached, non-batch, peak cost for savings comparison
  const baselineRates = resolveAppliedRates(model, {
    ...inputs,
    useBatchPricing: false,
    offPeakTrafficPercent: 0,
  });
  const baselineRequestCost = preciseSum([
    tokenCost(rawInput, baselineRates.inputPrice),
    tokenCost(billableOutputTokens + billableReasoningTokens, baselineRates.outputPrice),
  ]);
  const estimatedMonthlySavingsVsStandard = Math.max(
    0,
    (baselineRequestCost * monthlyRequests) - monthlyVariableCost
  );

  return {
    model,
    appliedRates,
    dailyRequests,
    monthlyRequests,
    yearlyRequests,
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

/**
 * Compares all supplied models on the exact same workload inputs (Module B).
 */
export function compareModels(
  inputs: ModelCostInputs,
  modelsToCompare: readonly ModelPricingEntry[]
): Array<{
  model: ModelPricingEntry;
  result: ModelCostResults;
  deltaVsSelectedMonthly: number;
  deltaPercent: number;
  isSelected: boolean;
  isCheapest: boolean;
}> {
  const selected = calculateModelCosts(inputs, modelsToCompare);
  const priced = modelsToCompare
    .filter(m => m.verificationStatus !== 'enterprise')
    .map(model => {
      const result = calculateModelCosts(
        {
          ...inputs,
          modelId: model.id,
          // Clear custom override when comparing across official catalog models
          customOverride: undefined,
        },
        modelsToCompare
      );
      const deltaVsSelectedMonthly = result.monthlyTotalCost - selected.monthlyTotalCost;
      const deltaPercent = safeDivide(deltaVsSelectedMonthly * 100, selected.monthlyTotalCost);
      return {
        model,
        result,
        deltaVsSelectedMonthly,
        deltaPercent,
        isSelected: model.id === selected.model.id,
        isCheapest: false,
      };
    })
    .sort((a, b) => a.result.monthlyTotalCost - b.result.monthlyTotalCost);

  if (priced.length > 0) {
    priced[0].isCheapest = true;
  }

  return priced;
}

/**
 * Keep unused clamp helper exported cleanly via decimal module.
 */
export { clamp };
