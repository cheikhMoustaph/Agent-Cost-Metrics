/**
 * CM. Agent Cost Calculator V2.2 — Phase 9: RAG & Knowledge Base Cost Engine
 *
 * Verified Embedding & Rerank Registry (audited 2026-12-24):
 * - OpenAI: text-embedding-3-small ($0.02/M), text-embedding-3-large ($0.13/M), ada-002 ($0.10/M)
 * - Cohere: Embed 5 Fast ($0.08/M), Embed 5 Pro ($0.12/M), Rerank V5 Fast ($0.02/M), Rerank V5 Pro ($0.05/M)
 * - Voyage AI: voyage-4-lite ($0.02/M), voyage-4 ($0.06/M), voyage-4-large ($0.12/M), rerank-3-lite ($0.02/M), rerank-3 ($0.05/M)
 * - Google: gemini-embedding-001 ($0.15/M), gemini-embedding-2 ($0.20/M)
 * - Jina AI: Manual override slot (official 2026 rate unverified in local registry)
 *
 * Separates one-time indexing cost, monthly recurring cost, per-query cost,
 * storage cost, retrieval/rerank cost, and generation cost (optional — can be
 * disabled to avoid double-counting when linked to the AI Agent Calculator!).
 */

import { nonNegative, preciseSum, safeDivide, tokenCost } from './decimal';
import { ModelPricingEntry, findModel } from './pricing';

export interface EmbeddingModelSpec {
  id: string;
  provider: string;
  name: string;
  pricePerMillion: number | null; // null requires manual input
  defaultDimensions: number;
  batchDiscountPercent: number;
  status: 'VERIFIED' | 'UNVERIFIED';
  sourceUrl: string;
  verifiedAt: string | null;
}

