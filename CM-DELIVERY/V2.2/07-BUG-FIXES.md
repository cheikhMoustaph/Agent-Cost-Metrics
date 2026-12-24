# 07 — Confirmed Bug Fixes (V2.2)

| Bug ID | Root Cause | Fix Applied | Regression Test |
|---|---|---|---|
| **BUG 01** | OpenAI `>= 272,000` misclassified exact `272,000` token requests | Changed to `ContextPricingTier` with `minExclusive: true` (`> 272,000`) | `271,999` / `272,000` / `272,001` + cached input tests |
| **BUG 02** | Anthropic Haiku 5.5 `>= 100,000` misclassified exact `100,000` token requests | Changed to `minExclusive: true` (`> 100,000`) | `99,999` / `100,000` / `100,001` tests |
| **BUG 03** | Groq Enterprise stored `0` prices and showed `$0.00` estimates | Nullable `inputPricePerMillion/outputPricePerMillion`, `isQuoteRequired: true`, UI shows `Quote Required` | Groq null + custom override + ranking exclusion tests |
| **BUG 04** | Cache write TTLs missing; initial V2.2 draft had key-index mismatch (`prices['12h']` vs `ttl12h`) | Explicit `byDuration` lookup map + tier-specific `cacheWritePrices` | 30m short (`$2.50`) & 12h long (`$10.00`) tests |
| **BUG 05** | Fixed 30-day assumption prevented business-day workloads | Added editable `operatingDaysPerMonth` (`1–31`) | 22 business days = `22,000/mo`, `264,000/yr` test |
| **BUG 06** | Coercing missing values to `0` | Strict `null` pricing invariants validated by `pricing:validate` | Registry invariant audit test |
