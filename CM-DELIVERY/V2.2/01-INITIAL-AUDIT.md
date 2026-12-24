# 01 — V2.2 Initial Pricing & Engineering Audit

**Audit Date:** 2026-12-24  
**Branch:** `feat/cm-finops-v2.2` (isolated from `feat/cm-finops-v2` and untouched original repo)

## Baseline Inventory (V2.1 → V2.2)

- **Existing V2.1 entries:** 28 entries across 9 providers (`OpenAI`, `Anthropic`, `Google`, `xAI`, `DeepSeek`, `Mistral`, `OpenRouter`, `Together`, `Groq`).
- **Expanded V2.2 entries:** **55 structured entries** across **17 inference providers** (`49 VERIFIED`, `3 UNVERIFIED`, `1 ENTERPRISE_QUOTE`, `2 DEPRECATED`).

## Confirmed Defects Found & Resolved
1. **BUG 01 (OpenAI 272K boundary):** Previously used `>= 272,000`, mispricing `272,000` exact input tokens into the higher tier. Fixed to exclusive `> 272,000` (`minExclusive: true`).
2. **BUG 02 (Anthropic Haiku 5.5 100K boundary):** Previously used `>= 100,000`, mispricing `100,000` exact input tokens into `$0.50/$2.50`. Fixed to exclusive `> 100,000`.
3. **BUG 03 (Unknown pricing coerced to `$0.00`):** Groq Enterprise previously used `inputPrice: 0, outputPrice: 0`. Refactored to nullable prices (`null`), explicit `PricingStatus`, and UI **`Quote Required`** state with zero fake savings.
4. **BUG 04 (Cache write duration & long-context multipliers):** Added `cacheWritePrices: { default, ttl5m, ttl30m, ttl1h, ttl12h }` with long-context tier doubling on OpenAI (`>272K`) and scaling on Haiku 5.5 (`>100K`). Fixed `pickCacheWritePrice` key mapping bug caught by regression testing.
5. **BUG 05 (Operating days consistency):** Added editable `operatingDaysPerMonth` (`1–31`, default `30`) applied consistently across daily, monthly, and annual variable volumes while fixed monthly costs always multiply by `12`.
6. **BUG 06 (Precision & nullable safety):** Zero silent `null → 0` coercion across calculation engine, comparison table, landing preview, and exports.
