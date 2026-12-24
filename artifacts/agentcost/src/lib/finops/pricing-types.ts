/**
 * CM. Agent Cost Calculator V2.2 — Strongly Typed Pricing Registry Schema
 *
 * Separates pricing data, provider policies, and boundary semantics from UI logic.
 * Key rule: Unknown or quote-required prices MUST be `null`, never `0`.
 */

export type ProviderId =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'xai'
  | 'deepseek'
  | 'mistral'
  | 'zai'
  | 'alibaba'
  | 'moonshot'
  | 'minimax'
  | 'cohere'
  | 'openrouter'
  | 'fireworks'
  | 'cerebras'
  | 'cloudflare'
  | 'together'
  | 'groq'
  | 'custom';

/** Explicit pricing verification & availability states (BUG 03 fix) */
export type PricingStatus =
  | 'VERIFIED'
  | 'UNVERIFIED'
  | 'CUSTOM'
  | 'FREE'
  | 'ENTERPRISE_QUOTE'
  | 'DEPRECATED'
  | 'UNAVAILABLE'
  | 'STALE';

export type ReleaseStatus = 'GA' | 'PREVIEW' | 'LEGACY' | 'DEPRECATED' | 'EXPERIMENTAL';

export type Modality = 'text' | 'image' | 'audio' | 'video' | 'pdf';

export type Capability =
  | 'tool_calling'
  | 'reasoning'
  | 'prompt_caching'
  | 'batch_api'
  | 'structured_outputs'
  | 'coding'
  | 'vision'
  | 'long_context'
  | 'off_peak_discount';

export type CacheWriteDuration = 'default' | '5m' | '30m' | '1h' | '12h';

export interface CacheWritePrices {
  default?: number | null;
  ttl5m?: number | null;
  ttl30m?: number | null;
  ttl1h?: number | null;
  ttl12h?: number | null;
}

/**
 * Context pricing tier with explicit inclusive/exclusive threshold semantics.
 * Fixes BUG 01 (OpenAI 272,000 is `gt`: >272,000) and
 * BUG 02 (Anthropic Haiku 5.5 100,000 is `gt`: >100,000).
 */
export interface ContextPricingTier {
  label: string;
  /** Minimum input tokens (inclusive or exclusive based on `minExclusive`) */
  minTokens: number;
  /** True means `tokens > minTokens`; false means `tokens >= minTokens` */
  minExclusive: boolean;
  /** Maximum input tokens (null = no upper bound) */
  maxTokens: number | null;
  /** True means `tokens < maxTokens`; false means `tokens <= maxTokens` */
  maxExclusive: boolean;
  inputPricePerMillion: number;
  outputPricePerMillion: number;
  cachedInputPricePerMillion: number | null;
  cacheWritePrices?: CacheWritePrices | null;
  reasoningOutputPricePerMillion?: number | null;
}

export interface PeakOffPeakSchedule {
  offPeakDiscountPercent: number;
  peakWindowsUtc: string; // e.g., "Mon-Fri 01:00-04:00 & 06:00-10:00 UTC"
  timezone: 'UTC';
  offPeakInputPricePerMillion: number;
  offPeakCachedInputPricePerMillion: number | null;
  offPeakOutputPricePerMillion: number;
  note: string;
}

export interface ModelPricingEntry {
  id: string;
  modelName: string;
  modelApiId: string;
  /** Organization that trained/developed the model (e.g., Meta, DeepSeek, OpenAI) */
  developer: string;
  /** API host serving the model (e.g., OpenRouter, Fireworks AI, OpenAI) */
  inferenceProvider: ProviderId;
  providerLabel: string;
  modelFamily: string;
  releaseStatus: ReleaseStatus;
  pricingStatus: PricingStatus;

  /** Nullable prices: NEVER substitute null with 0! */
  inputPricePerMillion: number | null;
  outputPricePerMillion: number | null;
  cachedInputPricePerMillion: number | null;
  cacheWritePrices: CacheWritePrices | null;
  cacheStoragePricePerMillionPerHour: number | null;

  reasoningBillingPolicy: 'included_in_output' | 'separate_rate' | 'none';
  reasoningOutputPricePerMillion: number | null;

  contextPricingTiers: ContextPricingTier[];

  batchPricing: {
    supported: boolean;
    discountPercent: number | null;
    note?: string;
  };

  serviceTiers?: {
    standardMultiplier: number;
    fastMultiplier?: number;
    regionalSurchargeMultiplier?: number;
    regionalNote?: string;
  };

  peakOffPeak: PeakOffPeakSchedule | null;

  region: string;
  currency: 'USD';
  contextWindow: number | null;
  maximumOutputTokens: number | null;
  supportedModalities: Modality[];
  supportedCapabilities: Capability[];

  officialPricingUrl: string;
  officialModelUrl?: string;
  verifiedAt: string | null; // ISO YYYY-MM-DD or null when never verified
  effectiveFrom?: string;
  effectiveUntil?: string;
  verificationNotes?: string;
  pricingVersion: string;
  isCustom?: boolean;

  // Compatibility convenience getters populated via helper / normalized fields
  /** @deprecated V2.1 alias — use modelName */
  name: string;
  /** @deprecated V2.1 alias — use modelApiId */
  modelIdentifier: string;
  /** @deprecated V2.1 alias — use inferenceProvider */
  provider: ProviderId;
  /** @deprecated V2.1 alias — use inputPricePerMillion ?? 0 */
  inputPrice: number;
  /** @deprecated V2.1 alias — use outputPricePerMillion ?? 0 */
  outputPrice: number;
  /** @deprecated V2.1 alias — use cachedInputPricePerMillion ?? undefined */
  cachedInputPrice?: number;
  /** @deprecated V2.1 alias */
  verificationDate: string;
  /** @deprecated V2.1 alias */
  verificationStatus: 'verified' | 'unverified' | 'enterprise';
  /** @deprecated V2.1 alias */
  sourceUrl: string;
  /** @deprecated V2.1 alias */
  billingUnit: 'per_1m_tokens';
  /** @deprecated V2.1 alias */
  batchSupported: boolean;
  /** @deprecated V2.1 alias */
  batchDiscountPercent?: number;
  /** @deprecated V2.1 alias */
  reasoningBilledSeparately: boolean;
  /** @deprecated V2.1 alias */
  offPeakDiscountPercent?: number;
  /** @deprecated V2.1 alias */
  notes?: string;
  /** @deprecated V2.1 alias */
  hostingProvider?: string;
}

export const PRICING_SCHEMA_VERSION = '2026.12.2';

/** Returns true only when the entry has real numeric pricing usable in cost ranking */
export function isPricedModel(model: ModelPricingEntry): boolean {
  if (
    model.pricingStatus === 'ENTERPRISE_QUOTE' ||
    model.pricingStatus === 'UNAVAILABLE' ||
    model.pricingStatus === 'DEPRECATED'
  ) {
    return false;
  }
  return model.inputPricePerMillion !== null && model.outputPricePerMillion !== null;
}

/** Returns true if model is explicitly FREE ($0/$0 with status FREE) */
export function isFreeModel(model: ModelPricingEntry): boolean {
  return model.pricingStatus === 'FREE';
}
