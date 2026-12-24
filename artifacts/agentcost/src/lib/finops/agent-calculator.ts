/**
 * CM. Agent Cost Calculator — Module C: AI Agent Operating Cost Engine
 *
 * Models multi-agent systems including:
 * - Number of agents
 * - Tasks per agent per month
 * - Model calls (steps) per task
 * - Context growth per step (exact arithmetic series: sum_{i=0}^{k-1} (base + i * growth))
 * - Prompt caching hit rate across repeated system/tool schemas
 * - Tool calls per task & unit cost per tool call
 * - Retry rate (%) amplifying model calls, tool calls, and memory retrievals
 * - Memory / RAG retrieval calls & vector DB fixed cost
 * - Orchestration overhead (% markup on compute + optional fixed monthly fee)
 * - Human-in-the-loop review (% of tasks reviewed × minutes × hourly labor rate)
 */

import {
  MONTHS_PER_YEAR,
  clampPercent,
  nonNegative,
  preciseSum,
  safeDivide,
  tokenCost,
} from './decimal';
import { ModelPricingEntry, findModel } from './pricing';

export interface AgentCostInputs {
  modelId: string;
  agentCount: number;
  tasksPerAgentPerMonth: number;
  modelCallsPerTask: number;
  baseInputTokensPerCall: number;
  /** Additional input tokens appended on each subsequent step within a task (context accumulation) */
  contextGrowthTokensPerCall: number;
  outputTokensPerCall: number;
  /** Fraction (0–95%) of base input tokens hitting prompt cache */
  cacheHitRatePercent: number;
  toolCallsPerTask: number;
  costPerToolCall: number;
  /** Expected retry rate (%) on failed model/tool steps (0–200%) */
  retryRatePercent: number;
  memoryRetrievalsPerTask: number;
  costPerMemoryRetrieval: number;
  fixedMemoryMonthlyCost: number;
  /** Orchestration platform overhead as % of LLM + tool + memory variable cost */
  orchestrationOverheadPercent: number;
  fixedOrchestrationMonthlyCost: number;
  /** Human review percentage of total tasks (0–100%) */
  humanReviewRatePercent: number;
  humanReviewMinutesPerTask: number;
  humanHourlyRateUsd: number;
}

export interface AgentCostResults {
  model: ModelPricingEntry;
  totalTasksPerMonth: number;
  retryMultiplier: number;
  effectiveModelCallsPerTask: number;
  effectiveToolCallsPerTask: number;
  avgInputTokensPerCall: number;
  inputTokensPerTask: number;
  outputTokensPerTask: number;
  monthlyInputTokens: number;
  monthlyCachedTokens: number;
  monthlyOutputTokens: number;

  // Monthly component costs
  monthlyLlmInputCost: number;
  monthlyLlmCachedCost: number;
  monthlyLlmOutputCost: number;
  monthlyLlmCost: number;
  monthlyToolCost: number;
  monthlyMemoryCost: number;
  monthlyOrchestrationCost: number;
  monthlyHumanReviewCost: number;

  // Aggregates
  costPerTask: number;
  costPerAgentPerMonth: number;
  monthlyTotalCost: number;
  yearlyTotalCost: number;
  llmSharePercent: number;
  humanReviewSharePercent: number;
}

export const defaultAgentCostInputs: AgentCostInputs = {
  modelId: 'claude-sonnet-5-6',
  agentCount: 3,
  tasksPerAgentPerMonth: 1500,
  modelCallsPerTask: 5,
  baseInputTokensPerCall: 1400,
  contextGrowthTokensPerCall: 350,
  outputTokensPerCall: 450,
  cacheHitRatePercent: 40,
  toolCallsPerTask: 3,
  costPerToolCall: 0.002,
  retryRatePercent: 12,
  memoryRetrievalsPerTask: 2,
  costPerMemoryRetrieval: 0.0005,
  fixedMemoryMonthlyCost: 25,
  orchestrationOverheadPercent: 8,
  fixedOrchestrationMonthlyCost: 49,
  humanReviewRatePercent: 10,
  humanReviewMinutesPerTask: 2,
  humanHourlyRateUsd: 25,
};

