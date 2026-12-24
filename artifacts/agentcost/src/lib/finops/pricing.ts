/**
 * CM. Agent Cost Calculator — Module J: Structured Pricing Registry
 *
 * Every verified pricing entry includes:
 * - Provider, Model ID, Display Name, Billing Unit
 * - Standard Input, Output, Cached Input, Cache Write, and Reasoning token rules
 * - Batch API discount percentage where officially supported
 * - Long-context pricing threshold & rates where applicable
 * - Context Window & Max Output limits
 * - Currency, Official Source URL, Verification Date, Verification Status
 *
 * Policies:
 * - Never invent prices or unsupported model specifications.
 * - Label unverified / enterprise-quote entries explicitly.
 * - Allow user-defined custom model overrides without overwriting official entries.
 */

export type ProviderId =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'xai'
  | 'deepseek'
  | 'mistral'
  | 'meta'
  | 'openrouter'
  | 'custom';

export type VerificationStatus = 'verified' | 'enterprise' | 'unverified';

export type ModelTier = 'flagship' | 'balanced' | 'economy' | 'reasoning' | 'open-weight' | 'custom';

export interface ModelPricingEntry {
  id: string;
  modelIdentifier: string;
  name: string;
  provider: ProviderId;
  providerLabel: string;
  hostingProvider?: string;
  tier: ModelTier;
  billingUnit: 'per_1m_tokens';
  currency: 'USD';

  // Standard short-context prices (USD per 1M tokens)
  inputPrice: number;
  outputPrice: number;
  cachedInputPrice?: number;
  cacheWritePrice?: number;
  /** True only if reasoning/thinking tokens are billed separately from outputPrice */
  reasoningBilledSeparately: boolean;
  /** Price per 1M reasoning tokens when billed separately (defaults to outputPrice when included) */
  reasoningOutputPrice?: number;

  // Batch API support
  batchSupported: boolean;
  batchDiscountPercent?: number; // e.g., 50 means 50% off standard rates

  // Long context tiering
  longContextThreshold?: number; // input tokens threshold triggering long-context rates
  longContextInputPrice?: number;
  longContextOutputPrice?: number;
  longContextCachedInputPrice?: number;

  // Optional peak / off-peak pricing (e.g., DeepSeek)
  offPeakDiscountPercent?: number;
  offPeakScheduleNote?: string;

  // Specs
  contextWindow: number | null; // null when unverified/custom
  maxOutputTokens: number | null;

  // Provenance
  sourceUrl: string;
  verificationDate: string; // ISO YYYY-MM-DD
  verificationStatus: VerificationStatus;
  notes?: string;
  isCustom?: boolean;
}

export const PRICING_REGISTRY_DATE = '2026-12-24';

export const PROVIDER_META: Record<ProviderId, { label: string; color: string; officialPricingUrl: string }> = {
  openai: { label: 'OpenAI', color: '#10B981', officialPricingUrl: 'https://openai.com/api/pricing' },
  anthropic: { label: 'Anthropic', color: '#8B5CF6', officialPricingUrl: 'https://docs.anthropic.com' },
  google: { label: 'Google Gemini', color: '#155DFB', officialPricingUrl: 'https://ai.google.dev/gemini-api/docs/pricing' },
  xai: { label: 'xAI (Grok)', color: '#6160FF', officialPricingUrl: 'https://docs.x.ai' },
  deepseek: { label: 'DeepSeek', color: '#0EA5E9', officialPricingUrl: 'https://api-docs.deepseek.com' },
  mistral: { label: 'Mistral AI', color: '#F59E0B', officialPricingUrl: 'https://docs.mistral.ai' },
  meta: { label: 'Meta (Hosted)', color: '#2563EB', officialPricingUrl: 'https://openrouter.ai' },
  openrouter: { label: 'OpenRouter', color: '#6366F1', officialPricingUrl: 'https://openrouter.ai' },
  custom: { label: 'Custom', color: '#64748B', officialPricingUrl: '' },
};

