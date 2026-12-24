/**
 * CM. Agent Cost Calculator — Module H: Budget Planner & Sensitivity Engine
 *
 * Provides:
 * - 12-month projections with monthly usage growth rate
 * - Best-case, expected, and worst-case scenarios
 * - Budget threshold monitoring & breach month detection
 * - Sensitivity analysis across usage & token-ratio shocks
 */

import { clamp, nonNegative, preciseSum, safeDivide } from './decimal';

export interface BudgetPlannerInputs {
  baseMonthlyVariableCostUsd: number;
  baseMonthlyFixedCostUsd: number;
  monthlyGrowthRatePercent: number;
  bestCaseMultiplier: number;     // e.g., 0.75 (-25%)
  worstCaseMultiplier: number;    // e.g., 1.45 (+45%)
  monthlyBudgetThresholdUsd: number;
  horizonMonths: number;          // typically 12
}

export interface MonthlyProjectionPoint {
  month: number;
  label: string;
  growthFactor: number;
  bestCase: number;
  expected: number;
  worstCase: number;
  threshold: number;
  cumulativeExpected: number;
  exceedsThresholdExpected: boolean;
  exceedsThresholdWorst: boolean;
}

export interface SensitivityRow {
  label: string;
  multiplier: number;
  monthlyCostMonth1: number;
  annualExpectedCost: number;
  deltaVsBaselineAnnual: number;
}

export interface BudgetPlannerResults {
  projections: MonthlyProjectionPoint[];
  annualBestCase: number;
  annualExpected: number;
  annualWorstCase: number;
  peakMonthlyExpected: number;
  peakMonthlyWorst: number;
  firstBreachMonthExpected: number | null;
  firstBreachMonthWorst: number | null;
  budgetUtilizationMonth12Percent: number | null;
  sensitivity: SensitivityRow[];
}

export const defaultBudgetPlannerInputs: BudgetPlannerInputs = {
  baseMonthlyVariableCostUsd: 320,
  baseMonthlyFixedCostUsd: 140,
  monthlyGrowthRatePercent: 12,
  bestCaseMultiplier: 0.75,
  worstCaseMultiplier: 1.5,
  monthlyBudgetThresholdUsd: 1000,
  horizonMonths: 12,
};

export function calculateBudgetPlan(inputs: BudgetPlannerInputs): BudgetPlannerResults {
  const baseVar = nonNegative(inputs.baseMonthlyVariableCostUsd);
  const baseFix = nonNegative(inputs.baseMonthlyFixedCostUsd);
  const growth = clamp(inputs.monthlyGrowthRatePercent, -50, 300) / 100;
  const bestMult = nonNegative(inputs.bestCaseMultiplier);
  const worstMult = nonNegative(inputs.worstCaseMultiplier);
  const threshold = nonNegative(inputs.monthlyBudgetThresholdUsd);
  const months = Math.max(1, Math.min(36, Math.round(nonNegative(inputs.horizonMonths))));

  const projections: MonthlyProjectionPoint[] = [];
  let cumulativeExpected = 0;
  let firstBreachMonthExpected: number | null = null;
  let firstBreachMonthWorst: number | null = null;

  for (let m = 1; m <= months; m++) {
    const growthFactor = Math.pow(1 + growth, m - 1);
    const expectedVar = baseVar * growthFactor;
    const expected = expectedVar + baseFix;
    const bestCase = expectedVar * bestMult + baseFix;
    const worstCase = expectedVar * worstMult + baseFix;

    cumulativeExpected += expected;
    const exceedsExpected = threshold > 0 && expected > threshold;
    const exceedsWorst = threshold > 0 && worstCase > threshold;

    if (exceedsExpected && firstBreachMonthExpected === null) {
      firstBreachMonthExpected = m;
    }
    if (exceedsWorst && firstBreachMonthWorst === null) {
      firstBreachMonthWorst = m;
    }

    projections.push({
      month: m,
      label: `M${m}`,
      growthFactor,
      bestCase,
      expected,
      worstCase,
      threshold,
      cumulativeExpected,
      exceedsThresholdExpected: exceedsExpected,
      exceedsThresholdWorst: exceedsWorst,
    });
  }

  const annualBestCase = preciseSum(projections.map(p => p.bestCase));
  const annualExpected = preciseSum(projections.map(p => p.expected));
  const annualWorstCase = preciseSum(projections.map(p => p.worstCase));
  const peakMonthlyExpected = projections[projections.length - 1]?.expected ?? 0;
  const peakMonthlyWorst = projections[projections.length - 1]?.worstCase ?? 0;

  const budgetUtilizationMonth12Percent =
    threshold > 0 ? safeDivide(peakMonthlyExpected * 100, threshold) : null;

  const shockFactors = [
    { label: '-30% Usage / Better Caching', multiplier: 0.7 },
    { label: '-15% Usage / Prompt Trim', multiplier: 0.85 },
    { label: 'Baseline (Expected)', multiplier: 1.0 },
    { label: '+25% Output Growth', multiplier: 1.25 },
    { label: '+50% Retry / Traffic Spike', multiplier: 1.5 },
    { label: '2× Viral Traffic Surge', multiplier: 2.0 },
  ];

  const sensitivity: SensitivityRow[] = shockFactors.map(s => {
    const annual = preciseSum(
      projections.map(p => (p.expected - baseFix) * s.multiplier + baseFix)
    );
    return {
      label: s.label,
      multiplier: s.multiplier,
      monthlyCostMonth1: baseVar * s.multiplier + baseFix,
      annualExpectedCost: annual,
      deltaVsBaselineAnnual: annual - annualExpected,
    };
  });

  return {
    projections,
    annualBestCase,
    annualExpected,
    annualWorstCase,
    peakMonthlyExpected,
    peakMonthlyWorst,
    firstBreachMonthExpected,
    firstBreachMonthWorst,
    budgetUtilizationMonth12Percent,
    sensitivity,
  };
}
