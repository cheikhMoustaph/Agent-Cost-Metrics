# 11 — Remaining Issues & Future Roadmap

## Open Conditions (Non-Blocking for Local-First v2.0)

1. **`zod` Major Upgrade (`GHSA-mrhx-c7xc-m3w5` — High):**
   - `npm audit --omit=dev` flags `zod <4.6.6` (currently `3.25.76` in `package.json`).
   - Low practical exposure in this client-side-only app (only small user-entered local forms), but should be upgraded to `zod@>=4.6.7` in a dedicated PR alongside `@hookform/resolvers` verification.
2. **Legacy Unused Template Components:**
   - Original template files (`src/components/Calculator.tsx`, `Hero.tsx`, `ModelTable.tsx`, `Presets.tsx`, `Results.tsx`, `Suggestions.tsx`, `Waitlist.tsx`, `src/lib/models.ts`, `calculations.ts`, `presets.ts`, `url-state.ts`) remain in the repo as historical reference and are excluded from the active bundle (`App.tsx`). Deleting or archiving them in a follow-up cleanup will reduce ESLint noise when linting the whole `src/` folder.
3. **Self-Hosted Fonts for Air-Gapped Deployments:**
   - `index.html` loads fonts from Google Fonts CDN. If deployed in restricted corporate networks, font fallbacks render cleanly, though self-hosting `.woff2` files removes the last external network request.
4. **Live FX Rates & Official Pricing Refresh Cadence:**
   - Non-USD currencies (`EUR`, `GBP`, `MAD`, `MRU`) use editable illustrative reference rates rather than live FX feeds.
   - `meta-llama/Llama-3.3-70B-Instruct-Turbo` (Together AI) is flagged `unverified`, and `llama-3.3-70b-versatile` (Groq) is flagged `enterprise` because self-serve pricing was removed.
   - Some Google Gemini / Mistral / OpenRouter entries do not publish explicit context windows in the summarized pricing docs and are honestly displayed as `Unlisted` rather than guessed.
5. **Recharts v2 Deprecation Notice:**
   - `recharts@2.15.x` works cleanly with React 19 via `--legacy-peer-deps`, but shows an npm deprecation notice recommending Recharts v3 for future upgrades.
6. **Manual Verification of Provider PDFs & Invoices:**
   - All calculations are planning estimates and must be reconciled against real provider invoices after launch.
