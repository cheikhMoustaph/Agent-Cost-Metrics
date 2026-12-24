/**
 * CM. Agent Cost Calculator — Multi-Currency Formatting
 *
 * Internal calculations are ALWAYS performed in USD (matching official provider billing).
 * Conversion rates below are ILLUSTRATIVE reference rates editable by the user.
 * No silent claims of live FX feeds.
 */

import { safeNumber } from './decimal';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'MAD' | 'MRU';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  /** Illustrative default rate: 1 USD = rateInCurrency */
  defaultRateFromUsd: number;
  isReferenceOnly: boolean;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', label: 'US Dollar (USD)', defaultRateFromUsd: 1, isReferenceOnly: false },
  EUR: { code: 'EUR', symbol: '€', label: 'Euro (EUR)', defaultRateFromUsd: 0.92, isReferenceOnly: true },
  GBP: { code: 'GBP', symbol: '£', label: 'British Pound (GBP)', defaultRateFromUsd: 0.79, isReferenceOnly: true },
  MAD: { code: 'MAD', symbol: 'DH', label: 'Moroccan Dirham (MAD)', defaultRateFromUsd: 9.85, isReferenceOnly: true },
  MRU: { code: 'MRU', symbol: 'MRU', label: 'Mauritanian Ouguiya (MRU)', defaultRateFromUsd: 39.5, isReferenceOnly: true },
};

export function convertFromUsd(usdAmount: number, currency: CurrencyCode, customRate?: number): number {
  const rate =
    currency === 'USD'
      ? 1
      : customRate && Number.isFinite(customRate) && customRate > 0
      ? customRate
      : CURRENCIES[currency].defaultRateFromUsd;
  return safeNumber(usdAmount, 0) * rate;
}

export function formatMoney(
  usdAmount: number,
  currency: CurrencyCode = 'USD',
  options?: { locale?: string; customRate?: number; compact?: boolean; forceDecimals?: number }
): string {
  const val = convertFromUsd(usdAmount, currency, options?.customRate);
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  const locale = options?.locale ?? 'en-US';

  if (options?.forceDecimals !== undefined) {
    return formatWithIntl(val, currency, locale, options.forceDecimals, options.forceDecimals);
  }

  if (options?.compact && abs >= 1000) {
    const cfg = CURRENCIES[currency];
    const compactNum = new Intl.NumberFormat(locale, {
      notation: 'compact',
      maximumFractionDigits: 2,
    }).format(abs);
    return `${sign}${cfg.symbol}${compactNum}`;
  }

  if (abs > 0 && abs < 0.0001) {
    const cfg = CURRENCIES[currency];
    return `${sign}${cfg.symbol}${abs.toFixed(6)}`;
  }
  if (abs > 0 && abs < 0.01) {
    const cfg = CURRENCIES[currency];
    return `${sign}${cfg.symbol}${abs.toFixed(4)}`;
  }

  return formatWithIntl(val, currency, locale, 2, 2);
}

function formatWithIntl(
  value: number,
  currency: CurrencyCode,
  locale: string,
  minFrac: number,
  maxFrac: number
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: minFrac,
      maximumFractionDigits: maxFrac,
    }).format(value);
  } catch {
    const cfg = CURRENCIES[currency];
    const sign = value < 0 ? '-' : '';
    return `${sign}${cfg.symbol}${Math.abs(value).toFixed(maxFrac)}`;
  }
}

export function formatCompactNumber(value: number, locale = 'en-US'): string {
  const n = safeNumber(value, 0);
  if (Math.abs(n) >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(n) >= 1_000) {
    return `${(n / 1_000).toFixed(1)}K`;
  }
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n);
}

export function formatNumber(value: number, locale = 'en-US', maxDecimals = 0): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: maxDecimals }).format(
    safeNumber(value, 0)
  );
}

export function formatPercent(value: number | null, decimals = 1): string {
  if (value === null || !Number.isFinite(value)) return 'N/A';
  return `${value.toFixed(decimals)}%`;
}