/**
 * Official verified pricing registry (audited 2026-12-24 from provider docs).
 * Entries with `enterprise` or `unverified` statuses are explicitly marked so
 * users never mistake missing quotes for official published rates.
 */
export const OFFICIAL_MODELS: ModelPricingEntry[] = [
  // ── OpenAI ──────────────────────────────────────────────────────────────
  {
    id: 'gpt-6-3-astra',
    modelIdentifier: 'gpt-6.3-astra',
    name: 'GPT-6.3 Astra',
    provider: 'openai',
    providerLabel: 'OpenAI',
    tier: 'flagship',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 8.0,
    outputPrice: 40.0,
    cachedInputPrice: 0.4,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 50,
    longContextThreshold: 272_000,
    longContextInputPrice: 16.0,
    longContextOutputPrice: 60.0,
    longContextCachedInputPrice: 0.8,
    contextWindow: 1_050_000,
    maxOutputTokens: 128_000,
    sourceUrl: 'https://openai.com/api/pricing',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Standard speed tier. Long context pricing applies at ≥272K input tokens. EU data residency adds ~10%.',
  },
  {
    id: 'gpt-6-2-sol',
    modelIdentifier: 'gpt-6.2-sol',
    name: 'GPT-6.2 Sol',
    provider: 'openai',
    providerLabel: 'OpenAI',
    tier: 'balanced',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 2.0,
    outputPrice: 10.0,
    cachedInputPrice: 0.1,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 50,
    longContextThreshold: 272_000,
    longContextInputPrice: 4.0,
    longContextOutputPrice: 15.0,
    longContextCachedInputPrice: 0.2,
    contextWindow: 1_050_000,
    maxOutputTokens: 128_000,
    sourceUrl: 'https://openai.com/api/pricing',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Mid-tier coding & business workflows. Batch API offers 50% off standard rates.',
  },
  {
    id: 'gpt-6-luna',
    modelIdentifier: 'gpt-6-luna',
    name: 'GPT-6 Luna',
    provider: 'openai',
    providerLabel: 'OpenAI',
    tier: 'economy',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 0.1,
    outputPrice: 0.5,
    cachedInputPrice: 0.01,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 50,
    longContextThreshold: 272_000,
    longContextInputPrice: 0.2,
    longContextOutputPrice: 0.75,
    longContextCachedInputPrice: 0.02,
    contextWindow: 1_050_000,
    maxOutputTokens: 128_000,
    sourceUrl: 'https://openai.com/api/pricing',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'High-volume, cost-efficient tier for automated agent loops.',
  },

  // ── Anthropic ───────────────────────────────────────────────────────────
  {
    id: 'claude-fable-5-2',
    modelIdentifier: 'claude-fable-5-2',
    name: 'Claude Fable 5.2',
    provider: 'anthropic',
    providerLabel: 'Anthropic',
    tier: 'reasoning',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 8.0,
    outputPrice: 40.0,
    cachedInputPrice: 0.2,
    cacheWritePrice: 10.0,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 50,
    contextWindow: 1_000_000,
    maxOutputTokens: 128_000,
    sourceUrl: 'https://docs.anthropic.com',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: '5m cache write $10.00/M, cache read $0.20/M. US-only inference adds 1.1× multiplier.',
  },
  {
    id: 'claude-opus-5-6',
    modelIdentifier: 'claude-opus-5-6',
    name: 'Claude Opus 5.6',
    provider: 'anthropic',
    providerLabel: 'Anthropic',
    tier: 'flagship',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 4.0,
    outputPrice: 20.0,
    cachedInputPrice: 0.2,
    cacheWritePrice: 5.0,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 50,
    contextWindow: 1_000_000,
    maxOutputTokens: 128_000,
    sourceUrl: 'https://docs.anthropic.com',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Long-running agentic coding & knowledge work. 5m cache write $5.00/M, read $0.20/M.',
  },
  {
    id: 'claude-sonnet-5-6',
    modelIdentifier: 'claude-sonnet-5-6',
    name: 'Claude Sonnet 5.6',
    provider: 'anthropic',
    providerLabel: 'Anthropic',
    tier: 'balanced',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 2.0,
    outputPrice: 10.0,
    cachedInputPrice: 0.1,
    cacheWritePrice: 2.5,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 50,
    contextWindow: 1_000_000,
    maxOutputTokens: 128_000,
    sourceUrl: 'https://docs.anthropic.com',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Balanced speed & intelligence. Batch API gives 50% discount on input/output/cache writes.',
  },
  {
    id: 'claude-haiku-5-5',
    modelIdentifier: 'claude-haiku-5-5',
    name: 'Claude Haiku 5.5',
    provider: 'anthropic',
    providerLabel: 'Anthropic',
    tier: 'economy',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 0.1,
    outputPrice: 0.5,
    cachedInputPrice: 0.01,
    cacheWritePrice: 0.125,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 50,
    longContextThreshold: 100_000,
    longContextInputPrice: 0.5,
    longContextOutputPrice: 2.5,
    longContextCachedInputPrice: 0.05,
    contextWindow: 1_000_000,
    maxOutputTokens: 128_000,
    sourceUrl: 'https://docs.anthropic.com',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Prompts >100K tokens shift to $0.50 input / $2.50 output / $0.05 cache read.',
  },

  // ── Google Gemini ───────────────────────────────────────────────────────
  {
    id: 'gemini-4-carbon',
    modelIdentifier: 'gemini-4-carbon',
    name: 'Gemini 4 Carbon',
    provider: 'google',
    providerLabel: 'Google Gemini',
    tier: 'reasoning',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 4.0,
    outputPrice: 20.0,
    cachedInputPrice: 0.1,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 50,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Thinking tokens are billed as output tokens. Rate updated Dec 1, 2026.',
  },
  {
    id: 'gemini-4-neon',
    modelIdentifier: 'gemini-4-neon',
    name: 'Gemini 4 Neon',
    provider: 'google',
    providerLabel: 'Google Gemini',
    tier: 'flagship',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 3.0,
    outputPrice: 15.0,
    cachedInputPrice: 0.15,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 50,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Paid tier guarantees content is not used to train models.',
  },
  {
    id: 'gemini-4-hydrogen',
    modelIdentifier: 'gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen',
    provider: 'google',
    providerLabel: 'Google Gemini',
    tier: 'balanced',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 1.5,
    outputPrice: 7.5,
    cachedInputPrice: 0.075,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 50,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Free tier available with limited rate limits. Paid tier supports Batch (50% off).',
  },
  {
    id: 'gemini-3-8-flash',
    modelIdentifier: 'gemini-3.8-flash',
    name: 'Gemini 3.8 Flash',
    provider: 'google',
    providerLabel: 'Google Gemini',
    tier: 'balanced',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 1.5,
    outputPrice: 7.5,
    cachedInputPrice: 0.075,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 50,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Standard rate listed ($1.50/$7.50). Introductory $0.75/$3.75 runs through Dec 31, 2026.',
  },
  {
    id: 'gemini-3-1-pro-preview',
    modelIdentifier: 'gemini-3.1-pro-preview',
    name: 'Gemini 3.1 Pro Preview',
    provider: 'google',
    providerLabel: 'Google Gemini',
    tier: 'flagship',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 2.0,
    outputPrice: 12.0,
    cachedInputPrice: 0.2,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 50,
    longContextThreshold: 200_000,
    longContextInputPrice: 4.0,
    longContextOutputPrice: 18.0,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Prompts >200K tokens shift to $4.00 input / $18.00 output.',
  },
  {
    id: 'gemini-3-5-flash-lite',
    modelIdentifier: 'gemini-3.5-flash-lite',
    name: 'Gemini 3.5 Flash-Lite',
    provider: 'google',
    providerLabel: 'Google Gemini',
    tier: 'economy',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 0.3,
    outputPrice: 2.5,
    cachedInputPrice: 0.03,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 50,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'High-efficiency multimodal Flash-Lite tier.',
  },
  {
    id: 'gemini-2-5-flash-lite',
    modelIdentifier: 'gemini-2.5-flash-lite',
    name: 'Gemini 2.5 Flash-Lite',
    provider: 'google',
    providerLabel: 'Google Gemini',
    tier: 'economy',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 0.1,
    outputPrice: 0.4,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 50,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Ultra-low-cost legacy Flash-Lite tier. Verify deprecation timeline before committing.',
  },

  // ── xAI (Grok) ──────────────────────────────────────────────────────────
  {
    id: 'grok-4-7',
    modelIdentifier: 'grok-4.7',
    name: 'Grok 4.7',
    provider: 'xai',
    providerLabel: 'xAI (Grok)',
    tier: 'flagship',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 2.0,
    outputPrice: 6.0,
    cachedInputPrice: 0.5,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 20,
    longContextThreshold: 200_000,
    longContextInputPrice: 4.0,
    longContextOutputPrice: 12.0,
    longContextCachedInputPrice: 1.0,
    contextWindow: 500_000,
    maxOutputTokens: null,
    sourceUrl: 'https://docs.x.ai',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Batch API offers 20% off text tokens. US regional endpoint adds 1.1× multiplier.',
  },
  {
    id: 'grok-4-3',
    modelIdentifier: 'grok-4.3',
    name: 'Grok 4.3',
    provider: 'xai',
    providerLabel: 'xAI (Grok)',
    tier: 'balanced',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 1.25,
    outputPrice: 2.5,
    cachedInputPrice: 0.2,
    reasoningBilledSeparately: false,
    batchSupported: true,
    batchDiscountPercent: 20,
    longContextThreshold: 200_000,
    longContextInputPrice: 2.5,
    longContextOutputPrice: 5.0,
    longContextCachedInputPrice: 0.4,
    contextWindow: 1_000_000,
    maxOutputTokens: null,
    sourceUrl: 'https://docs.x.ai',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Long-context pricing doubles at ≥200K tokens.',
  },

  // ── DeepSeek ────────────────────────────────────────────────────────────
  {
    id: 'deepseek-flash',
    modelIdentifier: 'deepseek-flash',
    name: 'DeepSeek Flash (Peak)',
    provider: 'deepseek',
    providerLabel: 'DeepSeek',
    tier: 'economy',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 0.3,
    outputPrice: 1.2,
    cachedInputPrice: 0.006,
    reasoningBilledSeparately: false,
    batchSupported: false,
    offPeakDiscountPercent: 50,
    offPeakScheduleNote: '50% off during Off-Peak (outside Mon–Fri 01:00–04:00 & 06:00–10:00 UTC, and all weekends).',
    contextWindow: 1_000_000,
    maxOutputTokens: 384_000,
    sourceUrl: 'https://api-docs.deepseek.com',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Automatic context caching drops cache-hit input to $0.006/M peak ($0.003/M off-peak).',
  },
  {
    id: 'deepseek-v4-pro',
    modelIdentifier: 'deepseek-v4-pro',
    name: 'DeepSeek V4 Pro (Peak)',
    provider: 'deepseek',
    providerLabel: 'DeepSeek',
    tier: 'balanced',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 1.32,
    outputPrice: 3.96,
    cachedInputPrice: 0.044,
    reasoningBilledSeparately: false,
    batchSupported: false,
    offPeakDiscountPercent: 50,
    offPeakScheduleNote: '50% off during Off-Peak ($0.66 in / $0.022 cached / $1.98 out).',
    contextWindow: 1_000_000,
    maxOutputTokens: 384_000,
    sourceUrl: 'https://api-docs.deepseek.com',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Peak rates shown. Use Off-Peak blend slider in calculator for scheduled workloads.',
  },

  // ── Mistral AI ──────────────────────────────────────────────────────────
  {
    id: 'mistral-large-4',
    modelIdentifier: 'mistral-large-4',
    name: 'Mistral Large 4',
    provider: 'mistral',
    providerLabel: 'Mistral AI',
    tier: 'flagship',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 0.7,
    outputPrice: 2.1,
    cachedInputPrice: 0.07,
    reasoningBilledSeparately: false,
    batchSupported: false,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://docs.mistral.ai',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'EU regional endpoint adds +10% surcharge over standard list rates.',
  },
  {
    id: 'mistral-small-4',
    modelIdentifier: 'mistral-small-4',
    name: 'Mistral Small 4',
    provider: 'mistral',
    providerLabel: 'Mistral AI',
    tier: 'economy',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 0.15,
    outputPrice: 0.6,
    reasoningBilledSeparately: false,
    batchSupported: false,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://docs.mistral.ai',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Compact generalist model for high-volume workflows.',
  },
  {
    id: 'mistral-5-flash',
    modelIdentifier: 'mistral-5-flash',
    name: 'Mistral 5 Flash',
    provider: 'mistral',
    providerLabel: 'Mistral AI',
    tier: 'economy',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 0.21,
    outputPrice: 0.6,
    cachedInputPrice: 0.025,
    reasoningBilledSeparately: false,
    batchSupported: false,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://docs.mistral.ai',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
  },
  {
    id: 'mistral-5-nano',
    modelIdentifier: 'mistral-5-nano',
    name: 'Mistral 5 Nano',
    provider: 'mistral',
    providerLabel: 'Mistral AI',
    tier: 'economy',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 0.105,
    outputPrice: 0.3,
    cachedInputPrice: 0.0125,
    reasoningBilledSeparately: false,
    batchSupported: false,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://docs.mistral.ai',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
  },
  {
    id: 'magistral-medium',
    modelIdentifier: 'magistral-medium',
    name: 'Magistral Medium',
    provider: 'mistral',
    providerLabel: 'Mistral AI',
    tier: 'reasoning',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 2.0,
    outputPrice: 5.0,
    reasoningBilledSeparately: false,
    batchSupported: false,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://docs.mistral.ai',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
  },

  // ── Meta Llama via OpenRouter & Hosting Providers ───────────────────────
  {
    id: 'openrouter-llama-4-scout',
    modelIdentifier: 'meta-llama/llama-4-scout',
    name: 'Llama 4 Scout (OpenRouter)',
    provider: 'openrouter',
    providerLabel: 'OpenRouter',
    hostingProvider: 'Meta via OpenRouter (multi-host floor)',
    tier: 'open-weight',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 0.1,
    outputPrice: 0.3,
    reasoningBilledSeparately: false,
    batchSupported: false,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://openrouter.ai/meta-llama/llama-4-scout',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Baseline OpenRouter rate; varies slightly by routed upstream host.',
  },
  {
    id: 'openrouter-llama-4-maverick',
    modelIdentifier: 'meta-llama/llama-4-maverick',
    name: 'Llama 4 Maverick (OpenRouter)',
    provider: 'openrouter',
    providerLabel: 'OpenRouter',
    hostingProvider: 'Meta via OpenRouter',
    tier: 'open-weight',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 0.35,
    outputPrice: 1.0,
    reasoningBilledSeparately: false,
    batchSupported: false,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://openrouter.ai/meta-llama/llama-4-maverick',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Baseline OpenRouter rate; check live host routing before production.',
  },
  {
    id: 'openrouter-llama-3-3-70b',
    modelIdentifier: 'meta-llama/llama-3.3-70b-instruct',
    name: 'Llama 3.3 70B (OpenRouter)',
    provider: 'openrouter',
    providerLabel: 'OpenRouter',
    hostingProvider: 'Meta via OpenRouter',
    tier: 'open-weight',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 0.1,
    outputPrice: 0.32,
    reasoningBilledSeparately: false,
    batchSupported: false,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://openrouter.ai/meta-llama/llama-3.3-70b-instruct',
    verificationDate: '2026-12-24',
    verificationStatus: 'verified',
    notes: 'Standard floor rate on OpenRouter. Nitro/high-throughput providers cost up to ~$0.61/M.',
  },
  {
    id: 'meta-llama-3-3-70b-together',
    modelIdentifier: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    name: 'Llama 3.3 70B (Together AI)',
    provider: 'meta',
    providerLabel: 'Meta (Hosted)',
    hostingProvider: 'Together AI',
    tier: 'open-weight',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 0.88,
    outputPrice: 0.88,
    reasoningBilledSeparately: false,
    batchSupported: false,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://www.together.ai/pricing',
    verificationDate: '2026-12-24',
    verificationStatus: 'unverified',
    notes: 'Reference third-party rate ($0.88–$1.04/M historically). Verify live quote on Together AI before production.',
  },
  {
    id: 'meta-llama-3-3-70b-groq',
    modelIdentifier: 'llama-3.3-70b-versatile',
    name: 'Llama 3.3 70B (Groq Enterprise)',
    provider: 'meta',
    providerLabel: 'Meta (Hosted)',
    hostingProvider: 'Groq',
    tier: 'open-weight',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: 0,
    outputPrice: 0,
    reasoningBilledSeparately: false,
    batchSupported: false,
    contextWindow: null,
    maxOutputTokens: null,
    sourceUrl: 'https://groq.com/pricing',
    verificationDate: '2026-12-24',
    verificationStatus: 'enterprise',
    notes: 'Public self-serve flat pricing removed; requires Enterprise/Contact Sales quote. Enter manual override to model.',
  },
];

