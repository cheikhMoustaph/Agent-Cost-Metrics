/**
 * CM. Agent Cost Calculator — Module G: Agency Pricing Simulator
 *
 * Explicitly distinguishes **Gross Margin** from **Markup**:
 * - Target Gross Margin (`m` in [0, 99.9]%):
 *     Price  = Cost / (1 - m)
 *     Profit = Price - Cost
 *     Actual Margin = Profit / Price = m
 *     Equivalent Markup = Profit / Cost = m / (1 - m)
 *   Example: 50% margin on $1,000 cost => Price = $2,000 (100% markup!)
 *
 * - Target Markup (`k` >= 0%):
 *     Price  = Cost × (1 + k)
 *     Profit = Price - Cost
 *     Actual Markup = Profit / Cost = k
 *     Equivalent Margin = Profit / Price = k / (1 + k)
 *   Example: 50% markup on $1,000 cost => Price = $1,500 (33.33% margin!)
 */

import {
  MONTHS_PER_YEAR,
  clamp,
  nonNegative,
  preciseSum,
  safeDivide,
} from './decimal';

export type PricingStrategy = 'margin' | 'markup';

export interface AgencyInputs {
  strategy: PricingStrategy;
  // One-time implementation
  implementationHours: number;
  hourlyLaborRateUsd: number;
  setupThirdPartyCostsUsd: number;
  qaBufferPercent: number;
  // Monthly recurring delivery
  monthlyAiOperatingCostUsd: number;
  monthlyInfraCostUsd: number;
  monthlyMaintenanceHours: number;
  monthlySupportToolsCostUsd: number;
  // Pricing target
  targetMarginPercent: number; // used when strategy === 'margin' (capped < 99%)
  targetMarkupPercent: number; // used when strategy === 'markup'
  // Optional contract horizon
  contractMonths: number;
}

export interface AgencyPricingLine {
  cost: number;
  price: number;
  profit: number;
  actualMarginPercent: number | null;
  actualMarkupPercent: number | null;
}

export interface AgencyResults {
  strategy: PricingStrategy;
  // Cost basis
  implementationLaborCost: number;
  implementationBufferCost: number;
  implementationTotalCost: number;
  monthlyMaintenanceLaborCost: number;
  monthlyTotalCost: number;

  // Recommended pricing under selected strategy
  setup: AgencyPricingLine;
  monthlyRetainer: AgencyPricingLine;

  // Side-by-side comparison so users never confuse Margin vs Markup
  comparisonWithOppositeStrategy: {
    setupPriceIfOpposite: number;
    monthlyPriceIfOpposite: number;
    oppositeLabel: PricingStrategy;
    differenceSetup: number;
    differenceMonthly: number;
  };

  // Contract summary
  contractMonths: number;
  totalContractCost: number;
  totalContractRevenue: number;
  totalContractProfit: number;
  effectiveAnnualRetainerRevenue: number;
  isMarginClamped: boolean;
}

export const defaultAgencyInputs: AgencyInputs = {
  strategy: 'margin',
  implementationHours: 60,
  hourlyLaborRateUsd: 75,
  setupThirdPartyCostsUsd: 350,
  qaBufferPercent: 15,
  monthlyAiOperatingCostUsd: 180,
  monthlyInfraCostUsd: 75,
  monthlyMaintenanceHours: 6,
  monthlySupportToolsCostUsd: 45,
  targetMarginPercent: 50,
  targetMarkupPercent: 50,
  contractMonths: 12,
};

function priceFromMargin(cost: number, marginPercent: number): AgencyPricingLine {
  const c = nonNegative(cost);
  const m = clamp(marginPercent, 0, 99) / 100;
  const price = safeDivide(c, 1 - m);
  const profit = price - c;
  return {
    cost: c,
    price,
    profit,
    actualMarginPercent: price > 0 ? (profit / price) * 100 : null,
    actualMarkupPercent: c > 0 ? (profit / c) * 100 : null,
  };
}