export function calculateAgentCosts(
  inputs: AgentCostInputs,
  customModels: readonly ModelPricingEntry[] = []
): AgentCostResults {
  const { model } = findModel(inputs.modelId, customModels);

  const agentCount = nonNegative(inputs.agentCount);
  const tasksPerAgent = nonNegative(inputs.tasksPerAgentPerMonth);
  const totalTasksPerMonth = agentCount * tasksPerAgent;

  const retryRate = clampPercent(inputs.retryRatePercent, 200) / 100;
  const retryMultiplier = 1 + retryRate;

  const baseCalls = nonNegative(inputs.modelCallsPerTask);
  const effectiveModelCallsPerTask = baseCalls * retryMultiplier;
  const effectiveToolCallsPerTask = nonNegative(inputs.toolCallsPerTask) * retryMultiplier;
  const effectiveMemoryRetrievalsPerTask =
    nonNegative(inputs.memoryRetrievalsPerTask) * retryMultiplier;

  // Exact arithmetic sum for context accumulation across base calls:
  // sum_{i=0}^{n-1} (base + i * growth) = n * base + growth * n * (n - 1) / 2
  const baseIn = nonNegative(inputs.baseInputTokensPerCall);
  const growth = nonNegative(inputs.contextGrowthTokensPerCall);
  const baseRunInputTokens =
    baseCalls > 0 ? baseCalls * baseIn + (growth * baseCalls * Math.max(0, baseCalls - 1)) / 2 : 0;
  const inputTokensPerTask = baseRunInputTokens * retryMultiplier;
  const avgInputTokensPerCall = safeDivide(inputTokensPerTask, effectiveModelCallsPerTask);
  const outputTokensPerTask = nonNegative(inputs.outputTokensPerCall) * effectiveModelCallsPerTask;

  const cacheHitFraction = clampPercent(inputs.cacheHitRatePercent, 95) / 100;
  const totalMonthlyInput = totalTasksPerMonth * inputTokensPerTask;
  const monthlyCachedTokens = totalMonthlyInput * cacheHitFraction;
  const monthlyInputTokens = Math.max(0, totalMonthlyInput - monthlyCachedTokens);
  const monthlyOutputTokens = totalTasksPerMonth * outputTokensPerTask;

  const cachedRate = model.cachedInputPrice ?? model.inputPrice;
  const monthlyLlmInputCost = tokenCost(monthlyInputTokens, model.inputPrice);
  const monthlyLlmCachedCost = tokenCost(monthlyCachedTokens, cachedRate);
  const monthlyLlmOutputCost = tokenCost(monthlyOutputTokens, model.outputPrice);
  const monthlyLlmCost = preciseSum([monthlyLlmInputCost, monthlyLlmCachedCost, monthlyLlmOutputCost]);

  const monthlyToolCost =
    totalTasksPerMonth * effectiveToolCallsPerTask * nonNegative(inputs.costPerToolCall);
  const monthlyMemoryVariable =
    totalTasksPerMonth * effectiveMemoryRetrievalsPerTask * nonNegative(inputs.costPerMemoryRetrieval);
  const monthlyMemoryCost = monthlyMemoryVariable + nonNegative(inputs.fixedMemoryMonthlyCost);

  const variableSubtotal = preciseSum([monthlyLlmCost, monthlyToolCost, monthlyMemoryVariable]);
  const orchestrationVariable =
    variableSubtotal * (clampPercent(inputs.orchestrationOverheadPercent, 200) / 100);
  const monthlyOrchestrationCost =
    orchestrationVariable + nonNegative(inputs.fixedOrchestrationMonthlyCost);

  const reviewedTasks = totalTasksPerMonth * (clampPercent(inputs.humanReviewRatePercent) / 100);
  const reviewHours = reviewedTasks * (nonNegative(inputs.humanReviewMinutesPerTask) / 60);
  const monthlyHumanReviewCost = reviewHours * nonNegative(inputs.humanHourlyRateUsd);

  const monthlyTotalCost = preciseSum([
    monthlyLlmCost,
    monthlyToolCost,
    monthlyMemoryCost,
    monthlyOrchestrationCost,
    monthlyHumanReviewCost,
  ]);
  const yearlyTotalCost = monthlyTotalCost * MONTHS_PER_YEAR;
  const costPerTask = safeDivide(monthlyTotalCost, totalTasksPerMonth);
  const costPerAgentPerMonth = safeDivide(monthlyTotalCost, agentCount);

  return {
    model,
    totalTasksPerMonth,
    retryMultiplier,
    effectiveModelCallsPerTask,
    effectiveToolCallsPerTask,
    avgInputTokensPerCall,
    inputTokensPerTask,
    outputTokensPerTask,
    monthlyInputTokens,
    monthlyCachedTokens,
    monthlyOutputTokens,
    monthlyLlmInputCost,
    monthlyLlmCachedCost,
    monthlyLlmOutputCost,
    monthlyLlmCost,
    monthlyToolCost,
    monthlyMemoryCost,
    monthlyOrchestrationCost,
    monthlyHumanReviewCost,
    costPerTask,
    costPerAgentPerMonth,
    monthlyTotalCost,
    yearlyTotalCost,
    llmSharePercent: safeDivide(monthlyLlmCost * 100, monthlyTotalCost),
    humanReviewSharePercent: safeDivide(monthlyHumanReviewCost * 100, monthlyTotalCost),
  };
}
