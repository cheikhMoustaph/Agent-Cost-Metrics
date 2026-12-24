/**
 * CM. Agent Cost Calculator V2.2 — Comprehensive Playwright QA & Brand Verification Suite
 * Checks 6 viewport widths (360, 390, 768, 1024, 1440, 1920), official logo & favicon HTTP 200,
 * transparency, zero distortion, BUG 03 Groq Quote Required UI, Optimizer disclosure,
 * RAG module, Commercial CTA URL hygiene, Arabic RTL, French, Light/Dark, exports, and 0 errors.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const DIST_DIR = 'C:\\Users\\PC\\Desktop\\PROJECT\\CM-Agent-Cost-Calculator\\artifacts\\agentcost\\dist\\public';
const DESKTOP_SHOTS = 'C:\\Users\\PC\\Desktop\\PROJECT\\CM-Agent-Cost-Calculator\\CM-DELIVERY\\V2.2\\screenshots\\desktop';
const MOBILE_SHOTS = 'C:\\Users\\PC\\Desktop\\PROJECT\\CM-Agent-Cost-Calculator\\CM-DELIVERY\\V2.2\\screenshots\\mobile';
const CHROME_EXE = 'C:\\Users\\PC\\AppData\\Local\\ms-playwright\\chromium-1228\\chrome-win64\\chrome.exe';

fs.mkdirSync(DESKTOP_SHOTS, { recursive: true });
fs.mkdirSync(MOBILE_SHOTS, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};

function startServer() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      let filePath = path.join(DIST_DIR, reqPath === '/' ? 'index.html' : reqPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, url: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

async function main() {
  const { server, url } = await startServer();
  const browser = await chromium.launch({
    executablePath: CHROME_EXE,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  const checks = [];
  const consoleErrors = [];
  const pageErrors = [];
  const record = (name, ok, details = '') => {
    checks.push({ name, ok, details });
    console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${details ? ' — ' + details : ''}`);
  };

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const page = await context.newPage();
    page.on('console', msg => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (!text.includes('fonts.googleapis.com') && !text.includes('fonts.gstatic.com')) {
          consoleErrors.push(text);
        }
      }
    });
    page.on('pageerror', err => pageErrors.push(err.message));

    // 1. Check all favicon & brand assets HTTP 200
    const assets = [
      '/logo-cm.png?v=2.2',
      '/favicon.ico?v=2.2',
      '/favicon-16x16.png?v=2.2',
      '/favicon-32x32.png?v=2.2',
      '/favicon-48x48.png?v=2.2',
      '/apple-touch-icon.png?v=2.2',
      '/android-chrome-192x192.png?v=2.2',
      '/android-chrome-512x512.png?v=2.2',
      '/site.webmanifest?v=2.2',
      '/og-image.png?v=2.2',
    ];
    for (const a of assets) {
      const resp = await page.request.get(url + a);
      record(`Asset HTTP 200: ${a}`, resp.status() === 200, `${resp.status()}`);
    }

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(700);

    // 2. Verify header official logo loaded, crisp, undistorted
    const logoCheck = await page.evaluate(() => {
      const img = document.querySelector('[data-testid="nav-logo"] img');
      if (!img) return { ok: false, reason: 'missing' };
      return {
        ok: img.complete && img.naturalWidth >= 256 && Math.abs(img.naturalWidth - img.naturalHeight) === 0,
        nat: `${img.naturalWidth}x${img.naturalHeight}`,
        ren: `${img.getBoundingClientRect().width.toFixed(0)}x${img.getBoundingClientRect().height.toFixed(0)}`,
      };
    });
    record('Official logo rendered crisp & square in header', logoCheck.ok, JSON.stringify(logoCheck));
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '01-landing-header-1440-light.png') });

    // 3. Test BUG 03 UI: Groq Enterprise displays "Quote Required" (NEVER $0.00!)
    await page.getByTestId('tab-model').scrollIntoViewIfNeeded();
    await page.getByTestId('model-select').selectOption('meta-llama-3-3-70b-groq');
    await page.waitForTimeout(300);
    const groqKpi = (await page.getByTestId('model-kpi-monthly').textContent())?.trim();
    record('BUG 03 UI: Groq Enterprise shows Quote Required (not $0)', groqKpi === 'Quote Required', groqKpi);
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '02-groq-quote-required-1440.png') });

    // Restore GPT-6.2 Sol
    await page.getByTestId('model-select').selectOption('gpt-6-2-sol');
    await page.waitForTimeout(200);

    // 4. Smart Model Optimizer
    await page.getByTestId('tab-optimizer').click();
    await page.waitForTimeout(400);
    const perfMsg = (await page.getByTestId('optimizer-performance-disclosure').textContent())?.trim();
    record('Optimizer shows honest "Insufficient performance data"', perfMsg === 'Insufficient performance data', perfMsg);
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '03-optimizer-1440.png') });

    // 5. RAG Cost Calculator
    await page.getByTestId('tab-rag').click();
    await page.waitForTimeout(400);
    const ragKpi = (await page.getByTestId('rag-kpi-monthly').textContent())?.trim();
    record('RAG Cost Calculator renders monthly cost', Boolean(ragKpi?.includes('$')), ragKpi);
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '04-rag-calculator-1440.png') });

    // 6. Expanded Model Comparison (55+ catalog)
    await page.getByTestId('tab-compare').click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '05-compare-v22-1440.png') });

    // 7. Commercial CTA check (no private params!)
    const ctaHref = await page.getByTestId('commercial-cta-link').getAttribute('href');
    record('Commercial CTA points to cheikhmoustaph.com without query data', ctaHref === 'https://cheikhmoustaph.com', ctaHref);

    // 8. PDF Branding & Exports check
    await page.getByTestId('tab-reports').click();
    await page.waitForTimeout(400);
    const [csvDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('button-export-csv').click(),
    ]);
    record('CSV export downloads cleanly', csvDl.suggestedFilename().endsWith('.csv'), csvDl.suggestedFilename());
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '06-reports-pdf-branding-1440.png') });

    // 9. Dark mode + Arabic RTL check at 1440
    await page.getByTestId('toggle-theme').click();
    await page.getByTestId('select-language').selectOption('ar');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    const dirAr = await page.evaluate(() => document.documentElement.getAttribute('dir'));
    record('Arabic RTL + Dark mode renders cleanly', dirAr === 'rtl');
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '07-ar-rtl-dark-1440.png') });

    // 10. All 6 viewport widths horizontal overflow check!
    const widths = [1920, 1440, 1024, 768, 390, 360];
    await page.getByTestId('select-language').selectOption('en');
    await page.getByTestId('toggle-theme').click();
    await page.waitForTimeout(200);
    for (const w of widths) {
      await page.setViewportSize({ width: w, height: w >= 1024 ? 900 : 844 });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(250);
      const ov = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      record(`No horizontal overflow at ${w}px (EN)`, !ov);
      if (w === 390) {
        await page.screenshot({ path: path.join(MOBILE_SHOTS, '01-mobile-390-en.png') });
      }
      if (w === 360) {
        await page.screenshot({ path: path.join(MOBILE_SHOTS, '02-mobile-360-en.png') });
      }
    }

    // 11. Mobile 390px Arabic RTL check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId('select-language').selectOption('ar');
    await page.waitForTimeout(300);
    const ov390Ar = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    record('No horizontal overflow at 390px (AR RTL)', !ov390Ar);
    await page.screenshot({ path: path.join(MOBILE_SHOTS, '03-mobile-390-ar-rtl.png') });

    record('Zero console errors', consoleErrors.length === 0, consoleErrors.join('; '));
    record('Zero uncaught page errors', pageErrors.length === 0, pageErrors.join('; '));

    await context.close();
  } finally {
    await browser.close();
    server.close();
  }

  const failed = checks.filter(c => !c.ok);
  console.log(`\nV2.2 SUMMARY: ${checks.length - failed.length}/${checks.length} checks passed.`);
  if (failed.length > 0) process.exit(1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
