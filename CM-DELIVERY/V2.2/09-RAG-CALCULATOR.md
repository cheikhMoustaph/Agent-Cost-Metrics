# 09 — RAG & Knowledge Base Cost Calculator (`rag-calculator.ts`)

Separates:
- **One-Time Initial Indexing Cost** (accounts for chunk overlap token duplication!)
- **Monthly Re-Indexing Cost**
- **Query Embedding Cost**
- **Reranking Cost** (Cohere V5 Fast/Pro, Voyage Rerank 3 Lite/3)
- **Estimated Vector Storage (`float32` × dims × 4 bytes × 1.4 HNSW overhead) + DB Fixed Cost**
- **Optional LLM Generation Cost** (checkbox allows disabling when combined with the AI Agent Calculator to eliminate double-counting!)

Jina AI is explicitly marked `UNVERIFIED` requiring manual rate entry rather than inventing a price.
