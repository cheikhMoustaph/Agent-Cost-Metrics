import { CalculatorInputs } from './calculations';

export interface Preset {
  id: string;
  name: string;
  description?: string;
  inputs: CalculatorInputs;
}

export const presets: Preset[] = [
  {
    id: 'customer-support',
    name: 'Customer Support Agent',
    inputs: {
      users: 1000,
      runsPerUserPerDay: 2,
      stepsPerRun: 4,
      inputTokensPerStep: 900,
      outputTokensPerStep: 350,
      modelId: 'gpt-4o-mini',
      toolCostPerRun: 0.001,
      memoryCostPerMonth: 10,
      workflowCostPerRun: 0.001,
    }
  },
  {
    id: 'research',
    name: 'Research Agent',
    inputs: {
      users: 100,
      runsPerUserPerDay: 5,
      stepsPerRun: 8,
      inputTokensPerStep: 2500,
      outputTokensPerStep: 1200,
      modelId: 'gpt-4o',
      toolCostPerRun: 0.005,
      memoryCostPerMonth: 15,
      workflowCostPerRun: 0.002,
    }
  },
  {
    id: 'sales',
    name: 'Sales Agent',
    inputs: {
      users: 300,
      runsPerUserPerDay: 4,
      stepsPerRun: 6,
      inputTokensPerStep: 1500,
      outputTokensPerStep: 600,
      modelId: 'claude-3-5-sonnet',
      toolCostPerRun: 0.003,
      memoryCostPerMonth: 12,
      workflowCostPerRun: 0.002,
    }
  },
  {
    id: 'coding',
    name: 'Coding Agent',
    inputs: {
      users: 50,
      runsPerUserPerDay: 8,
      stepsPerRun: 10,
      inputTokensPerStep: 4000,
      outputTokensPerStep: 2000,
      modelId: 'claude-3-5-sonnet',
      toolCostPerRun: 0.004,
      memoryCostPerMonth: 20,
      workflowCostPerRun: 0.002,
    }
  },
  {
    id: 'internal-workflow',
    name: 'Internal Workflow Agent',
    inputs: {
      users: 200,
      runsPerUserPerDay: 6,
      stepsPerRun: 5,
      inputTokensPerStep: 1000,
      outputTokensPerStep: 400,
      modelId: 'gpt-4o-mini',
      toolCostPerRun: 0.002,
      memoryCostPerMonth: 8,
      workflowCostPerRun: 0.001,
    }
  }
];
