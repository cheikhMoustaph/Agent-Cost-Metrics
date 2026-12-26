# CM. Agent Cost Calculator

**AI Cost Intelligence & FinOps Platform** — by **CM. — Cheikh Moustaph**

- **Live App (Vercel):** https://cm-agent-cost-calculator.vercel.app
- **Repository:** https://github.com/cheikhMoustaph/Agent-Cost-Metrics

---

## Overview

A local-first, multilingual (**English**, **Arabic RTL**, **French**) AI FinOps platform that runs 100% in the browser — no signup, no API keys, no external tracking.

### Core Modules (A–J)

| Module | Capabilities |
|---|---|
| **A — Model Cost Calculator** | Input, output, cached input, cache write, reasoning tokens (zero double-counting), batch discounts, long-context tiers, custom price overrides, fixed vs. variable annualization |
| **B — Model Comparison** | Cross-provider comparison across OpenAI, Anthropic, Google Gemini, xAI, DeepSeek, Mistral AI, Meta hosting providers, and OpenRouter |
| **C — AI Agent Calculator** | Multi-agent count, context growth arithmetic series, retries, tool calls, memory/RAG, orchestration overhead, human review labor |
| **D — Automation Workflows** | Editable multi-step builder supporting n8n, Make, Zapier, Python workers, webhooks, external APIs, AI steps, and database ops |
| **E — Infrastructure Calculator** | Hosting, DB, vector DB, storage, compute/GPU, serverless, egress, monitoring, third-party APIs + contingency buffer |
| **F — SaaS Unit Economics** | MRR, ARR, ARPU, COGS, Gross Margin %, Contribution Margin, safe Break-Even (`null` when CM ≤ 0) |
| **G — Agency Pricing Simulator** | Setup + monthly retainer quote with explicit **Gross Margin vs. Markup** comparison |
| **H — Budget Planner** | 1–36 month compound growth, Best / Expected / Worst trajectories, threshold breach alerts, sensitivity analysis |
| **I — Reports & Export** | UTF-8 BOM CSV (OWASP CWE-1236 safe), multi-sheet Excel SpreadsheetML XML (`.xls`), print-ready PDF, local saved scenarios |
| **J — Pricing Registry** | Audited 2026 official rates with source URLs, verification dates, status badges (`Verified` / `Unverified` / `Enterprise Quote`), and custom local models |

Also includes **6 editable illustrative demo scenarios**, Light/Dark modes, and multi-currency display (`USD`, `EUR`, `GBP`, `MAD`, `MRU` — illustrative FX).

---

## Quick Start (Local)

```bash
cd artifacts/agentcost
npm install --legacy-peer-deps
npm run dev
```

Open `http://127.0.0.1:5173`.

### Verification Commands

```bash
npm run typecheck   # TypeScript strict check
npm test            # Vitest financial engine tests (42 tests)
npm run build       # Production build -> dist/public
```

---

## Vercel Deployment

- **Root Directory:** `artifacts/agentcost`
- **Install Command:** `npm install --legacy-peer-deps`
- **Build Command:** `npm run build`
- **Output Directory:** `dist/public`

See [09-DEPLOYMENT-GUIDE.md](./CM-DELIVERY/09-DEPLOYMENT-GUIDE.md) and the full audit/test package in [`./CM-DELIVERY/`](./CM-DELIVERY/).

## Disclaimer

All estimates are planning figures based on audited official list prices as of `2026-12-24` and exclude taxes, FX spreads, and negotiated discounts. Actual provider invoices remain the source of truth.
