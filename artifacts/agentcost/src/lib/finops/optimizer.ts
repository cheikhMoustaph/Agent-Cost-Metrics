/**
 * CM. Agent Cost Calculator V2.2 — Phase 7: Smart Model Optimizer Engine
 *
 * Rules & Integrity:
 * - Zero paid API calls — runs 100% deterministically in the browser.
 * - Filters strictly to models that satisfy required capabilities & context size.
 * - Never ranks "intelligence" by price and NEVER invents benchmark scores!
 * - Categories:
 *   1. BEST ECONOMY: Lowest verified estimated monthly cost satisfying requirements.
 *   2. BEST BALANCE: Verified model offering strong capability coverage + prompt caching/batch within budget.
 *   3. BEST PERFORMANCE: Explicitly displays "Insufficient performance data" unless
 *      comparable independent benchmark evidence exists (honest disclosure!).
 */

import { calculateModelCosts, ModelCostInputs } from './model-calculator';
import { Capability, Modality, ModelPricingEntry, isPricedModel } from './pricing';

export type BusinessActivity =
  | 'customer_support'
  | 'sales_whatsapp'
  | 'coding_agent'
  | 'research_rag'
  | 'document_finance'
  | 'general_saas';

export interface OptimizerInputs {
  activity: BusinessActivity;
  monthlyBudgetUsd: number;
  users: number;
  conversationsPerDay: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  requiredContextTokens: number;
  operatingDaysPerMonth: number;
  requireTools: boolean;
  requireReasoning: boolean;
  requireVision: boolean;
  requireBatch: boolean;
  requireCaching: boolean;
  verifiedOnly: boolean;
  language: 'en' | 'ar' | 'fr' | 'multilingual';
  latencyPreference: 'low' | 'balanced' | 'quality';
}

export interface OptimizerRecommendation {
  category: 'economy' | 'balance' | 'performance';
  model: ModelPricingEntry | null;
  monthlyCostUsd: number | null;
  yearlyCostUsd: number | null;
  withinBudget: boolean | null;
  savingsVsMedianUsd: number | null;
  whySelected: string;
  limitations: string[];
  alternatives: Array<{ model: ModelPricingEntry; monthlyCostUsd: number }>;
  insufficientDataMessage?: string;
}

export interface OptimizerResults {
  eligibleCount: number;
  excludedCount: number;
  medianMonthlyUsd: number | null;
  recommendations: {
    economy: OptimizerRecommendation;
    balance: OptimizerRecommendation;
    performance: OptimizerRecommendation;
  };
}

export const defaultOptimizerInputs: OptimizerInputs = {
  activity: 'customer_support',
  monthlyBudgetUsd: 300,
  users: 250,
  conversationsPerDay: 600,
  avgInputTokens: 2000,
  avgOutputTokens: 500,
  requiredContextTokens: 32000,
  operatingDaysPerMonth: 30,
  requireTools: true,
  requireReasoning: false,
  requireVision: false,
  requireBatch: false,
  requireCaching: true,
  verifiedOnly: true,
  language: 'multilingual',
  latencyPreference: 'balanced',
};

function matchesRequirements(model: ModelPricingEntry, inputs: OptimizerInputs): boolean {
  if (!isPricedModel(model)) return false;
  if (inputs.verifiedOnly && model.pricingStatus !== 'VERIFIED') return false;
  if (model.releaseStatus === 'DEPRECATED' || model.pricingStatus === 'DEPRECATED') return false;

  if (
    model.contextWindow !== null &&
    inputs.requiredContextTokens > model.contextWindow
  ) {
    return false;
  }

  const caps = new Set<Capability>(model.supportedCapabilities);
  const mods = new Set<Modality>(model.supportedModalities);

  if (inputs.requireTools && !caps.has('tool_calling')) return false;
  if (inputs.requireReasoning && !caps.has('reasoning')) return false;
  if (inputs.requireVision && !mods.has('image')) return false;
  if (inputs.requireBatch && !model.batchPricing.supported) return false;
  if (inputs.requireCaching && !caps.has('prompt_caching')) return false;

  return true;
}

