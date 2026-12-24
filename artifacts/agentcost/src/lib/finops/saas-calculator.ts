/**
 * CM. Agent Cost Calculator — Module F: SaaS Unit Economics Engine
 *
 * Formulas:
 * - Subscription MRR = customers × pricePerCustomerPerMonth
 * - Usage-Based MRR  = customers × avgBillableUnitsPerCustomer × pricePerBillableUnit
 * - Total MRR        = Subscription MRR + Usage-Based MRR
 * - Payment Fees     = Total MRR × (paymentFeePercent / 100) + customers × fixedFeePerPayment
 * - Direct COGS      = AI Cost (variable) + Infra Cost (variable) + Direct Support + Payment Fees
 * - Gross Profit     = Total MRR - Direct COGS
 * - Gross Margin %   = (Gross Profit / Total MRR) × 100
 * - Contribution Margin / Customer = ARPU - Variable Cost per Customer
 * - Break-Even Customers = ceil(Fixed Monthly Costs / Contribution Margin per Customer)
 *   (returns `null` when Contribution Margin per Customer <= 0 — NEVER Infinity or NaN!)
 */

import {
  MONTHS_PER_YEAR,
  clampPercent,
  nonNegative,
  preciseSum,
  safeDivide,
} from './decimal';

export interface SaasInputs {
  customers: number;
  activeUsers: number;
  /** Monthly subscription price per paying customer (USD) */
  subscriptionPricePerCustomer: number;
  /** Optional usage-based revenue per customer per month (USD) */
  usageRevenuePerCustomer: number;
  /** Variable AI cost per paying customer per month (USD) */
  aiCostPerCustomer: number;
  /** Variable infra/bandwidth cost per paying customer per month (USD) */
  variableInfraPerCustomer: number;
  /** Payment processing percentage (e.g., 2.9% Stripe) */
  paymentFeePercent: number;
  /** Fixed monthly platform/infra/base fees (not per customer) */
  fixedInfraMonthly: number;
  /** Fixed monthly operating expenses (payroll, marketing, admin, tools) */
  fixedOpexMonthly: number;
  /** Support cost per customer per month (USD) */
  supportCostPerCustomer: number;
}

export interface SaasResults {
  customers: number;
  activeUsers: number;
  arpu: number;
  subscriptionMrr: number;
  usageMrr: number;
  totalMrr: number;
  arr: number;

  aiCogsMonthly: number;
  variableInfraCogsMonthly: number;
  supportCogsMonthly: number;
  paymentFeesMonthly: number;
  totalVariableCogsMonthly: number;
  fixedCogsMonthly: number;
  totalCogsMonthly: number;

  costPerCustomer: number;
  variableCostPerCustomer: number;
  costPerActiveUser: number;
  revenuePerActiveUser: number;

  grossProfitMonthly: number;
  grossMarginPercent: number | null;
  contributionMarginPerCustomer: number;
  contributionMarginPercent: number | null;

  operatingProfitMonthly: number;
  operatingProfitYearly: number;
  operatingMarginPercent: number | null;

  /** Null when unit contribution margin <= 0 (unprofitable unit economics) */
  breakEvenCustomers: number | null;
  isUnitEconomicsHealthy: boolean;
  isProfitable: boolean;
}

export const defaultSaasInputs: SaasInputs = {
  customers: 200,
  activeUsers: 1000,
  subscriptionPricePerCustomer: 49,
  usageRevenuePerCustomer: 8,
  aiCostPerCustomer: 4.5,
  variableInfraPerCustomer: 1.2,
  paymentFeePercent: 2.9,
  fixedInfraMonthly: 180,
  fixedOpexMonthly: 3500,
  supportCostPerCustomer: 1.5,
};

