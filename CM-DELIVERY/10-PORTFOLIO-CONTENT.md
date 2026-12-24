# 10 — Portfolio Content

## Project Title
**CM. Agent Cost Calculator** — AI Cost Intelligence & FinOps Platform

## Short Summary (EN)
A local-first, multilingual (EN / AR RTL / FR) AI FinOps platform that enables engineers, agencies, SaaS founders, and finance teams to estimate, compare, stress-test, and export AI operating costs across LLM APIs, multi-agent systems, automation workflows, cloud infrastructure, SaaS unit economics, and agency pricing models — with zero backend, zero API keys, and verified official pricing provenance.

## Key Engineering Highlights
- Centralized, UI-independent TypeScript financial calculation engine (`src/lib/finops/`) verified by automated Vitest unit tests against hand-computed benchmarks.
- Zero double-counting rules for prompt caching, cache writes, and reasoning/thinking tokens, plus automatic long-context tier switching, Batch API discounts, and DeepSeek peak/off-peak blending.
- Fixed vs. variable annualization discipline (`fixed × 12 + variable × 365`).
- Explicit **Gross Margin vs. Markup** simulator preventing common agency under-pricing mistakes (`Price = Cost / (1 − m)` vs. `Price = Cost × (1 + k)`).
- Hardened exports: RFC-4180 UTF-8 BOM CSV with OWASP CWE-1236 formula-injection protection, zero-dependency multi-sheet Excel SpreadsheetML XML (`.xls`), and print-ready PDF summaries.
- Verified 2026 pricing registry spanning OpenAI, Anthropic, Google Gemini, xAI, DeepSeek, Mistral AI, Meta hosting providers, and OpenRouter — with explicit `verified`, `unverified`, and `enterprise` badges.

## Stack
React 19 · TypeScript · Vite 7 · Tailwind CSS v4 · Recharts · Zod · Vitest · ESLint · Playwright
