/**
 * CM. Agent Cost Calculator — Zod Input Validation & Custom Model Schemas
 */

import { z } from 'zod';
import { ModelPricingEntry } from './pricing';

const finiteNonNegative = z.number().finite().min(0);

export const customModelSchema = z.object({
  name: z.string().trim().min(1, 'Model name is required').max(80),
  modelIdentifier: z.string().trim().min(1, 'Model ID is required').max(120),
  hostingProvider: z.string().trim().max(80).optional(),
  inputPrice: finiteNonNegative.max(10_000),
  outputPrice: finiteNonNegative.max(10_000),
  cachedInputPrice: finiteNonNegative.max(10_000).optional(),
  contextWindow: z.number().finite().int().positive().max(100_000_000).nullable(),
  sourceUrl: z
    .string()
    .trim()
    .refine(val => val === '' || /^https?:\/\//i.test(val), 'Source URL must start with http:// or https://')
    .default(''),
  notes: z.string().trim().max(300).optional(),
});

export type CustomModelInput = z.infer<typeof customModelSchema>;

export function buildCustomModelEntry(input: CustomModelInput): ModelPricingEntry {
  const safeSlug = input.modelIdentifier
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

  return {
    id: `custom-${safeSlug || Date.now()}`,
    modelIdentifier: input.modelIdentifier,
    name: input.name,
    provider: 'custom',
    providerLabel: 'Custom',
    hostingProvider: input.hostingProvider || 'User-defined',
    tier: 'custom',
    billingUnit: 'per_1m_tokens',
    currency: 'USD',
    inputPrice: input.inputPrice,
    outputPrice: input.outputPrice,
    cachedInputPrice: input.cachedInputPrice,
    reasoningBilledSeparately: false,
    batchSupported: false,
    contextWindow: input.contextWindow,
    maxOutputTokens: null,
    sourceUrl: input.sourceUrl,
    verificationDate: new Date().toISOString().slice(0, 10),
    verificationStatus: 'unverified',
    notes: input.notes || 'User-defined custom pricing entry.',
    isCustom: true,
  };
}

export const savedScenarioSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().trim().min(1).max(120),
  description: z.string().max(400).optional(),
  createdAt: z.string(),
  currency: z.enum(['USD', 'EUR', 'GBP', 'MAD', 'MRU']),
  activeModule: z.string(),
  payload: z.record(z.string(), z.unknown()),
});

export function isSafeExternalUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
