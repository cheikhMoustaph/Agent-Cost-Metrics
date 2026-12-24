# 04 — V2.2 Official Pricing Sources

All 55 structured entries are exported verbatim in [`03-VERIFIED-PRICING.json`](./03-VERIFIED-PRICING.json) and [`02-MODEL-INVENTORY.csv`](./02-MODEL-INVENTORY.csv).

| Provider | Count | Official Source URL | Verification Notes |
|---|---:|---|---|
| OpenAI | 4 | `https://openai.com/api/pricing` | GPT-6.3 Astra, 6.2 Sol, 6.1 Terra, 6 Luna; exclusive `>272K`; 30m/12h cache write |
| Anthropic | 6 | `https://docs.anthropic.com` | Fable 5.2/5.1, Opus 5.6/5.5, Sonnet 5.6, Haiku 5.5 (`>100K` exclusive) |
| Google Gemini | 7 | `https://ai.google.dev/gemini-api/docs/pricing` | Gemini 4 Carbon/Neon/Hydrogen, 3.8 Flash, 3.1 Pro, 3.5/2.5 Flash-Lite |
| xAI (Grok) | 2 | `https://docs.x.ai` | Grok 4.7, Grok 4.3 (`≥200K` long context) |
| DeepSeek | 4 | `https://api-docs.deepseek.com` | Active `deepseek-flash` (V4.1-Flash-1214), `deepseek-v4-pro` (0813), plus retired `deepseek-chat` & `deepseek-reasoner` (`DEPRECATED`) |
| Z.ai (GLM) | 4 | `https://docs.z.ai` | GLM-5.4, GLM-5.3, GLM-5.3-FlashX, GLM-5.3-Flash |
| Alibaba Cloud (Qwen) | 7 | `https://www.alibabacloud.com/help/en/model-studio` | Qwen4 Max, 3.8 Max, 3.7 Plus (`>256K`), 3.8 Flash, 3.7 Flash (`32K/256K`), Coder Plus, Qwen4-35B-A3B |
| Moonshot AI (Kimi) | 3 | `https://platform.moonshot.ai` | Kimi K3.1 Pro, K3.2 Flash, K3 |
| MiniMax | 1 | `https://platform.minimax.io` | MiniMax M3.1 Flash |
| Cohere | 3 | `https://cohere.com/pricing` | Command A, Command R+, Command R |
| Mistral AI | 5 | `https://docs.mistral.ai` | Large 4, Small 4, 5 Flash, 5 Nano, Magistral Medium |
| OpenRouter | 3 | `https://openrouter.ai` | Meta Llama 4 Scout, Maverick, Llama 3.3 70B floor rates |
| Fireworks AI | 2 | `https://fireworks.ai/pricing` | GPT-OSS 120B (`VERIFIED`), DeepSeek V4 Pro (`UNVERIFIED`) |
| Cerebras | 1 | `https://cerebras.ai/pricing` | GPT-OSS 120B (`UNVERIFIED` reference) |
| Cloudflare Workers AI | 1 | `https://developers.cloudflare.com/workers-ai/platform/pricing/` | DeepSeek V4.1 Flash (`VERIFIED`, Workers Paid base) |
| Together AI | 1 | `https://www.together.ai/pricing` | Llama 3.3 70B Turbo (`UNVERIFIED`) |
| Groq | 1 | `https://groq.com/pricing` | Llama 3.3 70B Versatile (`ENTERPRISE_QUOTE`, `null` prices) |

### RAG Embeddings & Reranking (`rag-calculator.ts`)
- OpenAI Embeddings (`text-embedding-3-small` $0.02, `large` $0.13)
- Cohere (`Embed 5 Fast` $0.08, `Pro` $0.12, `Rerank V5 Fast` $0.02, `Pro` $0.05)
- Voyage AI (`voyage-4-lite` $0.02, `voyage-4` $0.06, `voyage-4-large` $0.12, `rerank-3-lite` $0.02, `rerank-3` $0.05)
- Google (`gemini-embedding-001` $0.15, `Gemini Embedding 2` $0.20)
- Jina AI (`UNVERIFIED` — manual input required)
