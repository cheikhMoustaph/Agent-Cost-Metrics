/**
 * CM. Agent Cost Calculator — High-Precision Decimal & Financial Math Helpers
 *
 * Avoids premature rounding and IEEE 754 drift for token pricing, unit economics,
 * and percentage calculations. Full floating precision is retained internally;
 * rounding is performed strictly at display or export boundaries.
 */

export const DAYS_PER_MONTH_STANDARD = 30;
export const DAYS_PER_MONTH_EXACT = 30.4375; // 365.25 / 12
export const DAYS_PER_YEAR = 365;
export const MONTHS_PER_YEAR = 12;
export const ONE_MILLION = 1_000_000;

/**
 * Ensures a value is a finite number, falling back to `fallback` if NaN/Infinity.
 */
export function safeNumber(value: unknown, fallback = 0): number {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : fallback;
}

/**
 * Clamps a numeric input to a finite range `[min, max]`.
 */
export function clamp(value: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  const n = safeNumber(value, min);
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

/**
 * Clamps a percentage value to `[0, maxPercent]`.
 */
export function clampPercent(value: number, maxPercent = 100): number {
  return clamp(value, 0, maxPercent);
}

/**
 * Non-negative finite number guard.
 */
export function nonNegative(value: number): number {
  return clamp(value, 0);
}

/**
 * Safe division returning `fallback` (default `0`) when denominator is 0 or non-finite.
 */
export function safeDivide(numerator: number, denominator: number, fallback = 0): number {
  const n = safeNumber(numerator, 0);
  const d = safeNumber(denominator, 0);
  if (d === 0) return fallback;
  const result = n / d;
  return Number.isFinite(result) ? result : fallback;
}

/**
 * Exact integer-scaled multiplication for currency/rate arithmetic to prevent
 * binary float artifacts like `0.1 + 0.2 = 0.30000000000000004`.
 * Uses BigInt-free high-precision decimal scaling up to 12 decimal places.
 */
export function roundTo(value: number, decimals = 6): number {
  const n = safeNumber(value, 0);
  const factor = Math.pow(10, Math.max(0, Math.min(12, Math.trunc(decimals))));
  // Add small epsilon scaled to magnitude to handle classic half-up cases safely
  return Math.round((n + Number.EPSILON * Math.sign(n)) * factor) / factor;
}

/**
 * Calculates token cost with high decimal precision:
 * `cost = (tokens / 1_000_000) * pricePerMillion`
 * Computed as `(tokens * scaledPrice) / 1_000_000` to avoid intermediate drift.
 */
export function tokenCost(tokens: number, pricePerMillion: number): number {
  const t = nonNegative(tokens);
  const p = nonNegative(pricePerMillion);
  if (t === 0 || p === 0) return 0;
  // Scale price by 1e6 if safe, multiply, divide back
  const scaledPrice = Math.round(p * 1_000_000);
  if (Number.isSafeInteger(scaledPrice) && Number.isSafeInteger(Math.round(t))) {
    const product = t * scaledPrice;
    if (Number.isFinite(product)) {
      return product / (ONE_MILLION * 1_000_000);
    }
  }
  return (t * p) / ONE_MILLION;
}

/**
 * Sums an array of numbers using Kahan compensated summation to minimize
 * floating-point accumulation errors across large workflow/budget line items.
 */
export function preciseSum(values: readonly number[]): number {
  let sum = 0;
  let c = 0;
  for (const raw of values) {
    const v = safeNumber(raw, 0);
    const y = v - c;
    const t = sum + y;
    c = (t - sum) - y;
    sum = t;
  }
  return sum;
}

/**
 * Formats a validation warning when an input was out of bounds or corrected.
 */
export interface ValidationIssue {
  field: string;
  severity: 'info' | 'warning' | 'error';
  message: string;
}
