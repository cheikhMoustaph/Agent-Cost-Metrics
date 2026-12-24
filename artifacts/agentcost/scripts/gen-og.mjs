import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const logoPath = 'C:\\Users\\PC\\Desktop\\PROJECT\\CM-Agent-Cost-Calculator\\artifacts\\agentcost\\public\\logo-cm.png';
const logoB64 = fs.readFileSync(logoPath).toString('base64');
const outPub = 'C:\\Users\\PC\\Desktop\\PROJECT\\CM-Agent-Cost-Calculator\\artifacts\\agentcost\\public\\og-image.png';
const outDel = 'C:\\Users\\PC\\Desktop\\PROJECT\\CM-Agent-Cost-Calculator\\CM-DELIVERY\\V2.2\\brand-assets\\og-image.png';

const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px; height: 630px; overflow: hidden;
    background: #121929;
    font-family: Inter, 'Segoe UI', system-ui, sans-serif;
    color: #FAFBF9;
    display: flex; align-items: center; justify-content: space-between;
    padding: 64px 72px;
    position: relative;
  }
  .grid {
    position: absolute; inset: 0;
    background-image:
      linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px);
    background-size: 48px 48px;
  }
  .left { position: relative; z-index: 2; max-width: 680px; }
  .badge {
    display: inline-flex; align-items: center; gap: 10px;
    border: 1px solid rgba(21,93,251,0.5); background: rgba(21,93,251,0.14);
    border-radius: 999px; padding: 8px 16px;
    font-size: 14px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase;
    color: #93C5FD; margin-bottom: 28px;
  }
  .dot { width: 8px; height: 8px; border-radius: 99px; background: #10B981; }
  .brand-row { display: flex; align-items: center; gap: 22px; margin-bottom: 24px; }
  .logo-box {
    width: 88px; height: 88px; border-radius: 22px;
    background: #FAFBF9; display: flex; align-items: center; justify-content: center;
    padding: 10px; box-shadow: 0 20px 50px rgba(0,0,0,0.4);
  }
  .logo-box img { width: 100%; height: 100%; object-fit: contain; }
  h1 { font-size: 50px; font-weight: 800; letter-spacing: -0.03em; line-height: 1.08; }
  h1 span { color: #60A5FA; }
  .sub { font-size: 24px; color: #CBD5E1; margin-top: 18px; line-height: 1.4; }
  .pills { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 34px; }
  .pill {
    border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.06);
    padding: 8px 14px; border-radius: 10px; font-size: 14px; font-weight: 600; color: #E2E8F0;
  }
  .right {
    position: relative; z-index: 2; width: 340px; height: 390px;
    border-radius: 24px; border: 1px solid rgba(255,255,255,0.12);
    background: #09090B; padding: 28px; display: flex; flex-direction: column; justify-content: space-between;
    box-shadow: 0 30px 70px rgba(0,0,0,0.5);
  }
  .r-title { font-size: 13px; text-transform: uppercase; letter-spacing: 0.1em; color: #94A3B8; font-weight: 700; }
  .r-sub { font-size: 12px; color: #10B981; font-weight: 600; margin-top: 6px; }
  .bars { display: flex; align-items: flex-end; gap: 16px; height: 190px; padding-top: 12px; border-bottom: 1px solid rgba(255,255,255,0.12); }
  .bar { flex: 1; border-radius: 10px 10px 0 0; }
  .b1 { height: 42%; background: #155DFB; }
  .b2 { height: 64%; background: #6366F1; }
  .b3 { height: 82%; background: #8B5CF6; }
  .b4 { height: 96%; background: #10B981; }
  .b5 { height: 55%; background: #06B6D4; }
  .r-foot { display: flex; justify-content: space-between; font-size: 13px; color: #94A3B8; }
  .r-foot strong { color: #FAFBF9; font-family: monospace; }
</style>
</head>
<body>
  <div class="grid"></div>
  <div class="left">
    <div class="badge"><span class="dot"></span>AI Cost Intelligence & FinOps Platform</div>
    <div class="brand-row">
      <div class="logo-box"><img src="data:image/png;base64,${logoB64}" alt="CM Logo" /></div>
      <h1>CM. Agent Cost<br/><span>Calculator</span></h1>
    </div>
    <p class="sub">Estimate, compare, and optimize LLM tokens, AI agents, RAG pipelines, workflows, SaaS margins & agency retainers.</p>
    <div class="pills">
      <span class="pill">12+ Providers</span>
      <span class="pill">Model Optimizer</span>
      <span class="pill">RAG Cost Engine</span>
      <span class="pill">EN · AR RTL · FR</span>
    </div>
  </div>
  <div class="right">
    <div>
      <div class="r-title">FinOps Telemetry · V2.2</div>
      <div class="r-sub">Verified Registry & Boundary Rules</div>
    </div>
    <div class="bars">
      <div class="bar b1"></div>
      <div class="bar b2"></div>
      <div class="bar b3"></div>
      <div class="bar b4"></div>
      <div class="bar b5"></div>
    </div>
    <div class="r-foot">
      <span>Local-First</span>
      <strong>cheikhmoustaph.com</strong>
    </div>
  </div>
</body>
</html>`;

const browser = await chromium.launch({
  executablePath: 'C:\\Users\\PC\\AppData\\Local\\ms-playwright\\chromium-1228\\chrome-win64\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: 'load' });
await page.waitForTimeout(200);
await page.screenshot({ path: outPub });
fs.copyFileSync(outPub, outDel);
await browser.close();
console.log('OG_IMAGE_GENERATED_OK', fs.statSync(outPub).size, 'bytes');