function priceFromMarkup(cost: number, markupPercent: number): AgencyPricingLine {
  const c = nonNegative(cost);
  const k = nonNegative(markupPercent) / 100;
  const price = c * (1 + k);
  const profit = price - c;
  return {
    cost: c,
    price,
    profit,
    actualMarginPercent: price > 0 ? (profit / price) * 100 : null,
    actualMarkupPercent: c > 0 ? (profit / c) * 100 : null,
  };
}

export function calculateAgencyPricing(inputs: AgencyInputs): AgencyResults {
  const isMarginClamped = inputs.strategy === 'margin' && inputs.targetMarginPercent >= 99;

  const implementationLaborCost =
    nonNegative(inputs.implementationHours) * nonNegative(inputs.hourlyLaborRateUsd);
  const setupBase = implementationLaborCost + nonNegative(inputs.setupThirdPartyCostsUsd);
  const implementationBufferCost = setupBase * (clamp(inputs.qaBufferPercent, 0, 100) / 100);
  const implementationTotalCost = setupBase + implementationBufferCost;

  const monthlyMaintenanceLaborCost =
    nonNegative(inputs.monthlyMaintenanceHours) * nonNegative(inputs.hourlyLaborRateUsd);
  const monthlyTotalCost = preciseSum([
    nonNegative(inputs.monthlyAiOperatingCostUsd),
    nonNegative(inputs.monthlyInfraCostUsd),
    monthlyMaintenanceLaborCost,
    nonNegative(inputs.monthlySupportToolsCostUsd),
  ]);

  const setup =
    inputs.strategy === 'margin'
      ? priceFromMargin(implementationTotalCost, inputs.targetMarginPercent)
      : priceFromMarkup(implementationTotalCost, inputs.targetMarkupPercent);

  const monthlyRetainer =
    inputs.strategy === 'margin'
      ? priceFromMargin(monthlyTotalCost, inputs.targetMarginPercent)
      : priceFromMarkup(monthlyTotalCost, inputs.targetMarkupPercent);

  // Side-by-side comparison using the same numeric % under the opposite definition
  const oppositeLabel: PricingStrategy = inputs.strategy === 'margin' ? 'markup' : 'margin';
  const samePct =
    inputs.strategy === 'margin' ? inputs.targetMarginPercent : inputs.targetMarkupPercent;
  const oppSetup =
    oppositeLabel === 'margin'
      ? priceFromMargin(implementationTotalCost, samePct)
      : priceFromMarkup(implementationTotalCost, samePct);
  const oppMonthly =
    oppositeLabel === 'margin'
      ? priceFromMargin(monthlyTotalCost, samePct)
      : priceFromMarkup(monthlyTotalCost, samePct);

  const contractMonths = Math.max(1, Math.round(nonNegative(inputs.contractMonths)));
  const totalContractCost = implementationTotalCost + monthlyTotalCost * contractMonths;
  const totalContractRevenue = setup.price + monthlyRetainer.price * contractMonths;
  const totalContractProfit = totalContractRevenue - totalContractCost;

  return {
    strategy: inputs.strategy,
    implementationLaborCost,
    implementationBufferCost,
    implementationTotalCost,
    monthlyMaintenanceLaborCost,
    monthlyTotalCost,
    setup,
    monthlyRetainer,
    comparisonWithOppositeStrategy: {
      setupPriceIfOpposite: oppSetup.price,
      monthlyPriceIfOpposite: oppMonthly.price,
      oppositeLabel,
      differenceSetup: setup.price - oppSetup.price,
      differenceMonthly: monthlyRetainer.price - oppMonthly.price,
    },
    contractMonths,
    totalContractCost,
    totalContractRevenue,
    totalContractProfit,
    effectiveAnnualRetainerRevenue: monthlyRetainer.price * MONTHS_PER_YEAR,
    isMarginClamped,
  };
}
