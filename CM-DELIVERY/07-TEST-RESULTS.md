# 07 — Automated Verification & Test Results

**Verification Date:** 2026-12-24  
**Environment:** Windows PowerShell · Node `v24.14.0` · Vitest `3.2.7` · Playwright Core + Chromium `1228`

---

## 1. Summary Table

| Gate | Command / Tool | Result | Exit Code |
|---|---|---|:---:|
| **TypeScript Check** | `npm run typecheck` (`tsc --noEmit`) | **0 errors** | `0` |
| **ESLint (active source)** | `npx eslint src/App.tsx src/lib/finops ... --max-warnings 0` | **0 errors, 0 warnings** | `0` |
| **Financial Engine Unit Tests** | `npm test` (`vitest run`) | **27 / 27 passed** | `0` |
| **Production Build** | `npm run build` (`vite build`) | **Built in 15.79s** (2,136 modules) | `0` |
| **Playwright E2E & Responsive** | `node scripts/verify-ui.mjs` | **16 / 16 passed** | `0` |
| **Console / Page Errors** | Headless Chromium console & pageerror hooks | **0 errors** | `0` |
| **Dependency Security Audit** | `npm audit --omit=dev` | **1 High (`zod <4.6.6`, GHSA-mrhx-c7xc-m3w5)** | `1` (documented condition) |
| **Original Repo Preserved** | `git -C C:\Users\PC\Agent-Cost-Metrics status --short` | **Empty (0 modifications)** | `0` |

---

## 2. Production Bundle Breakdown

| Chunk | Size | Gzipped |
|---|---:|---:|
| `dist/public/index.html` | 2.72 kB | 1.05 kB |
| `dist/public/assets/index-BaRMbkRc.css` | 107.79 kB | 18.20 kB |
| `dist/public/assets/index-CkuZU0Jr.js` | 435.31 kB | 122.12 kB |
| `dist/public/assets/charts-C7-cYwjZ.js` | 446.26 kB | 120.35 kB |
| `dist/public/assets/motion-CKoxYgLW.js` | 0.51 kB | 0.33 kB |
| `dist/public/assets/vendor-CoUuZikt.js` | 0.03 kB | 0.05 kB |

---

## 3. Financial Engine Unit Tests (`27 / 27 PASSED`)

Verified against independently hand-computed expectations:
- Scaled decimal token cost math (`tokenCost`), Kahan summation (`preciseSum`), and safe division (`safeDivide`).
- Module A: GPT-6.2 Sol workload with prompt caching (`$91.00/mo`, zero double-counting), cached > input clamping, reasoning tokens bundled vs separate (both `$24.00/mo` cleanly), Claude Haiku 5.5 long-context switch (`$6.25/mo`), Batch API 50% discount (short `$0.60`, long `$9.50`), DeepSeek 50% off-peak blend (`$0.75`), and fixed cost `× 12` annualization (`$1,200/yr`).
- Module B: Registry provenance completeness (≥20 entries, HTTPS URLs, ISO dates), enterprise exclusion from cheapest ranking, legacy URL alias mapping (`gpt-4o-mini` → `gpt-6-luna`).
- Module C: Exact arithmetic context growth series (`1000+1500+2000+2500 = 7000 tok/task`), tool calls, fixed memory, human review labor (`$64.40/mo`, `$0.644/task`).
- Module D: Multi-step workflow combining platform fee + Zapier + disabled step + AI step (`$32.00/mo`, `$0.032/run`).
- Module E: Infrastructure fixed + variable + 10% contingency (`$110.00/mo`, `$1,320/yr`).
- Module F: SaaS unit economics (`$10,000` MRR, `78%` GM, `40` break-even customers) + zero-customer & negative-CM safety (`breakEvenCustomers === null`, finite outputs).
- Module G: Agency Margin vs Markup (`50%` margin on `$1,000` = `$2,000` vs `50%` markup = `$1,500`), safe clamping at `≥ 100%` margin.
- Module H: Compound growth & threshold breach detection (Expected M3, Worst M2).
- Module I: CSV formula injection defense (CWE-1236), XML escaping (`&apos;=1+1`), UTF-8 BOM CSV and SpreadsheetML XML generation.
- Validation: Zod rejecting `javascript:` URLs, legacy fixed-memory `× 12` fix, negative/micro currency formatting.

---

## 4. Playwright Browser Verification (`16 / 16 PASSED`)

```text
PASS | Hero preview renders calculated monthly cost — $146.70
PASS | No horizontal overflow at 1440px
PASS | Model KPI recalculates live on input change — $146.70 -> $586.80
PASS | AI Agent module renders KPI — $680.44
PASS | Illustrative SaaS demo loads & calculates Gross Margin — 82.7%
PASS | Agency Pricing module renders Setup Fee — $20,533.33
PASS | CSV export triggers download — cm-agent-cost-report-2026-12-24.csv
PASS | Excel XML export triggers download — cm-agent-cost-report-2026-12-24.xls
PASS | Dark mode toggles cleanly & no overflow at 1920px
PASS | Arabic RTL sets dir="rtl" with zero horizontal overflow
PASS | French switches cleanly back to LTR
PASS | No horizontal overflow at 768px
PASS | No horizontal overflow at 390px (EN)
PASS | No horizontal overflow at 390px (AR RTL)
PASS | Zero console errors
PASS | Zero uncaught page errors
```
*(Initial run caught 390px mobile header overflow — fixed by compacting the navbar wordmark on `<sm` viewports and adding `overflow-x: clip`, verified `16/16` passing on re-run.)*

---

## 5. Captured Screenshots

- Desktop (`CM-DELIVERY/screenshots/desktop/`): `01-landing-1440-light.png` through `09-landing-1440-ar-rtl-dark.png` (9 captures).
- Mobile & Tablet (`CM-DELIVERY/screenshots/mobile/`): `01-tablet-768-light.png`, `02-mobile-390-en-light.png`, `03-mobile-390-ar-rtl.png` (3 captures).