export const EMBEDDING_MODELS: EmbeddingModelSpec[] = [
  { id: 'openai-embed-3-small', provider: 'OpenAI', name: 'text-embedding-3-small', pricePerMillion: 0.02, defaultDimensions: 1536, batchDiscountPercent: 50, status: 'VERIFIED', sourceUrl: 'https://openai.com/api/pricing', verifiedAt: '2026-12-24' },
  { id: 'openai-embed-3-large', provider: 'OpenAI', name: 'text-embedding-3-large', pricePerMillion: 0.13, defaultDimensions: 3072, batchDiscountPercent: 50, status: 'VERIFIED', sourceUrl: 'https://openai.com/api/pricing', verifiedAt: '2026-12-24' },
  { id: 'cohere-embed-5-fast', provider: 'Cohere', name: 'Embed 5 Fast', pricePerMillion: 0.08, defaultDimensions: 1024, batchDiscountPercent: 0, status: 'VERIFIED', sourceUrl: 'https://cohere.com/pricing', verifiedAt: '2026-12-24' },
  { id: 'cohere-embed-5-pro', provider: 'Cohere', name: 'Embed 5 Pro', pricePerMillion: 0.12, defaultDimensions: 1536, batchDiscountPercent: 0, status: 'VERIFIED', sourceUrl: 'https://cohere.com/pricing', verifiedAt: '2026-12-24' },
  { id: 'voyage-4-lite', provider: 'Voyage AI', name: 'voyage-4-lite', pricePerMillion: 0.02, defaultDimensions: 1024, batchDiscountPercent: 33, status: 'VERIFIED', sourceUrl: 'https://www.voyageai.com/pricing', verifiedAt: '2026-12-24' },
  { id: 'voyage-4', provider: 'Voyage AI', name: 'voyage-4', pricePerMillion: 0.06, defaultDimensions: 1024, batchDiscountPercent: 33, status: 'VERIFIED', sourceUrl: 'https://www.voyageai.com/pricing', verifiedAt: '2026-12-24' },
  { id: 'voyage-4-large', provider: 'Voyage AI', name: 'voyage-4-large', pricePerMillion: 0.12, defaultDimensions: 1024, batchDiscountPercent: 33, status: 'VERIFIED', sourceUrl: 'https://www.voyageai.com/pricing', verifiedAt: '2026-12-24' },
  { id: 'google-embed-001', provider: 'Google', name: 'gemini-embedding-001', pricePerMillion: 0.15, defaultDimensions: 768, batchDiscountPercent: 50, status: 'VERIFIED', sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing', verifiedAt: '2026-12-24' },
  { id: 'google-embed-2', provider: 'Google', name: 'Gemini Embedding 2', pricePerMillion: 0.2, defaultDimensions: 768, batchDiscountPercent: 50, status: 'VERIFIED', sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing', verifiedAt: '2026-12-24' },
  { id: 'jina-manual', provider: 'Jina AI', name: 'Jina Embeddings (Manual Rate)', pricePerMillion: null, defaultDimensions: 1024, batchDiscountPercent: 0, status: 'UNVERIFIED', sourceUrl: 'https://jina.ai/embeddings/', verifiedAt: null },
];

export interface RerankModelSpec {
  id: string;
  provider: string;
  name: string;
  pricePerMillion: number;
  status: 'VERIFIED';
  sourceUrl: string;
}

export const RERANK_MODELS: RerankModelSpec[] = [
  { id: 'none', provider: 'None', name: 'No Reranking', pricePerMillion: 0, status: 'VERIFIED', sourceUrl: '' },
  { id: 'cohere-rerank-v5-fast', provider: 'Cohere', name: 'Rerank V5 Fast', pricePerMillion: 0.02, status: 'VERIFIED', sourceUrl: 'https://cohere.com/pricing' },
  { id: 'cohere-rerank-v5-pro', provider: 'Cohere', name: 'Rerank V5 Pro', pricePerMillion: 0.05, status: 'VERIFIED', sourceUrl: 'https://cohere.com/pricing' },
  { id: 'voyage-rerank-3-lite', provider: 'Voyage AI', name: 'rerank-3-lite', pricePerMillion: 0.02, status: 'VERIFIED', sourceUrl: 'https://www.voyageai.com/pricing' },
  { id: 'voyage-rerank-3', provider: 'Voyage AI', name: 'rerank-3', pricePerMillion: 0.05, status: 'VERIFIED', sourceUrl: 'https://www.voyageai.com/pricing' },
];

export interface RagInputs {
  documentCount: number;
  avgTokensPerDocument: number;
  chunkSizeTokens: number;
  chunkOverlapTokens: number;
  embeddingDimensions: number;
  embeddingModelId: string;
  manualEmbeddingPricePerMillion: number;
  useBatchIndexing: boolean;
  /** Fraction (0–100) of documents re-indexed / updated monthly */
  monthlyUpdatePercent: number;
  monthlyQueries: number;
  avgQueryTokens: number;
  retrievedChunksPerQuery: number;
  rerankModelId: string;
  rerankCandidateChunks: number;
  /** Monthly vector DB storage cost per GB + fixed base fee */
  vectorDbFixedMonthlyUsd: number;
  vectorStorageCostPerGbUsd: number;
  databaseFixedMonthlyUsd: number;
  /** Toggle off when linking to Agent Calculator to prevent double-counting generation! */
  includeGenerationCost: boolean;
  generationModelId: string;
  generationOutputTokens: number;
}

export interface RagResults {
  embeddingSpec: EmbeddingModelSpec;
  rerankSpec: RerankModelSpec;
  effectiveEmbeddingPricePerMillion: number | null;
  effectiveChunksPerDoc: number;
  totalChunks: number;
  totalIndexedTokens: number;
  /** Estimated raw float32 vector storage in GB (dims × 4 bytes × chunks + ~40% index overhead) */
  estimatedVectorStorageGb: number;
  oneTimeIndexingCostUsd: number | null;
  monthlyReindexCostUsd: number | null;
  monthlyQueryEmbeddingCostUsd: number | null;
  monthlyRerankCostUsd: number;
  monthlyStorageAndDbCostUsd: number;
  monthlyGenerationCostUsd: number;
  monthlyRecurringTotalUsd: number | null;
  yearlyRecurringTotalUsd: number | null;
  costPerQueryUsd: number | null;
  needsManualEmbeddingPrice: boolean;
}

export const defaultRagInputs: RagInputs = {
  documentCount: 10_000,
  avgTokensPerDocument: 1_500,
  chunkSizeTokens: 500,
  chunkOverlapTokens: 75,
  embeddingDimensions: 1536,
  embeddingModelId: 'openai-embed-3-small',
  manualEmbeddingPricePerMillion: 0.05,
  useBatchIndexing: false,
  monthlyUpdatePercent: 10,
  monthlyQueries: 50_000,
  avgQueryTokens: 80,
  retrievedChunksPerQuery: 5,
  rerankModelId: 'cohere-rerank-v5-fast',
  rerankCandidateChunks: 20,
  vectorDbFixedMonthlyUsd: 25,
  vectorStorageCostPerGbUsd: 0.5,
  databaseFixedMonthlyUsd: 15,
  includeGenerationCost: true,
  generationModelId: 'gpt-6-luna',
  generationOutputTokens: 350,
};

export function calculateRagCosts(
  inputs: RagInputs,
  allModels: readonly ModelPricingEntry[] = []
): RagResults {
  const embeddingSpec =
    EMBEDDING_MODELS.find(e => e.id === inputs.embeddingModelId) ?? EMBEDDING_MODELS[0];
  const rerankSpec =
    RERANK_MODELS.find(r => r.id === inputs.rerankModelId) ?? RERANK_MODELS[0];

  const docCount = nonNegative(inputs.documentCount);
  const avgDocTok = nonNegative(inputs.avgTokensPerDocument);
  const chunkSize = Math.max(50, nonNegative(inputs.chunkSizeTokens));
  const overlap = Math.min(chunkSize - 1, nonNegative(inputs.chunkOverlapTokens));
  const stride = Math.max(1, chunkSize - overlap);

  const effectiveChunksPerDoc = docCount > 0 ? Math.max(1, Math.ceil(avgDocTok / stride)) : 0;
  const totalChunks = docCount * effectiveChunksPerDoc;
  // Overlap tokens are indexed multiple times — accurate token count reflects real billing!
  const avgChunkTokens = Math.min(chunkSize, avgDocTok);
  const totalIndexedTokens = totalChunks * avgChunkTokens;

  // Raw float32 (4 bytes/dim) + 40% HNSW/metadata overhead
  const dims = Math.max(1, nonNegative(inputs.embeddingDimensions));
  const rawBytes = totalChunks * dims * 4 * 1.4;
  const estimatedVectorStorageGb = rawBytes / (1024 ** 3);

  const needsManualEmbeddingPrice = embeddingSpec.pricePerMillion === null;
  const baseEmbedPrice = needsManualEmbeddingPrice
    ? nonNegative(inputs.manualEmbeddingPricePerMillion)
    : embeddingSpec.pricePerMillion!;
  const batchMult =
    inputs.useBatchIndexing && embeddingSpec.batchDiscountPercent > 0
      ? 1 - embeddingSpec.batchDiscountPercent / 100
      : 1;
  const effectiveEmbeddingPricePerMillion = baseEmbedPrice * batchMult;

  const oneTimeIndexingCostUsd = tokenCost(totalIndexedTokens, effectiveEmbeddingPricePerMillion);
  const monthlyReindexTokens = totalIndexedTokens * (Math.min(100, nonNegative(inputs.monthlyUpdatePercent)) / 100);
  const monthlyReindexCostUsd = tokenCost(monthlyReindexTokens, effectiveEmbeddingPricePerMillion);

  const queries = nonNegative(inputs.monthlyQueries);
  const monthlyQueryEmbedTokens = queries * nonNegative(inputs.avgQueryTokens);
  const monthlyQueryEmbeddingCostUsd = tokenCost(monthlyQueryEmbedTokens, baseEmbedPrice);

  const rerankTokensPerQuery = nonNegative(inputs.rerankCandidateChunks) * avgChunkTokens;
  const monthlyRerankCostUsd =
    rerankSpec.pricePerMillion > 0
      ? tokenCost(queries * rerankTokensPerQuery, rerankSpec.pricePerMillion)
      : 0;

  const monthlyStorageAndDbCostUsd = preciseSum([
    nonNegative(inputs.vectorDbFixedMonthlyUsd),
    estimatedVectorStorageGb * nonNegative(inputs.vectorStorageCostPerGbUsd),
    nonNegative(inputs.databaseFixedMonthlyUsd),
  ]);

  let monthlyGenerationCostUsd = 0;
  if (inputs.includeGenerationCost) {
    const { model } = findModel(inputs.generationModelId, allModels);
    if (model.inputPricePerMillion !== null && model.outputPricePerMillion !== null) {
      const genInTok = queries * (nonNegative(inputs.avgQueryTokens) + nonNegative(inputs.retrievedChunksPerQuery) * avgChunkTokens);
      const genOutTok = queries * nonNegative(inputs.generationOutputTokens);
      monthlyGenerationCostUsd =
        tokenCost(genInTok, model.inputPricePerMillion) +
        tokenCost(genOutTok, model.outputPricePerMillion);
    }
  }

  const monthlyRecurringTotalUsd = preciseSum([
    monthlyReindexCostUsd,
    monthlyQueryEmbeddingCostUsd,
    monthlyRerankCostUsd,
    monthlyStorageAndDbCostUsd,
    monthlyGenerationCostUsd,
  ]);

  return {
    embeddingSpec,
    rerankSpec,
    effectiveEmbeddingPricePerMillion,
    effectiveChunksPerDoc,
    totalChunks,
    totalIndexedTokens,
    estimatedVectorStorageGb,
    oneTimeIndexingCostUsd,
    monthlyReindexCostUsd,
    monthlyQueryEmbeddingCostUsd,
    monthlyRerankCostUsd,
    monthlyStorageAndDbCostUsd,
    monthlyGenerationCostUsd,
    monthlyRecurringTotalUsd,
    yearlyRecurringTotalUsd: monthlyRecurringTotalUsd * 12,
    costPerQueryUsd: safeDivide(monthlyRecurringTotalUsd, queries),
    needsManualEmbeddingPrice,
  };
}
