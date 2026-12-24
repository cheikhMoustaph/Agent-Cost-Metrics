# 04 — Feature Matrix

| Module / Capability | Implemented | Tested | Notes |
|---|:---:|:---:|---|
| **Module A — AI Model Cost Calculator** | Yes | Unit + UI | Input, output, cached, cache write, reasoning (bundled vs separate), batch discount, long-context tier, volume mode, custom override, fixed overhead |
| **Module B — Model Comparison** | Yes | Unit + UI | 28 entries across 8 provider groups; filter/search; context limits; delta vs selected; excludes enterprise-quote entries from cheapest ranking |
| **Module C — AI Agent Calculator** | Yes | Unit + UI | Multi-agent count, tasks/agent, calls/task, exact context growth series, retries, tool calls, memory RAG, orchestration, human review labor |
| **Module D — Automation Workflow Calculator** | Yes | Unit + UI | Editable multi-step builder: n8n, Make, Zapier, Python, Webhook, External API, AI Step, Database Op |
| **Module E — Infrastructure Calculator** | Yes | Unit + UI | Hosting, DB, Vector DB, Storage, Compute/GPU, Serverless, Bandwidth, Monitoring, 3rd-party APIs + contingency buffer |
| **Module F — SaaS Unit Economics** | Yes | Unit + UI | MRR, ARR, ARPU, COGS, Gross Margin %, Contribution Margin, Cost/Customer, Cost/Active User, safe Break-Even (`null` when CM ≤ 0) |
| **Module G — Agency Pricing Simulator** | Yes | Unit + UI | Setup + recurring delivery + labor + QA buffer + explicit Margin vs Markup side-by-side comparison |
| **Module H — Budget Planner** | Yes | Unit + UI | 1–36 month compound growth, Best/Expected/Worst trajectories, threshold breach detection, sensitivity matrix |
| **Module I — Reports & Export** | Yes | Unit + UI | UTF-8 BOM CSV (CWE-1236 safe), multi-sheet Excel XML (`.xls`), Print/PDF (`@media print`), Copy Summary, `localStorage` Saved Scenarios |
| **Module J — Pricing Registry** | Yes | Unit + UI | Verified 2026 official rates, source URLs, dates, status badges (`verified`/`unverified`/`enterprise`), add/delete custom models |
| **Landing Page + Live Preview** | Yes | UI | Audience, value props, module overview, interactive estimator, zero invented testimonials/stats |
| **6 Illustrative Demo Scenarios** | Yes | UI | Support, WhatsApp Retail, AI SaaS 1K users, Multi-Agent Research, Document/Finance, Agency Project — all labeled Illustrative |
| **Localization (EN / AR RTL / FR)** | Yes | UI + RTL | English default, Arabic RTL with `IBM Plex Sans Arabic`/`Cairo`, French LTR |
| **Light & Dark Themes** | Yes | UI | Light `#FAFBF8`, Dark `#09090B` + `#121929` navy cards |
| **Multi-Currency Display** | Yes | Unit + UI | USD, EUR, GBP, MAD, MRU (clearly noted as illustrative reference rates) |
