# 08 — Security Audit

**Audit Date:** 2026-12-24  
**Scope:** `C:\Users\PC\Desktop\PROJECT\CM-Agent-Cost-Calculator\artifacts\agentcost`

---

## 1. Automated Dependency Vulnerability Review (`npm audit --omit=dev`)

| Package | Severity | Advisory | Status / Remediation |
|---|---|---|---|
| `zod` (`<4.6.6`) | **High** | `GHSA-mrhx-c7xc-m3w5` — Memory exhaustion while validating oversized constrained collections | **Documented (Open Condition).** Upgrading to `zod@4.6.7` is a major breaking version change (`^3.25.76` currently matches root monorepo). Application only validates small client-side user forms (`customModelSchema`, `savedScenarioSchema`) with tight `.max()` bounds; no untrusted server-side payload ingestion exists. Recommended upgrade in a dedicated migration PR after verifying `@hookform/resolvers` Zod v4 compatibility. |

---

## 2. Static & Application Security Controls Verified

| Control | Implementation | Result |
|---|---|---|
| **Secrets & API Keys** | Pure local-first client app; zero API keys, tokens, `.env` secrets, or backend credentials committed | PASS |
| **CSV Formula Injection (OWASP CWE-1236)** | `sanitizeCsvCell()` prefixes string values starting with `=`, `+`, `-`, `@`, `\t`, `\r` with `'` | PASS (Unit tested) |
| **Excel XML Injection** | `escapeXml()` escapes `&`, `<`, `>`, `"`, `'` AND prefixes formula triggers; avoids vulnerable `xlsx@0.18.5` | PASS (Unit tested) |
| **XSS / URL Scheme Injection** | `customModelSchema` enforces `http://` or `https://` URLs; `javascript:` rejected; zero `dangerouslySetInnerHTML` in application code | PASS (Unit tested) |
| **External Data Leakage** | Zero analytics, zero tracking scripts, zero outbound API calls (only optional Google Fonts stylesheet link) | PASS |
| **Demo Data Isolation** | All 6 demo scenarios are static offline fixtures explicitly badged "Illustrative Demo Data" | PASS |
| **Filename Sanitization** | `triggerFileDownload()` strips non-alphanumeric characters outside `[a-zA-Z0-9._-]` | PASS |
| **Numeric DoS / NaN / Infinity** | `safeNumber`, `clamp`, `safeDivide`, and Zod `.finite()` prevent `Infinity`/`NaN` propagation | PASS (Unit tested) |
| **No Source Maps in Prod** | `vite.config.ts` sets `build.sourcemap = false` | PASS |
| **Original Repo Integrity** | `C:\Users\PC\Agent-Cost-Metrics` preserved completely untouched | PASS |

---

## 3. Recommended Hardening for Production Hosting
1. Configure HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, CSP).
2. Migrate `zod` from `3.25.x` to `>=4.6.6` once `@hookform/resolvers` compatibility is validated.
3. Self-host Google Fonts (`Inter`, `Space Grotesk`, `IBM Plex Sans Arabic`, `Cairo`, `JetBrains Mono`) if strict air-gapped or zero-third-party CSP compliance is required.
