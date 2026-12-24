# 03 — System Architecture

## 1. Architectural Strategy

**CM. Agent Cost Calculator** uses a **local-first, zero-backend client-side architecture** built on React 19, TypeScript, Vite 7, Tailwind CSS v4, and Recharts. No database, authentication, or paid third-party APIs are required to run or deploy the platform.

## 2. Directory Structure (`artifacts/agentcost/`)

```text
artifacts/agentcost/
├── index.html                        # Fonts (Inter, Space Grotesk, IBM Plex Sans Arabic, Cairo), theme/dir bootstrap
├── vite.config.ts                    # Standalone Vite config with chunk splitting & safe defaults
├── vitest.config.ts                  # Unit test configuration (Node environment)
├── eslint.config.js                  # ESLint flat config (TS + React Hooks + Refresh)
├── public/favicon.svg                # CM. monogram favicon
└── src/
    ├── index.css                     # CM. design tokens, Light/Dark modes, RTL fonts, @media print PDF layout
    ├── main.tsx                      # React root mount
    ├── App.tsx                       # Landing page + 10-module FinOps Workspace shell
    ├── lib/
    │   ├── finops/                   # Independently testable financial engine (ZERO UI imports)
    │   │   ├── decimal.ts            # Safe division, Kahan summation, scaled token cost math
    │   │   ├── pricing.ts            # Module J: Verified 2026 Pricing Registry + legacy alias map
    │   │   ├── model-calculator.ts   # Module A & B: Token/caching/reasoning/batch/long-context engine
    │   │   ├── agent-calculator.ts   # Module C: Context growth series, retries, tools, human review
    │   │   ├── workflow-calculator.ts# Module D: Multi-step n8n/Make/Zapier/Python/API/AI engine
    │   │   ├── infra-calculator.ts   # Module E: Fixed + variable cloud stack + contingency
    │   │   ├── saas-calculator.ts    # Module F: MRR, COGS, Gross/Contribution Margin, Break-even
    │   │   ├── agency-calculator.ts  # Module G: Setup/retainer quote, Margin vs Markup comparator
    │   │   ├── budget-planner.ts     # Module H: Growth curves, Best/Expected/Worst, sensitivity
    │   │   ├── currency.ts           # USD/EUR/GBP/MAD/MRU formatting (illustrative FX note)
    │   │   ├── validation.ts         # Zod schemas & URL protocol safety checks
    │   │   ├── scenarios.ts          # 6 editable illustrative demo scenarios
    │   │   ├── exports.ts            # Safe CSV (CWE-1236), Excel SpreadsheetML XML, localStorage
    │   │   ├── legacy-adapter.ts     # Backward compatibility for old URL estimates
    │   │   ├── finops.test.ts        # Vitest verification suite (hand-computed benchmarks)
    │   │   └── index.ts              # Barrel export
    │   ├── i18n/                     # EN (default), AR (RTL), FR dictionaries
    │   └── workspace-context.tsx     # Shared state synced across all 10 modules & localStorage
    └── components/
        ├── layout/Navbar.tsx         # Brand, navigation, currency, EN/AR/FR, Light/Dark toggle
        ├── LandingHero.tsx           # Product overview, audience, why it matters, interactive preview
        ├── DemoScenariosBar.tsx      # 6 illustrative scenario loaders
        ├── Footer.tsx                # CM. attribution, verification date, honest disclaimer
        ├── shared/FinOpsPrimitives.tsx
        └── modules/                  # Focused UI for Modules A through J
```

## 3. Security & Privacy Architecture

- **Zero external data transmission:** All calculations run locally in browser memory.
- **Persistence:** Only `cm_theme`, `cm_locale`, user-saved scenarios, and user-added custom models are stored in `localStorage`.
- **CSV / Excel Injection Defense (OWASP CWE-1236):** Every string exported starting with `=`, `+`, `-`, `@`, `\t`, or `\r` is prefixed with a single quote `'`.
- **XML Escaping:** All SpreadsheetML cells escape `&`, `<`, `>`, `"`, and `'`.
- **Zero Vulnerable Spreadsheet Dependencies:** Multi-sheet Excel `.xls` files are generated using pure standards-compliant SpreadsheetML XML instead of vulnerable legacy packages like `xlsx@0.18.5`.
- **Input Validation:** Finite numeric guards prevent `NaN`/`Infinity` propagation; Zod validates custom models and blocks unsafe `javascript:` URLs.

## 4. Persistence Keys (`localStorage`)

| Key | Purpose |
|---|---|
| `cm_theme` | `'light'` or `'dark'` |
| `cm_locale` | `'en'`, `'ar'`, or `'fr'` |
| `cm_agent_cost_saved_scenarios_v2` | User-saved calculation snapshots |
| `cm_agent_cost_custom_models_v2` | User-defined custom model pricing entries |