export function calculateSaasEconomics(inputs: SaasInputs): SaasResults {
  const customers = nonNegative(inputs.customers);
  const activeUsers = nonNegative(inputs.activeUsers);
  const subPrice = nonNegative(inputs.subscriptionPricePerCustomer);
  const usagePrice = nonNegative(inputs.usageRevenuePerCustomer);
  const arpu = subPrice + usagePrice;

  const subscriptionMrr = customers * subPrice;
  const usageMrr = customers * usagePrice;
  const totalMrr = subscriptionMrr + usageMrr;
  const arr = totalMrr * MONTHS_PER_YEAR;

  const feeRate = clampPercent(inputs.paymentFeePercent, 50) / 100;
  const paymentFeePerCustomer = arpu * feeRate;
  const variableCostPerCustomer = preciseSum([
    nonNegative(inputs.aiCostPerCustomer),
    nonNegative(inputs.variableInfraPerCustomer),
    nonNegative(inputs.supportCostPerCustomer),
    paymentFeePerCustomer,
  ]);

  const aiCogsMonthly = customers * nonNegative(inputs.aiCostPerCustomer);
  const variableInfraCogsMonthly = customers * nonNegative(inputs.variableInfraPerCustomer);
  const supportCogsMonthly = customers * nonNegative(inputs.supportCostPerCustomer);
  const paymentFeesMonthly = customers * paymentFeePerCustomer;
  const totalVariableCogsMonthly = preciseSum([
    aiCogsMonthly,
    variableInfraCogsMonthly,
    supportCogsMonthly,
    paymentFeesMonthly,
  ]);

  const fixedCogsMonthly = nonNegative(inputs.fixedInfraMonthly);
  const fixedOpexMonthly = nonNegative(inputs.fixedOpexMonthly);
  const totalCogsMonthly = totalVariableCogsMonthly + fixedCogsMonthly;
  const totalMonthlyCost = totalCogsMonthly + fixedOpexMonthly;

  const costPerCustomer = safeDivide(totalMonthlyCost, customers);
  const costPerActiveUser = safeDivide(totalMonthlyCost, activeUsers);
  const revenuePerActiveUser = safeDivide(totalMrr, activeUsers);

  const grossProfitMonthly = totalMrr - totalCogsMonthly;
  const grossMarginPercent = totalMrr > 0 ? (grossProfitMonthly / totalMrr) * 100 : null;

  const contributionMarginPerCustomer = arpu - variableCostPerCustomer;
  const contributionMarginPercent =
    arpu > 0 ? (contributionMarginPerCustomer / arpu) * 100 : null;

  const operatingProfitMonthly = totalMrr - totalMonthlyCost;
  const operatingProfitYearly = operatingProfitMonthly * MONTHS_PER_YEAR;
  const operatingMarginPercent =
    totalMrr > 0 ? (operatingProfitMonthly / totalMrr) * 100 : null;

  const totalFixedMonthly = fixedCogsMonthly + fixedOpexMonthly;
  let breakEvenCustomers: number | null = null;
  if (contributionMarginPerCustomer > 0) {
    breakEvenCustomers = Math.ceil(totalFixedMonthly / contributionMarginPerCustomer);
  }

  return {
    customers,
    activeUsers,
    arpu,
    subscriptionMrr,
    usageMrr,
    totalMrr,
    arr,
    aiCogsMonthly,
    variableInfraCogsMonthly,
    supportCogsMonthly,
    paymentFeesMonthly,
    totalVariableCogsMonthly,
    fixedCogsMonthly,
    totalCogsMonthly,
    costPerCustomer,
    variableCostPerCustomer,
    costPerActiveUser,
    revenuePerActiveUser,
    grossProfitMonthly,
    grossMarginPercent,
    contributionMarginPerCustomer,
    contributionMarginPercent,
    operatingProfitMonthly,
    operatingProfitYearly,
    operatingMarginPercent,
    breakEvenCustomers,
    isUnitEconomicsHealthy: contributionMarginPerCustomer > 0 && (grossMarginPercent ?? 0) >= 60,
    isProfitable: operatingProfitMonthly > 0,
  };
}
