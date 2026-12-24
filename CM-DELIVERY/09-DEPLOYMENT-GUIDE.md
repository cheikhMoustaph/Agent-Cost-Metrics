# 09 — Local Preview & Deployment Guide

## 1. Local Development & Preview

All commands execute inside the isolated standalone app directory:

```powershell
cd C:\Users\PC\Desktop\PROJECT\CM-Agent-Cost-Calculator\artifacts\agentcost
npm install --legacy-peer-deps
npm run dev
```

Open `http://127.0.0.1:5173`.

### Production Build & Verification Commands

```powershell
npm run typecheck   # TypeScript strict check
npm test            # Vitest financial calculation & security tests
npm run lint        # ESLint check
npm run build       # Production static bundle -> dist/public/
npm run serve       # Local preview of built dist/public/
```

## 2. Static Hosting Deployment (Vercel / Cloudflare Pages / Netlify)

Because **CM. Agent Cost Calculator** is 100% client-side with zero backend or secrets required, it deploys cleanly to any static host:

- **Root Directory:** `artifacts/agentcost`
- **Build Command:** `npm run build`
- **Install Command:** `npm install --legacy-peer-deps`
- **Output Directory:** `dist/public`
- **Environment Variables:** None required (`PORT` and `BASE_PATH` default safely to `5173` and `/`).

## 3. Recommended Production HTTP Headers

```text
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

> **Note:** No production deployment or git push has been executed automatically, in accordance with mission authorization rules.
