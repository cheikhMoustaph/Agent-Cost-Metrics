# 06 — Official Pricing Registry & Verification Sources

**Verification Date:** `2026-12-24`  
**Currency:** `USD` per **1,000,000 tokens** (`per_1m_tokens`)

> **Transparency Rule:** Every price below was retrieved directly from official provider documentation or official OpenRouter pages on `2026-12-24`. Entries requiring custom sales quotes or referencing historical third-party quotes are explicitly marked `enterprise` or `unverified` and are never silently disguised as official verified pricing.

| Provider | Model Identifier | Input ($/1M) | Cached ($/1M) | Output ($/1M) | Batch | Long Context Rule | Status | Official Source |
|---|---|---:|---:|---:|---|---|---|
| OpenAI | `gpt-6.3-astra` | $8.00 | $0.40 | $40.00 | −50% | ≥272K: $16/$0.80/$60 | Verified | `https://openai.com/api/pricing` |
| OpenAI | `gpt-6.2-sol` | $2.00 | $0.10 | $10.00 | −50% | ≥272K: $4/$0.20/$15 | Verified | `https://openai.com/api/pricing` |
| OpenAI | `gpt-6-luna` | $0.10 | $0.01 | $0.50 | −50% | ≥272K: $0.20/$0.02/$0.75 | Verified | `https://openai.com/api/pricing` |
| Anthropic | `claude-fable-5-2` | $8.00 | $0.20 | $40.00 | −50% | 1M window, 5m write $10 | Verified | `https://docs.anthropic.com` |
| Anthropic | `claude-opus-5-6` | $4.00 | $0.20 | $20.00 | −50% | 1M window, 5m write $5 | Verified | `https://docs.anthropic.com` |
| Anthropic | `claude-sonnet-5-6` | $2.00 | $0.10 | $10.00 | −50% | 1M window, 5m write $2.50 | Verified | `https://docs.anthropic.com` |
| Anthropic | `claude-haiku-5-5` | $0.10 | $0.01 | $0.50 | −50% | >100K: $0.50/$0.05/$2.50 | Verified | `https://docs.anthropic.com` |
| Google | `gemini-4-carbon` | $4.00 | $0.10 | $20.00 | −50% | Thinking = output rate | Verified | `https://ai.google.dev/gemini-api/docs/pricing` |
| Google | `gemini-4-neon` | $3.00 | $0.15 | $15.00 | −50% | — | Verified | `https://ai.google.dev/gemini-api/docs/pricing` |
| Google | `gemini-4-hydrogen` | $1.50 | $0.075 | $7.50 | −50% | Free tier available | Verified | `https://ai.google.dev/gemini-api/docs/pricing` |
| Google | `gemini-3.8-flash` | $1.50 | $0.075 | $7.50 | −50% | Intro $0.75/$3.75 thru Dec 31, 2026 | Verified | `https://ai.google.dev/gemini-api/docs/pricing` |
| Google | `gemini-3.1-pro-preview` | $2.00 | $0.20 | $12.00 | −50% | >200K: $4/$18 | Verified | `https://ai.google.dev/gemini-api/docs/pricing` |
| Google | `gemini-3.5-flash-lite` | $0.30 | $0.03 | $2.50 | −50% | — | Verified | `https://ai.google.dev/gemini-api/docs/pricing` |
| Google | `gemini-2.5-flash-lite` | $0.10 | — | $0.40 | −50% | Verify deprecation timeline | Verified | `https://ai.google.dev/gemini-api/docs/pricing` |
| xAI | `grok-4.7` | $2.00 | $0.50 | $6.00 | −20% | ≥200K: $4/$1/$12 | Verified | `https://docs.x.ai` |
| xAI | `grok-4.3` | $1.25 | $0.20 | $2.50 | −20% | ≥200K: $2.50/$0.40/$5 | Verified | `https://docs.x.ai` |
| DeepSeek | `deepseek-flash` | $0.30 | $0.006 | $1.20 | — | Off-Peak −50% (excl. Mon–Fri peak UTC) | Verified | `https://api-docs.deepseek.com` |
| DeepSeek | `deepseek-v4-pro` | $1.32 | $0.044 | $3.96 | — | Off-Peak −50% | Verified | `https://api-docs.deepseek.com` |
| Mistral AI | `mistral-large-4` | $0.70 | $0.07 | $2.10 | — | EU region +10% | Verified | `https://docs.mistral.ai` |
| Mistral AI | `mistral-small-4` | $0.15 | — | $0.60 | — | — | Verified | `https://docs.mistral.ai` |
| Mistral AI | `mistral-5-flash` | $0.21 | $0.025 | $0.60 | — | — | Verified | `https://docs.mistral.ai` |
| Mistral AI | `mistral-5-nano` | $0.105 | $0.0125 | $0.30 | — | — | Verified | `https://docs.mistral.ai` |
| Mistral AI | `magistral-medium` | $2.00 | — | $5.00 | — | — | Verified | `https://docs.mistral.ai` |
| OpenRouter | `meta-llama/llama-4-scout` | $0.10 | — | $0.30 | — | Multi-host floor | Verified | `https://openrouter.ai/meta-llama/llama-4-scout` |
| OpenRouter | `meta-llama/llama-4-maverick` | $0.35 | — | $1.00 | — | Multi-host floor | Verified | `https://openrouter.ai/meta-llama/llama-4-maverick` |
| OpenRouter | `meta-llama/llama-3.3-70b-instruct` | $0.10 | — | $0.32 | — | Varies by routed upstream host | Verified | `https://openrouter.ai/meta-llama/llama-3.3-70b-instruct` |
| Meta (Together) | `meta-llama/Llama-3.3-70B-Instruct-Turbo` | $0.88 | — | $0.88 | — | Historical reference | **Unverified** | `https://www.together.ai/pricing` |
| Meta (Groq) | `llama-3.3-70b-versatile` | Quote | — | Quote | — | Self-serve removed; Enterprise only | **Enterprise** | `https://groq.com/pricing` |

## Updating the Pricing Registry

1. Edit `artifacts/agentcost/src/lib/finops/pricing.ts`.
2. Update `PRICING_REGISTRY_DATE` to the ISO date of verification.
3. Run `npm test` to confirm every official entry satisfies schema/URL/date integrity assertions.
