# 12 — V2.2 Deployment Guide

Current live V2.1 remains untouched at `https://cm-agent-cost-calculator.vercel.app`.  
When approved to deploy V2.2 from branch `feat/cm-finops-v2.2`:

```powershell
cd C:\Users\PC\Desktop\PROJECT\CM-Agent-Cost-Calculator\artifacts\agentcost
npm install --legacy-peer-deps
npm run typecheck
npm test
npm run build
vercel deploy --prod
```
