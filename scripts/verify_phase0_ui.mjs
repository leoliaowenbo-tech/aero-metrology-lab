/**
 * Headless Chrome + Puppeteer Phase 0 Verification Script.
 *
 * Launches Next.js production server (`next start -p 5055`), verifies zero console
 * or runtime errors, drives all Phase 0 3D modes, captures screenshots into the
 * conversation scratch directory, and asserts causal physics/diagnostics outputs.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer';

const PORT = 5055;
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
    await delay(300);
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
    console.log('✓ Next.js server listening on', BASE_URL);

    console.log('Launching headless Chrome...');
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
      timeout: 25000,
    });
    console.log('✓ Chrome launched');

    const page = await browser.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(String(err));
    });
    page.on('requestfailed', (req) => {
      failedRequests.push(`${req.url()} (${req.failure()?.errorText ?? 'failed'})`);
    });

    console.log('Navigating to', BASE_URL);
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForSelector('canvas', { timeout: 20000 });
    console.log('✓ Canvas mounted');
    await delay(2500);

    // Pause spinning for crisp screenshots
    await page.click('[data-testid="toggle-spin"]');
    await delay(500);

    // Check canvas dimensions & live physics reading
    const initialMetrics = await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      const rect = canvas?.getBoundingClientRect();
      const indicatedEl = document.querySelector('[data-testid="live-indicated-mm"]');
      return {
        canvasWidth: rect?.width ?? 0,
        canvasHeight: rect?.height ?? 0,
        liveIndicatedText: indicatedEl?.textContent?.trim() ?? null,
      };
    });
    console.log('Initial UI metrics:', initialMetrics);
    if (initialMetrics.canvasWidth < 400 || initialMetrics.canvasHeight < 400) {
      throw new Error(`Canvas too small: ${JSON.stringify(initialMetrics)}`);
    }

    await page.screenshot({
      path: path.join(SCRATCH_DIR, '01_micrometer_bench.png'),
    });

    // Inject axial tilt = 6.0 deg (keep uncalibrated!), zoom to scale_closeup, submit reading
    await page.evaluate(() => {
      const slider = document.querySelector('[data-testid="slider-axial-tilt"]');
      if (slider) {
        const setter = Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          'value',
        )?.set;
        setter?.call(slider, '6');
        slider.dispatchEvent(new Event('input', { bubbles: true }));
        slider.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await page.click('[data-testid="cam-scale_closeup"]');
    await delay(1400);

    // Read indicated value and submit slightly sloppy reading to test causal diagnostic card
    await page.type('[data-testid="input-student-reading"]', '30.150');
    await page.click('[data-testid="btn-submit-reading"]');
    await delay(500);

    const feedbackText = await page.evaluate(() => {
      return document.querySelector('[data-testid="attempt-feedback-card"]')?.textContent?.trim() ?? '';
    });
    console.log('Diagnostic card:', feedbackText);
    if (!feedbackText.includes('未进行零位校准') || !feedbackText.includes('余弦倾斜误差')) {
      throw new Error(`Expected causal diagnostics for zero+tilt errors, got: ${feedbackText}`);
    }

    await page.screenshot({
      path: path.join(SCRATCH_DIR, '02_micrometer_scale_closeup.png'),
    });

    // Reset tilt & test bearing inner ring + dial indicator
    await page.click('[data-testid="btn-calibrate-zero"]');
    await page.click('[data-testid="workpiece-bearing_50_faulty_inner"]');
    await page.click('[data-testid="tool-dial_indicator_001"]');
    await page.click('[data-testid="cam-workpiece"]');
    await page.click('[data-testid="toggle-spin"]');
    await delay(1500);
    await page.click('[data-testid="toggle-spin"]');
    await delay(400);

    await page.screenshot({
      path: path.join(SCRATCH_DIR, '03_bearing_dial_bore.png'),
    });

    // Switch to CAD BVH mode & load spur gear + pick two points on canvas
    await page.click('[data-testid="mode-cad-bvh"]');
    await page.click('[data-testid="part-spur_gear_m2_0_24t_bore10"]');
    await page.click('[data-testid="cam-workpiece"]');
    await delay(1800);

    // Click two locations near canvas center to test MeshBVH 3D span probing
    const canvasBox = await page.evaluate(() => {
      const c = document.querySelector('canvas');
      const r = c.getBoundingClientRect();
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    });
    await page.mouse.move(canvasBox.left + canvasBox.width * 0.5, canvasBox.top + canvasBox.height * 0.52);
    await delay(150);
    await page.mouse.click(canvasBox.left + canvasBox.width * 0.48, canvasBox.top + canvasBox.height * 0.52);
    await delay(200);
    await page.mouse.click(canvasBox.left + canvasBox.width * 0.55, canvasBox.top + canvasBox.height * 0.49);
    await delay(400);

    const bvhSpan = await page.evaluate(
      () => document.querySelector('[data-testid="bvh-measured-span"]')?.textContent?.trim() ?? '',
    );
    console.log('CAD BVH measured span:', bvhSpan);

    await page.screenshot({
      path: path.join(SCRATCH_DIR, '04_cad_bvh_gear.png'),
    });

    // Also test MVRP stepped shaft & bench_3jaw_chuck briefly to verify GLB load without errors
    await page.click('[data-testid="part-mvrp_stepped_shaft"]');
    await delay(1000);
    await page.click('[data-testid="part-bench_3jaw_chuck"]');
    await delay(1000);

    // Test GB/T tab + Reference Handbook modal images
    await page.click('[data-testid="tab-gbt"]');
    await delay(300);
    await page.click('[data-testid="open-handbook"]');
    await delay(900);

    const handbookImgsOk = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('[role="dialog"] img'));
      return imgs.map((img) => ({
        alt: img.alt,
        complete: img.complete,
        naturalWidth: img.naturalWidth,
      }));
    });
    console.log('Handbook drawings loaded:', handbookImgsOk);
    if (handbookImgsOk.length < 4 || handbookImgsOk.some((i) => !i.complete || i.naturalWidth === 0)) {
      throw new Error(`Some handbook images failed to load: ${JSON.stringify(handbookImgsOk)}`);
    }

    await page.screenshot({
      path: path.join(SCRATCH_DIR, '05_handbook_and_gbt.png'),
    });

    if (consoleErrors.length > 0 || pageErrors.length > 0 || failedRequests.length > 0) {
      throw new Error(
        `Runtime errors detected:\nconsoleErrors=${JSON.stringify(consoleErrors)}\npageErrors=${JSON.stringify(pageErrors)}\nfailedRequests=${JSON.stringify(failedRequests)}`,
      );
    }

    console.log('✓ ALL PHASE 0 HEADLESS CHROME VERIFICATION CHECKS PASSED WITH 0 ERRORS');
  } finally {
    if (browser) await browser.close();
    serverProc.kill('SIGTERM');
  }
}

run().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
