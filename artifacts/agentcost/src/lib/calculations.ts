import { ModelPricing, models } from './models';

export interface CalculatorInputs {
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

export interface CalculationResults {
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

export const defaultInputs: CalculatorInputs = {
  users: 100,
  runsPerUserPerDay: 3,
  stepsPerRun: 5,
  inputTokensPerStep: 1200,
  outputTokensPerStep: 500,
  modelId: 'gpt-4o-mini',
  toolCostPerRun: 0.002,
  memoryCostPerMonth: 5,
  workflowCostPerRun: 0.001,
};

export function calculateCosts(inputs: CalculatorInputs): CalculationResults {
  const model = models.find(m => m.id === inputs.modelId) || models[0];

  const dailyRuns = Math.max(0, inputs.users) * Math.max(0, inputs.runsPerUserPerDay);
  const monthlyRuns = dailyRuns * 30;
  const yearlyRuns = dailyRuns * 365;

  const tokensPerRunInput = Math.max(0, inputs.stepsPerRun) * Math.max(0, inputs.inputTokensPerStep);
  const tokensPerRunOutput = Math.max(0, inputs.stepsPerRun) * Math.max(0, inputs.outputTokensPerStep);

  const monthlyInputTokens = monthlyRuns * tokensPerRunInput;
  const monthlyOutputTokens = monthlyRuns * tokensPerRunOutput;

  const inputCost = (monthlyInputTokens / 1_000_000) * model.inputPrice;
  const outputCost = (monthlyOutputTokens / 1_000_000) * model.outputPrice;

  const toolCost = monthlyRuns * Math.max(0, inputs.toolCostPerRun);
  const workflowCost = monthlyRuns * Math.max(0, inputs.workflowCostPerRun);
  const memoryCost = Math.max(0, inputs.memoryCostPerMonth);

  const monthlyCost = inputCost + outputCost + toolCost + workflowCost + memoryCost;
  const dailyCost = monthlyCost / 30;
  const yearlyCost = dailyCost * 365;

  const costPerRun = monthlyRuns > 0 ? monthlyCost / monthlyRuns : 0;
  const costPerUserPerMonth = inputs.users > 0 ? monthlyCost / inputs.users : 0;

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
    costPerRun,
    costPerUserPerMonth,
  };
}

export function formatCurrency(value: number): string {
  if (value < 0.01 && value > 0) {
    return '$' + value.toFixed(4);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}