export function runModelOptimizer(
  inputs: OptimizerInputs,
  allModels: readonly ModelPricingEntry[]
): OptimizerResults {
  const workloadBase: Omit<ModelCostInputs, 'modelId'> = {
    inputTokensPerRequest: inputs.avgInputTokens,
    outputTokensPerRequest: inputs.avgOutputTokens,
    cachedInputTokensPerRequest: inputs.requireCaching ? Math.round(inputs.avgInputTokens * 0.35) : 0,
    cacheWriteTokensPerRequest: 0,
    reasoningTokensPerRequest: 0,
    reasoningIncludedInOutput: false,
    contextSizeTokens: inputs.requiredContextTokens,
    volumeMode: 'daily',
    requestsPerDay: inputs.conversationsPerDay,
    monthlyRequests: inputs.conversationsPerDay * inputs.operatingDaysPerMonth,
    operatingDaysPerMonth: inputs.operatingDaysPerMonth,
    useBatchPricing: inputs.requireBatch,
    offPeakTrafficPercent: 0,
    fixedMonthlyCost: 0,
  };

  const candidates = allModels
    .filter(m => matchesRequirements(m, inputs))
    .map(model => {
      const calc = calculateModelCosts({ ...workloadBase, modelId: model.id }, allModels);
      return {
        model,
        monthly: calc.monthlyTotalCost ?? Infinity,
        yearly: calc.yearlyCost ?? Infinity,
      };
    })
    .filter(c => Number.isFinite(c.monthly))
    .sort((a, b) => a.monthly - b.monthly);

  const excludedCount = allModels.length - candidates.length;

  if (candidates.length === 0) {
    const empty: OptimizerRecommendation = {
      category: 'economy',
      model: null,
      monthlyCostUsd: null,
      yearlyCostUsd: null,
      withinBudget: null,
      savingsVsMedianUsd: null,
      whySelected: 'No models matched all selected filters and capability constraints.',
      limitations: ['Relax one or more strict capability toggles or uncheck "Verified Only".'],
      alternatives: [],
    };
    return {
      eligibleCount: 0,
      excludedCount,
      medianMonthlyUsd: null,
      recommendations: {
        economy: { ...empty, category: 'economy' },
        balance: { ...empty, category: 'balance' },
        performance: {
          ...empty,
          category: 'performance',
          insufficientDataMessage: 'Insufficient performance data',
        },
      },
    };
  }

  const midIdx = Math.floor(candidates.length / 2);
  const medianMonthlyUsd = candidates[midIdx].monthly;

  // 1. BEST ECONOMY — strictly lowest verified estimated cost
  const econ = candidates[0];
  const econLimits: string[] = [];
  if (econ.model.contextWindow === null) econLimits.push('Context window unlisted in official pricing doc.');
  if (econ.model.releaseStatus === 'LEGACY') econLimits.push('Legacy release — verify deprecation timeline.');
  if (!econ.model.batchPricing.supported) econLimits.push('No official Batch API discount listed.');

  const economyRec: OptimizerRecommendation = {
    category: 'economy',
    model: econ.model,
    monthlyCostUsd: econ.monthly,
    yearlyCostUsd: econ.yearly,
    withinBudget: econ.monthly <= inputs.monthlyBudgetUsd,
    savingsVsMedianUsd: Math.max(0, medianMonthlyUsd - econ.monthly),
    whySelected: `Lowest verified estimated cost (${econ.model.providerLabel} · ${econ.model.modelApiId}) satisfying all required capabilities.`,
    limitations: econLimits.length ? econLimits : ['Verify live rate limits and latency in your region before scaling.'],
    alternatives: candidates.slice(1, 4).map(c => ({ model: c.model, monthlyCostUsd: c.monthly })),
  };

  // 2. BEST BALANCE — capability breadth + cost within budget (NOT price = intelligence!)
  const withinBudget = candidates.filter(c => c.monthly <= inputs.monthlyBudgetUsd);
  const pool = withinBudget.length > 0 ? withinBudget : candidates;
  const scoredBalance = [...pool]
    .map(c => {
      const capScore =
        c.model.supportedCapabilities.length +
        c.model.supportedModalities.length +
        (c.model.contextWindow && c.model.contextWindow >= 500_000 ? 2 : 0) +
        (c.model.batchPricing.supported ? 1 : 0) +
        (c.model.releaseStatus === 'GA' ? 1 : 0);
      // Simple documented efficiency ratio: capability count / log10(cost + 10)
      const efficiency = capScore / Math.log10(c.monthly + 10);
      return { ...c, capScore, efficiency };
    })
    .sort((a, b) => b.efficiency - a.efficiency);

  const bal = scoredBalance[0];
  const balLimits: string[] = ['Selection weighs documented feature breadth against estimated cost — not benchmark intelligence.'];
  if (bal.monthly > inputs.monthlyBudgetUsd) balLimits.push('Exceeds your target monthly budget.');

  const balanceRec: OptimizerRecommendation = {
    category: 'balance',
    model: bal.model,
    monthlyCostUsd: bal.monthly,
    yearlyCostUsd: bal.yearly,
    withinBudget: bal.monthly <= inputs.monthlyBudgetUsd,
    savingsVsMedianUsd: Math.max(0, medianMonthlyUsd - bal.monthly),
    whySelected: `Broadest documented capability set (${bal.model.supportedCapabilities.length} capabilities, ${bal.model.supportedModalities.length} modalities) relative to estimated spend.`,
    limitations: balLimits,
    alternatives: scoredBalance.slice(1, 4).map(c => ({ model: c.model, monthlyCostUsd: c.monthly })),
  };

  // 3. BEST PERFORMANCE — HONEST DISCLOSURE (never invent benchmark scores or rank intelligence by price!)
  const performanceRec: OptimizerRecommendation = {
    category: 'performance',
    model: null,
    monthlyCostUsd: null,
    yearlyCostUsd: null,
    withinBudget: null,
    savingsVsMedianUsd: null,
    whySelected:
      'Independent, comparable benchmark scores are not bundled in this offline registry. CM. never ranks model intelligence by price or fabricates benchmark numbers.',
    limitations: [
      'Evaluate your top Economy and Balance candidates on your own domain evaluation set before finalizing.',
    ],
    alternatives: [],
    insufficientDataMessage: 'Insufficient performance data',
  };

  return {
    eligibleCount: candidates.length,
    excludedCount,
    medianMonthlyUsd,
    recommendations: {
      economy: economyRec,
      balance: balanceRec,
      performance: performanceRec,
    },
  };
}