/** Default model ID used across calculators */
export const DEFAULT_MODEL_ID = 'gpt-6-luna';

/** Legacy model IDs mapped transparently for backward compatibility with old shared URLs */
export const LEGACY_MODEL_ALIASES: Record<string, { mappedId: string; note: string }> = {
  'gpt-4o-mini': { mappedId: 'gpt-6-luna', note: 'Legacy gpt-4o-mini URL mapped to current economy tier GPT-6 Luna.' },
  'gpt-4o': { mappedId: 'gpt-6-2-sol', note: 'Legacy gpt-4o URL mapped to current mid-tier GPT-6.2 Sol.' },
  'claude-3-5-sonnet': { mappedId: 'claude-sonnet-5-6', note: 'Legacy claude-3-5-sonnet URL mapped to Claude Sonnet 5.6.' },
  'claude-3-haiku': { mappedId: 'claude-haiku-5-5', note: 'Legacy claude-3-haiku URL mapped to Claude Haiku 5.5.' },
  'gemini-1-5-flash': { mappedId: 'gemini-3-5-flash-lite', note: 'Legacy gemini-1-5-flash URL mapped to Gemini 3.5 Flash-Lite.' },
  'gemini-1-5-pro': { mappedId: 'gemini-3-1-pro-preview', note: 'Legacy gemini-1-5-pro URL mapped to Gemini 3.1 Pro Preview.' },
};

export function findModel(
  modelId: string,
  customModels: readonly ModelPricingEntry[] = []
): { model: ModelPricingEntry; legacyNote?: string; isFallback: boolean } {
  const all = [...OFFICIAL_MODELS, ...customModels];
  const exact = all.find(m => m.id === modelId);
  if (exact) return { model: exact, isFallback: false };

  const alias = LEGACY_MODEL_ALIASES[modelId];
  if (alias) {
    const mapped = all.find(m => m.id === alias.mappedId);
    if (mapped) return { model: mapped, legacyNote: alias.note, isFallback: false };
  }

  return { model: OFFICIAL_MODELS[2], isFallback: true }; // GPT-6 Luna
}

export function getAllModels(customModels: readonly ModelPricingEntry[] = []): ModelPricingEntry[] {
  return [...OFFICIAL_MODELS, ...customModels];
}
