/**
 * CM. Agent Cost Calculator — Module D: Automation Workflow Cost Engine
 *
 * Allows modeling multi-step workflows combining:
 * - n8n (self-hosted or cloud executions)
 * - Make (operations)
 * - Zapier (tasks)
 * - Custom Python worker steps
 * - Webhooks
 * - External APIs
 * - AI / LLM processing steps (linked directly to the Pricing Registry)
 * - Database read/write operations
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

export type WorkflowStepType =
  | 'n8n'
  | 'make'
  | 'zapier'
  | 'python'
  | 'webhook'
  | 'external_api'
  | 'ai_step'
  | 'database';

export interface WorkflowStep {
  id: string;
  name: string;
  type: WorkflowStepType;
  enabled: boolean;
  /** Number of times this step runs per workflow execution */
  executionsPerRun: number;
  /** Direct unit cost per execution (USD) for non-AI or API fee surcharge */
  unitCostUsd: number;
  /** Retry rate (%) on this specific step */
  retryRatePercent: number;
  /** AI-only fields (used when type === 'ai_step') */
  modelId?: string;
  inputTokens?: number;
  outputTokens?: number;
}

export interface WorkflowInputs {
  monthlyRuns: number;
  platformBaseMonthlyFee: number;
  steps: WorkflowStep[];
}

export interface WorkflowStepBreakdown {
  step: WorkflowStep;
  effectiveExecutionsPerMonth: number;
  monthlyUnitCost: number;
  monthlyAiCost: number;
  monthlyTotalCost: number;
  sharePercent: number;
}

export interface WorkflowResults {
  monthlyRuns: number;
  platformBaseMonthlyFee: number;
  stepsTotalMonthlyCost: number;
  monthlyTotalCost: number;
  yearlyTotalCost: number;
  costPerRun: number;
  stepBreakdowns: WorkflowStepBreakdown[];
  costByType: Record<WorkflowStepType, number>;
}

export const WORKFLOW_STEP_META: Record<
  WorkflowStepType,
  { label: string; defaultUnitCost: number; note: string }
> = {
  n8n: { label: 'n8n Workflow', defaultUnitCost: 0.0005, note: 'Typical self-hosted / cloud amortized execution cost' },
  make: { label: 'Make.com Op', defaultUnitCost: 0.0009, note: 'Illustrative ~$9/10k ops plan rate' },
  zapier: { label: 'Zapier Task', defaultUnitCost: 0.01, note: 'Illustrative ~$0.01/task tier; verify plan' },
  python: { label: 'Custom Python', defaultUnitCost: 0.0002, note: 'Compute time per worker invocation' },
  webhook: { label: 'Webhook', defaultUnitCost: 0.00005, note: 'Edge/ingress request cost' },
  external_api: { label: 'External API', defaultUnitCost: 0.002, note: 'Third-party SaaS/WhatsApp/CRM API fee' },
  ai_step: { label: 'AI / LLM Step', defaultUnitCost: 0, note: 'Calculated from Pricing Registry tokens' },
  database: { label: 'Database Op', defaultUnitCost: 0.0001, note: 'SQL/NoSQL/Vector read-write cost' },
};

export const defaultWorkflowInputs: WorkflowInputs = {
  monthlyRuns: 10_000,
  platformBaseMonthlyFee: 24,
  steps: [
    {
      id: 'wf-1',
      name: 'Incoming Webhook Trigger',
      type: 'webhook',
      enabled: true,
      executionsPerRun: 1,
      unitCostUsd: 0.00005,
      retryRatePercent: 0,
    },
    {
      id: 'wf-2',
      name: 'n8n Routing & Enrich',
      type: 'n8n',
      enabled: true,
      executionsPerRun: 2,
      unitCostUsd: 0.0005,
      retryRatePercent: 2,
    },
    {
      id: 'wf-3',
      name: 'LLM Classification & Reply',
      type: 'ai_step',
      enabled: true,
      executionsPerRun: 1,
      unitCostUsd: 0,
      retryRatePercent: 5,
      modelId: 'gpt-6-luna',
      inputTokens: 1600,
      outputTokens: 350,
    },
    {
      id: 'wf-4',
      name: 'CRM / External API Update',
      type: 'external_api',
      enabled: true,
      executionsPerRun: 1,
      unitCostUsd: 0.002,
      retryRatePercent: 5,
    },
    {
      id: 'wf-5',
      name: 'Log Conversation to DB',
      type: 'database',
      enabled: true,
      executionsPerRun: 2,
      unitCostUsd: 0.0001,
      retryRatePercent: 0,
    },
  ],
};

export function calculateWorkflowCosts(
  inputs: WorkflowInputs,
  customModels: readonly ModelPricingEntry[] = []
): WorkflowResults {
  const monthlyRuns = nonNegative(inputs.monthlyRuns);
  const platformBaseMonthlyFee = nonNegative(inputs.platformBaseMonthlyFee);

  const costByType: Record<WorkflowStepType, number> = {
    n8n: 0,
    make: 0,
    zapier: 0,
    python: 0,
    webhook: 0,
    external_api: 0,
    ai_step: 0,
    database: 0,
  };

  const preliminary = inputs.steps.map(step => {
    if (!step.enabled) {
      return {
        step,
        effectiveExecutionsPerMonth: 0,
        monthlyUnitCost: 0,
        monthlyAiCost: 0,
        monthlyTotalCost: 0,
      };
    }

    const retryMult = 1 + clampPercent(step.retryRatePercent, 200) / 100;
    const effectiveExecutionsPerMonth =
      monthlyRuns * nonNegative(step.executionsPerRun) * retryMult;

    const monthlyUnitCost = effectiveExecutionsPerMonth * nonNegative(step.unitCostUsd);

    let monthlyAiCost = 0;
    if (step.type === 'ai_step' && step.modelId) {
      const { model } = findModel(step.modelId, customModels);
      const perCallIn = tokenCost(nonNegative(step.inputTokens ?? 0), model.inputPrice);
      const perCallOut = tokenCost(nonNegative(step.outputTokens ?? 0), model.outputPrice);
      monthlyAiCost = effectiveExecutionsPerMonth * (perCallIn + perCallOut);
    }

    const monthlyTotalCost = monthlyUnitCost + monthlyAiCost;
    costByType[step.type] += monthlyTotalCost;

    return {
      step,
      effectiveExecutionsPerMonth,
      monthlyUnitCost,
      monthlyAiCost,
      monthlyTotalCost,
    };
  });

  const stepsTotalMonthlyCost = preciseSum(preliminary.map(p => p.monthlyTotalCost));
  const monthlyTotalCost = platformBaseMonthlyFee + stepsTotalMonthlyCost;
  const yearlyTotalCost = monthlyTotalCost * MONTHS_PER_YEAR;
  const costPerRun = safeDivide(monthlyTotalCost, monthlyRuns);

  const stepBreakdowns: WorkflowStepBreakdown[] = preliminary.map(item => ({
    ...item,
    sharePercent: safeDivide(item.monthlyTotalCost * 100, monthlyTotalCost),
  }));

  return {
    monthlyRuns,
    platformBaseMonthlyFee,
    stepsTotalMonthlyCost,
    monthlyTotalCost,
    yearlyTotalCost,
    costPerRun,
    stepBreakdowns,
    costByType,
  };
}
