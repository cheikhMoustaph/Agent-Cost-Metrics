# 01 — Initial Repository Audit

**Audit Date:** 2026-12-24  
**Source Repository:** `https://github.com/cheikhMoustaph/Agent-Cost-Metrics`  
**Original Local Path (Preserved Untouched):** `C:\Users\PC\Agent-Cost-Metrics`  
**Isolated Development Copy:** `C:\Users\PC\Desktop\PROJECT\CM-Agent-Cost-Calculator`  
**Related Projects Verified Untouched:** Wazzap, Comptabily, Opervia OS (not modified).

---

## 1. Repository Architecture & Existing Features

The source repository is a Replit-generated `pnpm` workspace monorepo containing:
- `artifacts/agentcost/` — Pure client-side React 19 + Vite 7 + Tailwind CSS v4 + shadcn/ui + Framer Motion + Recharts application (originally branded **AgentCost.io**).
- `artifacts/api-server/` — Express 5 starter template exposing only a health check endpoint (unused by the frontend).
- `artifacts/mockup-sandbox/` — Replit design sandbox (unused by the frontend).
- `lib/db`, `lib/api-spec`, `lib/api-client-react`, `lib/api-zod` — Template workspace libraries (unused by `artifacts/agentcost/src/`).

### Preserved Working Concepts
- Pure client-side, zero-backend, zero-secret architecture.
- React 19, Vite 7, Tailwind CSS v4, shadcn/ui component primitives (`src/components/ui/*`).
- URL-state sharing concept (`src/lib/url-state.ts`) and legacy model ID alias mapping (`gpt-4o-mini`, `gpt-4o`, `claude-3-5-sonnet`, etc.).

---

## 2. Critical Findings & Defects Identified

### A. Branding & Links
- All UI copy, metadata, structured data, and footer links referenced `AgentCost.io`, `hello@agentcost.io`, and `https://github.com/n1byn1kt/agentcost`.
- Required rebranding to **CM. Agent Cost Calculator** (`CM. — Cheikh Moustaph`).

### B. Outdated Pricing Data (Only 6 Legacy Models)
- `src/lib/models.ts` contained only 6 outdated models: `gpt-4o-mini`, `gpt-4o`, `claude-3-5-sonnet`, `claude-3-haiku`, `gemini-1-5-flash`, `gemini-1-5-pro`.
- Missing: official source URLs, verification dates, context windows, cached input pricing, cache write pricing, reasoning token billing rules, batch API discounts, long-context tier thresholds, and providers (xAI, DeepSeek, Mistral, Meta hosting providers, OpenRouter).

### C. Financial Formula & Edge-Case Flaws (`src/lib/calculations.ts`)
1. **Incorrect fixed-cost annualization:** `yearlyCost = (monthlyCost / 30) * 365` scaled fixed monthly memory cost ($30/mo) to $365/year instead of $360/year (`× 12`).
2. **No prompt caching accounting:** Risk of double-counting cached tokens at full input rate.
3. **No reasoning token accounting:** Risk of either omitting thinking tokens or double-counting them when already included in output.
4. **No long-context tiering or batch discount modeling.**
5. **No context window overflow warning.**
6. **Micro-currency formatting gap:** Values `< 0.01` rounded to 4 decimals (`$0.0000` for ultra-low per-request costs) and negative numbers were mishandled.
7. **URL state validation gap:** `decodeInputsFromSearch` checked `!isNaN(num)` without `Number.isFinite(num)`, allowing `Infinity`.
8. **Input constraint flaw:** `Calculator.tsx` enforced `min: 1` for `runsPerUserPerDay`, preventing realistic fractional frequencies (e.g. `0.5` runs/day).
9. **Simulated waitlist:** `Waitlist.tsx` stored a flag in `localStorage` pretending to subscribe users to a monitoring backend.

### D. Missing Product Modules
- Missing full Model Calculator (Module A), full Model Comparison (Module B), Agent Calculator (Module C), Multi-Step Workflow Builder (Module D), Infrastructure Calculator (Module E), SaaS Unit Economics (Module F), Agency Pricing Simulator (Module G), Budget Planner (Module H), Reports & Exports (Module I), and Structured Pricing Registry (Module J).
- Missing Light/Dark mode toggle (forced `.dark` in `index.html`).
- Missing multilingual support (English default, Arabic RTL, French).
- Missing automated unit tests, ESLint configuration, and Playwright E2E/responsive tests.

### E. Build & Tooling Blockers on Windows
- Root `pnpm-workspace.yaml` explicitly excluded `win32-x64` native binaries for `esbuild`, `rollup`, `lightningcss`, and `@tailwindcss/oxide`.
- Root `package.json` forced `pnpm` via POSIX `sh -c`.
- `artifacts/agentcost/vite.config.ts` threw a fatal error when `PORT` or `BASE_PATH` environment variables were missing.

---

## 3. Prioritized Implementation Plan

| Priority | Scope | Status |
|---|---|---|
| **P0** | Audit repo, preserve original, isolate dev copy, fix standalone Windows Vite/npm setup | Complete |
| **P1** | Build centralized, zero-UI, high-precision financial engine (`src/lib/finops/*`) + Vitest suite | Complete |
| **P2** | Structured Pricing Registry (Module J) with verified 2026 official rates + Model Calculator (A) + Compare (B) | Complete |
| **P3** | AI Agent Calculator (C) + Multi-Step Automation Workflow Builder (D) | Complete |
| **P4** | SaaS Unit Economics (F) + Agency Pricing Simulator with Margin vs Markup (G) | Complete |
| **P5** | Infrastructure Calculator (E) + Budget Planner & Sensitivity Analysis (H) | Complete |
| **P6** | CM. Design System (`#FAFBF8`, `#09090B`, `#121929`, `#155DFB`, `#6160FF`, `#8B5CF6`, `#10B981`), Landing Page, Interactive Preview | Complete |
| **P7** | Safe Exports (CSV CWE-1236 protected, Excel XML, Print/PDF), 6 Illustrative Demos, EN/AR RTL/FR i18n, QA & Security Audit | In Progress |
| **P8** | Delivery package (`CM-DELIVERY/`) + Desktop/Mobile screenshots + Deployment guide | In Progress |
