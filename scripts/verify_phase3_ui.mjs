/**
 * Phase 3 Comprehensive Headless Chrome Verification Script:
 * - 25.000 mm Micrometer Setting Rod physical zeroing
 * - GB/T 1957 Smooth Limit Gauges (Go / No-Go Plug & Snap + forced jamming warning)
 * - Self-Centering Dial Bore Gauge & Tubular Inside Micrometer 3D visuals
 * - Stylus Roughness Profilometer (Ra/Rz + GB/T 10610 cutoff filter check)
 * - Exam Lock Mode (spoiler lock), Markdown Report Export, and 14 Handbook Drawings
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer';

const PORT = 5062;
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
    await delay(1600);

    await page.click('[data-testid="toggle-spin"]');
    await delay(300);

    // 1. Test 25.000 mm Setting Rod physical zeroing on Outside Micrometer
    await page.click('[data-testid="btn-setting-rod"]');
    await page.click('[data-testid="cam-workpiece"]');
    await delay(1200);

    const rodReading = await page.evaluate(
      () => document.querySelector('[data-testid="live-indicated-mm"]')?.textContent?.trim() ?? '',
    );
    console.log('25mm Setting Rod uncalibrated reading:', rodReading);
    if (rodReading !== '25.020 mm') {
      throw new Error(`Expected 25.020 mm with +0.020 zero offset on 25mm rod, got ${rodReading}`);
    }
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'p3_01_setting_rod_25mm.png') });
    await page.click('[data-testid="btn-calibrate-zero"]');
    await delay(400);

    // 2. Test Smooth Limit Gauge (Plug Gauge) on Ø40 H7 oversize scrap bore
    await page.click('[data-testid="workpiece-flange_bore_40_H7_stepped"]');
    await page.click('[data-testid="tool-limit_gauge"]');
    await page.click('[data-testid="btn-gauge-nogo"]');
    await page.click('[data-testid="btn-gauge-forced"]');
    await delay(1000);

    const gaugeText = await page.evaluate(
      () => document.querySelector('[data-testid="limit-gauge-card"]')?.textContent?.trim() ?? '',
    );
    console.log('Limit Gauge feedback:', gaugeText);
    if (!gaugeText.includes('超差报废') || !gaugeText.includes('蛮力硬塞')) {
      throw new Error(`Expected oversize scrap + forced warning on limit gauge, got: ${gaugeText}`);
    }
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'p3_02_limit_gauge_plug_nogo_scrap.png') });

    // 3. Test Self-Centering Dial Bore Gauge & Tubular Inside Micrometer 3D models
    await page.click('[data-testid="tool-bore_gauge_001"]');
    await delay(1000);
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'p3_03_bore_gauge.png') });

    await page.click('[data-testid="tool-inside_micrometer_001"]');
    await delay(1000);
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'p3_04_inside_micrometer.png') });

    // 4. Test Stylus Surface Roughness Profilometer (Ra/Rz + GB/T 10610 cutoff filter)
    await page.click('[data-testid="workpiece-shaft_28_h9_rough"]');
    await page.click('[data-testid="tool-roughness_profilometer"]');
    await page.click('[data-testid="cutoff-0.25"]');
    await delay(500);

    const wrongCutoffMsg = await page.evaluate(
      () => document.querySelector('[data-testid="roughness-cutoff-feedback"]')?.textContent?.trim() ?? '',
    );
    console.log('Wrong cutoff feedback:', wrongCutoffMsg);
    if (!wrongCutoffMsg.includes('滤波失真')) {
      throw new Error(`Expected cutoff distortion warning, got: ${wrongCutoffMsg}`);
    }

    await page.click('[data-testid="cutoff-2.5"]');
    await delay(900);
    const rightCutoffMsg = await page.evaluate(
      () => document.querySelector('[data-testid="roughness-cutoff-feedback"]')?.textContent?.trim() ?? '',
    );
    console.log('Right cutoff feedback:', rightCutoffMsg);
    if (!rightCutoffMsg.includes('符合 GB/T 10610 规范')) {
      throw new Error(`Expected compliant cutoff confirmation, got: ${rightCutoffMsg}`);
    }
    await page.screenshot({ path: path.join(SCRATCH_DIR, 'p3_05_roughness_profilometer.png') });

    // 5. Test Exam Lock Mode (hides digital spoiler) + Report Export + All 14 Handbook Drawings
    await page.click('[data-testid="btn-exam-mode"]');
    await delay(300);
    const spoilerWhileExam = await page.evaluate(
      () => document.querySelector('[data-testid="live-indicated-mm"]'),
    );
    if (spoilerWhileExam !== null) {
      throw new Error('Exam mode failed to hide digital live-indicated-mm spoiler!');
    }

    await page.click('[data-testid="btn-export-report"]');
    await delay(300);

    await page.click('[data-testid="open-handbook"]');
    await delay(900);
    const handbookImgs = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('[role="dialog"] img'));
      return imgs.map((i) => ({ alt: i.alt, ok: i.complete && i.naturalWidth > 0 }));
    });
    console.log(`Handbook drawings verified: ${handbookImgs.length} images`);
    if (handbookImgs.length !== 14 || handbookImgs.some((x) => !x.ok)) {
      throw new Error(`Handbook images check failed: ${JSON.stringify(handbookImgs)}`);
    }

    if (consoleErrors.length > 0 || pageErrors.length > 0 || failedRequests.length > 0) {
      throw new Error(
        `Runtime errors:\nconsole=${JSON.stringify(consoleErrors)}\npage=${JSON.stringify(pageErrors)}\nreq=${JSON.stringify(failedRequests)}`,
      );
    }

    console.log('✓ ALL PHASE 3 OPTIMIZATION CHECKS PASSED WITH 0 ERRORS');
  } finally {
    if (browser) await browser.close();
    serverProc.kill('SIGTERM');
  }
}

run().catch((err) => {
  console.error('PHASE 3 VERIFICATION FAILED:', err);
  process.exit(1);
});
