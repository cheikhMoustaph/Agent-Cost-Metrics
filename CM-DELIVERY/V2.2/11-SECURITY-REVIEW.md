# 11 — Security Review & 12 — Deployment Guide & 13 — Remaining Issues (V2.2)

- **Commercial CTA Privacy:** Links strictly to `https://cheikhmoustaph.com` with zero query params or calculation data in URLs.
- **No Unverified Scraping:** Pricing update CLI validates typed source of truth and snapshots; scheduled GitHub Action workflow (`.github/workflows/pricing-check.yml`) is **disabled by default** (`workflow_dispatch` only).
- **Favicon & OG Assets:** Official transparent PNG preserved with original colors/proportions; old placeholder `favicon.svg` and `opengraph.jpg` removed; `?v=2.2` cache-busting added.
- **Open Condition:** `zod <4.6.6` (`GHSA-mrhx-c7xc-m3w5` — High) remains tracked for dedicated Zod v4 migration PR (client-only bounded local forms).
- **Deployment Status:** Current public Vercel deployment (`https://cm-agent-cost-calculator.vercel.app`) was **NOT overwritten**, and V2.2 changes remain safely isolated on branch **`feat/cm-finops-v2.2`** awaiting your explicit merge/deploy approval.
