/**
 * Phase 1 Headless Chrome Interactive Verification Script:
 * - Twin V-block + 3D 4-way Vernier Caliper on Ø28 h9 shaft
 * - Scale closeup alignment between Main Beam (1 mm) and 50-div Vernier (0.02 mm)
 * - Manual jaw opening gap vs physical stop contact
 * - Inverted internal-nib bore measurement on Ø40 H7 oversize scrap + GB/T verdict grading
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer';

const PORT = 5058;
const BASE_URL = `http://127.0.0.1:${PORT}/`;
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SCRATCH_DIR =
  '/Users/wenbo/.gemini/antigravity/brain/f25c9284-ef88-427f-9243-3388a6001fdf/scratch';

fs.mkdirSync(SCRATCH_DIR, { recursive: true });
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await delay(250);
  }
  throw new Error(`Server at ${url} did not respond within ${timeoutMs} ms`);
}

async function run() {
  const serverProc = spawn('./node_modules/.bin/next', ['start', '-p', String(PORT)], {
    cwd: '/Users/wenbo/Downloads/航空',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let browser;
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  try {
    await waitForServer(BASE_URL);
    console.log('✓ Server ready on', BASE_URL);

    browser = await puppeteer.launch({
      headless: true,
      executablePath: CHROME_PATH,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--window-size=1440,900',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
      ],
      defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
      protocolTimeout: 60000,
    });

    const page = await browser.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(String(err)));
    page.on('requestfailed', (req) =>
      failedRequests.push(`${req.url()} (${req.failure()?.errorText ?? 'failed'})`),
    );

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForSelector('canvas', { timeout: 20000 });
    await delay(1800);

    await page.click('[data-testid="toggle-spin"]');
    await delay(300);

    // 1. Select Ø28 h9 shaft + 0.02mm Vernier Caliper, calibrate + clean + lock screw
    await page.click('[data-testid="workpiece-shaft_28_h9_rough"]');
    await page.click('[data-testid="tool-vernier_caliper_002"]');
    await page.click('[data-testid="btn-calibrate-zero"]');
    await page.click('[data-testid="btn-clean-surface"]');
    await page.click('[data-testid="btn-lock-screw"]');
    await delay(1000);

    const calReading = await page.evaluate(
      () => document.querySelector('[data-testid="live-indicated-mm"]')?.textContent?.trim() ?? '',
    );
    console.log('Caliper Ø28 h9 indicated reading:', calReading);
    await page.screenshot({
      path: path.join(SCRATCH_DIR, 'p1_01_caliper_shaft28_bench.png'),
    });

    // 2. Zoom directly onto Vernier + Main Beam kissing scale line
    await page.click('[data-testid="cam-scale_closeup"]');
    await delay(1400);
    await page.screenshot({
      path: path.join(SCRATCH_DIR, 'p1_02_caliper_scale_closeup.png'),
    });

    // 3. Switch to workpiece view + Manual Jaw mode (38 mm open gap around Ø28 shaft!)
    await page.click('[data-testid="cam-workpiece"]');
    await page.click('[data-testid="btn-jaw-manual"]');
    await delay(1200);
    const manualOpenReading = await page.evaluate(
      () => document.querySelector('[data-testid="live-indicated-mm"]')?.textContent?.trim() ?? '',
    );
    console.log('Manual wide-open jaw reading:', manualOpenReading);
    if (!manualOpenReading.startsWith('38.')) {
      throw new Error(`Expected manual open jaw ~38 mm, got ${manualOpenReading}`);
    }
    await page.screenshot({
      path: path.join(SCRATCH_DIR, 'p1_03_caliper_manual_open_jaw.png'),
    });

    // 4. Switch to Ø40 H7 scrap bore + auto contact + test wrong vs right GB/T verdict
    await page.click('[data-testid="workpiece-flange_bore_40_H7_stepped"]');
    await page.click('[data-testid="btn-calibrate-zero"]');
    await page.click('[data-testid="btn-clean-surface"]');
    await page.click('[data-testid="btn-lock-screw"]');
    await delay(1000);

    const boreReading = await page.evaluate(
      () => document.querySelector('[data-testid="live-indicated-mm"]')?.textContent?.trim() ?? '',
    );
    console.log('Scrap bore Ø40 H7 indicated reading:', boreReading);

    await page.type('[data-testid="input-student-reading"]', '40.04');
    await page.click('[data-testid="verdict-pass"]'); // Deliberately wrong verdict on scrap bore
    await page.click('[data-testid="btn-submit-reading"]');
    await delay(400);

    const wrongFeedback = await page.evaluate(
      () => document.querySelector('[data-testid="attempt-feedback-card"]')?.textContent?.trim() ?? '',
    );
    console.log('Wrong verdict feedback:', wrongFeedback);
    if (!wrongFeedback.includes('合格性判研有误')) {
      throw new Error(`Expected conformity verdict error diagnostic, got: ${wrongFeedback}`);
    }

    // Now correct verdict to Reject & re-submit
    await page.click('[data-testid="verdict-reject"]');
    await page.click('[data-testid="btn-submit-reading"]');
    await delay(400);
    const rightFeedback = await page.evaluate(
      () => document.querySelector('[data-testid="attempt-feedback-card"]')?.textContent?.trim() ?? '',
    );
    console.log('Right verdict feedback:', rightFeedback);
    if (rightFeedback.includes('合格性判研有误')) {
      throw new Error(`Expected reject verdict to clear conformity error, got: ${rightFeedback}`);
    }

    await page.screenshot({
      path: path.join(SCRATCH_DIR, 'p1_04_caliper_bore40_scrap.png'),
    });

    if (consoleErrors.length > 0 || pageErrors.length > 0 || failedRequests.length > 0) {
      throw new Error(
        `Runtime errors:\nconsole=${JSON.stringify(consoleErrors)}\npage=${JSON.stringify(pageErrors)}\nreq=${JSON.stringify(failedRequests)}`,
      );
    }

    console.log('✓ ALL PHASE 1 HEADLESS CHROME CHECKS PASSED WITH 0 ERRORS');
  } finally {
    if (browser) await browser.close();
    serverProc.kill('SIGTERM');
  }
}

run().catch((err) => {
  console.error('PHASE 1 VERIFICATION FAILED:', err);
  process.exit(1);
});
