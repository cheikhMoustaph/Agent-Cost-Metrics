/**
 * Headless Playwright QA & Screenshot Suite for CM. Agent Cost Calculator
 * Serves dist/public on a local ephemeral port, verifies zero console/page errors,
 * tests desktop (1920, 1440), tablet (768), mobile (390), Arabic RTL, dark/light mode,
 * module switching, demo loading, and CSV/Excel export downloads.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const APP_DIR = 'C:\\Users\\PC\\Desktop\\PROJECT\\CM-Agent-Cost-Calculator\\artifacts\\agentcost';
const DIST_DIR = path.join(APP_DIR, 'dist', 'public');
const DESKTOP_SHOTS = 'C:\\Users\\PC\\Desktop\\PROJECT\\CM-Agent-Cost-Calculator\\CM-DELIVERY\\screenshots\\desktop';
const MOBILE_SHOTS = 'C:\\Users\\PC\\Desktop\\PROJECT\\CM-Agent-Cost-Calculator\\CM-DELIVERY\\screenshots\\mobile';
const CHROME_EXE = 'C:\\Users\\PC\\AppData\\Local\\ms-playwright\\chromium-1228\\chrome-win64\\chrome.exe';

fs.mkdirSync(DESKTOP_SHOTS, { recursive: true });
fs.mkdirSync(MOBILE_SHOTS, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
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
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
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

  const consoleErrors = [];
  const pageErrors = [];
  const checks = [];

  const record = (name, ok, details = '') => {
    checks.push({ name, ok, details });
    console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${details ? ' — ' + details : ''}`);
  };

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      acceptDownloads: true,
    });
    const page = await context.newPage();

    page.on('console', msg => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Ignore external font network failures if offline
        if (!text.includes('fonts.googleapis.com') && !text.includes('fonts.gstatic.com')) {
          consoleErrors.push(text);
        }
      }
    });
    page.on('pageerror', err => pageErrors.push(err.message));

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);

    // 1. Desktop 1440 Light Mode Landing
    const monthlyText = await page.getByTestId('hero-preview-monthly').textContent();
    record('Hero preview renders calculated monthly cost', Boolean(monthlyText && monthlyText.includes('$')), monthlyText?.trim());
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '01-landing-1440-light.png'), fullPage: false });

    // Check overflow at 1440
    const overflow1440 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    record('No horizontal overflow at 1440px', !overflow1440);

    // 2. Model Calculator & Chart
    await page.getByTestId('tab-model').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '02-module-model-1440.png'), fullPage: false });

    // Test changing requests updates KPI
    const beforeKpi = await page.getByTestId('model-kpi-monthly').textContent();
    await page.getByTestId('input-req-day').fill('2000');
    await page.waitForTimeout(250);
    const afterKpi = await page.getByTestId('model-kpi-monthly').textContent();
    record('Model KPI recalculates live on input change', beforeKpi !== afterKpi, `${beforeKpi} -> ${afterKpi}`);

    // 3. Model Comparison
    await page.getByTestId('tab-compare').click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '03-module-compare-1440.png'), fullPage: false });

    // 4. AI Agent Calculator
    await page.getByTestId('tab-agent').click();
    await page.waitForTimeout(500);
    const agentKpi = await page.getByTestId('agent-kpi-monthly').textContent();
    record('AI Agent module renders KPI', Boolean(agentKpi?.includes('$')), agentKpi?.trim());
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '04-module-agent-1440.png'), fullPage: false });

    // 5. Demo scenario load (SaaS 1000 users)
    await page.getByTestId('demo-ai-saas-1000-users').click();
    await page.waitForTimeout(400);
    const saasGm = await page.getByTestId('saas-kpi-gm').textContent();
    record('Illustrative SaaS demo loads & calculates Gross Margin', Boolean(saasGm?.includes('%')), saasGm?.trim());
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '05-module-saas-1440.png'), fullPage: false });

    // 6. Agency Pricing (Margin vs Markup)
    await page.getByTestId('tab-agency').click();
    await page.waitForTimeout(400);
    const agencySetup = await page.getByTestId('agency-kpi-setup').textContent();
    record('Agency Pricing module renders Setup Fee', Boolean(agencySetup?.includes('$')), agencySetup?.trim());
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '06-module-agency-1440.png'), fullPage: false });

    // 7. Budget Planner
    await page.getByTestId('tab-budget').click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '07-module-budget-1440.png'), fullPage: false });

    // 8. Export CSV & Excel verification
    await page.getByTestId('tab-reports').click();
    await page.waitForTimeout(400);
    const [csvDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('button-export-csv').click(),
    ]);
    const csvName = csvDownload.suggestedFilename();
    record('CSV export triggers download', csvName.endsWith('.csv'), csvName);

    const [xlsDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('button-export-excel').click(),
    ]);
    const xlsName = xlsDownload.suggestedFilename();
    record('Excel XML export triggers download', xlsName.endsWith('.xls'), xlsName);

    // 9. Dark mode toggle at 1920px
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.getByTestId('toggle-theme').click();
    await page.getByTestId('tab-model').click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
    const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    const overflow1920 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    record('Dark mode toggles cleanly & no overflow at 1920px', isDark && !overflow1920);
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '08-landing-1920-dark.png'), fullPage: false });

    // 10. Arabic RTL verification (Desktop 1440)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByTestId('select-language').selectOption('ar');
    await page.waitForTimeout(500);
    const dirAr = await page.evaluate(() => document.documentElement.getAttribute('dir'));
    const overflowAr = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    record('Arabic RTL sets dir="rtl" with zero horizontal overflow', dirAr === 'rtl' && !overflowAr);
    await page.screenshot({ path: path.join(DESKTOP_SHOTS, '09-landing-1440-ar-rtl-dark.png'), fullPage: false });

    // 11. French verification
    await page.getByTestId('select-language').selectOption('fr');
    await page.waitForTimeout(300);
    const dirFr = await page.evaluate(() => document.documentElement.getAttribute('dir'));
    record('French switches cleanly back to LTR', dirFr === 'ltr');

    // Switch back to EN + Light for tablet/mobile shots
    await page.getByTestId('select-language').selectOption('en');
    await page.getByTestId('toggle-theme').click();
    await page.waitForTimeout(300);

    // 12. Tablet 768px
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    const overflow768 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    record('No horizontal overflow at 768px', !overflow768);
    await page.screenshot({ path: path.join(MOBILE_SHOTS, '01-tablet-768-light.png'), fullPage: false });

    // 13. Mobile 390px EN
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    const overflow390 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    record('No horizontal overflow at 390px (EN)', !overflow390);
    await page.screenshot({ path: path.join(MOBILE_SHOTS, '02-mobile-390-en-light.png'), fullPage: false });

    // 14. Mobile 390px AR RTL
    await page.getByTestId('select-language').selectOption('ar');
    await page.waitForTimeout(400);
    const overflow390Ar = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    record('No horizontal overflow at 390px (AR RTL)', !overflow390Ar);
    await page.screenshot({ path: path.join(MOBILE_SHOTS, '03-mobile-390-ar-rtl.png'), fullPage: false });

    record('Zero console errors', consoleErrors.length === 0, consoleErrors.join('; '));
    record('Zero uncaught page errors', pageErrors.length === 0, pageErrors.join('; '));

    await context.close();
  } finally {
    await browser.close();
    server.close();
  }

  const failed = checks.filter(c => !c.ok);
  console.log(`\nSUMMARY: ${checks.length - failed.length}/${checks.length} checks passed.`);
  if (failed.length > 0) process.exit(1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
