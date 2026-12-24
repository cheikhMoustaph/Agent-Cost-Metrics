# 06 — Financial Formulas & 07 — Bug Fixes (V2.2)

## Context Tier Selection (`selectContextTier`)
```text
aboveMin = tier.minExclusive ? tokens > tier.minTokens : tokens >= tier.minTokens
belowMax = tier.maxTokens === null ? true : (tier.maxExclusive ? tokens < tier.maxTokens : tokens <= tier.maxTokens)
```
- **OpenAI GPT-6 family:** `Standard`: `0 ≤ input ≤ 272,000` | `Long Context`: `input > 272,000` (cached input included!).
- **Anthropic Haiku 5.5:** `Standard`: `0 ≤ input ≤ 100,000` | `Long Context`: `input > 100,000`.
- **Cache Write Pricing:** `default | 5m | 30m | 1h | 12h` mapped explicitly to `cacheWritePrices.{default, ttl5m, ttl30m, ttl1h, ttl12h}` and scaled per active context tier.
- **Enterprise Quote / Deprecated / Unavailable:** `resolveAppliedRates()` returns `null` → `isQuoteRequired: true`, all total costs `null` (rendered as `Quote Required`, excluded from cheapest rankings).
- **Operating Days:** `monthlyRequests = dailyRequests × operatingDaysPerMonth` (default `30`, editable `1–31`); `yearlyVariable = dailyVar × (days === 30 ? 365 : days × 12)`; `yearlyFixed = monthlyFixed × 12`.
