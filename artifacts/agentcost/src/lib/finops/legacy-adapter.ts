/**
 * CM. Agent Cost Calculator — Backward-Compatible Legacy Adapter
 * Preserves compatibility with existing AgentCost.io shareable URL parameters
 * (`?u=100&r=3&s=5&ti=1200&to=500&m=gpt-4o-mini...`) while validating finite bounds.
 */

import { DAYS_PER_MONTH_STANDARD, DAYS_PER_YEAR, MONTHS_PER_YEAR, nonNegative, safeDivide } from './decimal';
import { findModel, tokenCostFromModel } from './legacy-helpers';

export interface LegacyCalculatorInputs {
  users: number;
  runsPerUserPerDay: number;
  stepsPerRun: number;
  inputTokensPerStep: number;
  outputTokensPerStep: number;
  modelId: string;
  toolCostPerRun: number;
  memoryCostPerMonth: number;
  workflowCostPerRun: number;
}

export interface LegacyCalculationResults {
  dailyRuns: number;
  monthlyRuns: number;
  yearlyRuns: number;
  tokensPerRunInput: number;
  tokensPerRunOutput: number;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  inputCost: number;
  outputCost: number;
  toolCost: number;
  workflowCost: number;
  memoryCost: number;
  monthlyCost: number;
  dailyCost: number;
  yearlyCost: number;
  costPerRun: number;
  costPerUserPerMonth: number;
}

export const defaultLegacyInputs: LegacyCalculatorInputs = {
  users: 100,
  runsPerUserPerDay: 3,
  stepsPerRun: 5,
  inputTokensPerStep: 1200,
  outputTokensPerStep: 500,
  modelId: 'gpt-6-luna',
  toolCostPerRun: 0.002,
  memoryCostPerMonth: 5,
  workflowCostPerRun: 0.001,
};

export function calculateLegacyCosts(inputs: LegacyCalculatorInputs): LegacyCalculationResults {
  const { model } = findModel(inputs.modelId);
  const users = nonNegative(inputs.users);
  const runsPerDay = nonNegative(inputs.runsPerUserPerDay);
  const steps = nonNegative(inputs.stepsPerRun);

  const dailyRuns = users * runsPerDay;
  const monthlyRuns = dailyRuns * DAYS_PER_MONTH_STANDARD;
  const yearlyRuns = dailyRuns * DAYS_PER_YEAR;

  const tokensPerRunInput = steps * nonNegative(inputs.inputTokensPerStep);
  const tokensPerRunOutput = steps * nonNegative(inputs.outputTokensPerStep);

  const monthlyInputTokens = monthlyRuns * tokensPerRunInput;
  const monthlyOutputTokens = monthlyRuns * tokensPerRunOutput;

  const { inputCost, outputCost } = tokenCostFromModel(monthlyInputTokens, monthlyOutputTokens, model);
  const toolCost = monthlyRuns * nonNegative(inputs.toolCostPerRun);
  const workflowCost = monthlyRuns * nonNegative(inputs.workflowCostPerRun);
  const memoryCost = nonNegative(inputs.memoryCostPerMonth);

  const variableMonthly = inputCost + outputCost + toolCost + workflowCost;
  const monthlyCost = variableMonthly + memoryCost;
  const dailyCost = safeDivide(variableMonthly, DAYS_PER_MONTH_STANDARD) + safeDivide(memoryCost, DAYS_PER_MONTH_STANDARD);
  // Fixed monthly memory scales by 12 months (fixing the original 365/30 bug!)
  const yearlyCost = safeDivide(variableMonthly, DAYS_PER_MONTH_STANDARD) * DAYS_PER_YEAR + memoryCost * MONTHS_PER_YEAR;

  return {
    dailyRuns,
    monthlyRuns,
    yearlyRuns,
    tokensPerRunInput,
    tokensPerRunOutput,
    monthlyInputTokens,
    monthlyOutputTokens,
    inputCost,
    outputCost,
    toolCost,
    workflowCost,
    memoryCost,
    monthlyCost,
    dailyCost,
    yearlyCost,
    costPerRun: safeDivide(monthlyCost, monthlyRuns),
    costPerUserPerMonth: safeDivide(monthlyCost, users),
  };
}
