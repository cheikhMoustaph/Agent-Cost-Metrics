# 05 — Pricing Changes Log (V2.1 → V2.2)

- **Registry count:** `28` → **`55`** (+27 entries)
- **Inference providers:** `9` → **`17`** (+8 providers: Z.ai, Alibaba Cloud, Moonshot AI, MiniMax, Cohere, Fireworks AI, Cerebras, Cloudflare Workers AI)
- **Newly added OpenAI:** `GPT-6.1 Terra` (`$1.00 / $5.00`, cached `$0.05`, 30m/12h cache write)
- **Newly added Anthropic:** `Claude Fable 5.1` (`$10 / $50`), `Claude Opus 5.5` (`$4 / $20`)
- **Explicitly marked DEPRECATED:** `deepseek-chat`, `deepseek-reasoner` (retired 2026-07-24)
- **Boundary corrections:** OpenAI `>272,000`, Anthropic Haiku 5.5 `>100,000`, Alibaba Qwen3.7 Plus/Flash exclusive tiers
- **Null-price fix:** Groq Llama 3.3 70B changed from `$0/$0` to `null/null` (`ENTERPRISE_QUOTE`)
- **Maintenance CLI added:** `npm run pricing:check`, `pricing:validate`, `pricing:update`, `pricing:diff` + disabled-by-default `.github/workflows/pricing-check.yml`.
