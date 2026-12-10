/**
 * Phase 2 Headless Chrome Interactive Verification Script:
 * - 360-degree live rotary scan on CFM56 faulty inner ring -> Polar RONt/TIR trace + Spall detection
 * - Rotating inner-ring fit pairing consequences (g6 loose creep vs k6+P5 optimal 100/100)
 * - Healthy Ø50 P5 bearing + 3-jaw overtightening clamping deformation -> 3-lobe C3 trilobe polar waveform
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer';

const PORT = 5059;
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
    await delay(1500);

    // 1. Select CFM56 Faulty Inner Ring + Dial Indicator + Fault Diagnosis tab
    await page.click('[data-testid="workpiece-bearing_50_faulty_inner"]');
    await page.click('[data-testid="tool-dial_indicator_001"]');
    await page.click('[data-testid="cam-workpiece"]');
    await page.click('[data-testid="tab-diagnosis"]');
    await page.click('[data-testid="btn-rescan-polar"]');

    // Wait dynamically until full 360° encoder sweep captures >= 95% coverage
    await page.waitForFunction(
      () => {
        const txt = document.body.innerText;
        const m = txt.match(/覆盖率\s*(\d+)%/);
        return m && Number(m[1]) >= 95;
      },
      { timeout: 15000 },
    );

    const spallSummary = await page.evaluate(
      () => document.querySelector('[data-testid="polar-signature-summary"]')?.textContent?.trim() ?? '',
    );
    console.log('Polar spall signature:', spallSummary);
    if (!spallSummary.includes('疲劳剥落坑')) {
      throw new Error(`Expected spall_pit detection in polar summary, got: ${spallSummary}`);
    }

    // Submit loose shaft pairing (g6 + P0) -> should detect creep/fretting consequence
    await page.click('[data-testid="fault-choice-fatigue_spalling"]');
    await page.select('[data-testid="select-rec-shaft"]', 'g6');
    await page.select('[data-testid="select-rec-bearing"]', 'P0');
    await page.click('[data-testid="btn-submit-diagnosis"]');
    await delay(300);

    const badFitFeedback = await page.evaluate(
      () => document.querySelector('[data-testid="diagnosis-feedback-card"]')?.textContent?.trim() ?? '',
    );
    console.log('Loose g6 fit feedback:', badFitFeedback);
    if (!badFitFeedback.includes('蠕动打滑')) {
      throw new Error(`Expected creep warning for g6 fit, got: ${badFitFeedback}`);
    }

    // Now submit optimal k6 + P5 pairing -> should achieve high/full score
    await page.select('[data-testid="select-rec-shaft"]', 'k6');
    await page.select('[data-testid="select-rec-bearing"]', 'P5');
    await page.click('[data-testid="btn-submit-diagnosis"]');
    await delay(300);

    const goodFitFeedback = await page.evaluate(
      () => document.querySelector('[data-testid="diagnosis-feedback-card"]')?.textContent?.trim() ?? '',
    );
    console.log('Optimal k6+P5 feedback:', goodFitFeedback);
    if (!goodFitFeedback.includes('得分 100 / 100')) {
      throw new Error(`Expected 100/100 optimal score, got: ${goodFitFeedback}`);
    }

    await page.screenshot({
      path: path.join(SCRATCH_DIR, 'p2_01_spall_polar_diagnosis.png'),
    });

    // 2. Switch to Healthy Ø50 P5 bearing & inject 14 μm 3-jaw chuck over-tightening distortion
    await page.click('[data-testid="workpiece-bearing_50_healthy_inner"]');
    await page.evaluate(() => {
      const slider = document.querySelector('[data-testid="slider-threejaw-overclamp"]');
      if (slider) {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
        setter?.call(slider, '14');
        slider.dispatchEvent(new Event('input', { bubbles: true }));
        slider.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await page.click('[data-testid="btn-rescan-polar"]');
    await page.waitForFunction(
      () => {
        const txt = document.body.innerText;
        const m = txt.match(/覆盖率\s*(\d+)%/);
        return m && Number(m[1]) >= 95;
      },
      { timeout: 15000 },
    );

    const trilobeSummary = await page.evaluate(
      () => document.querySelector('[data-testid="polar-signature-summary"]')?.textContent?.trim() ?? '',
    );
    console.log('3-Jaw Trilobe signature:', trilobeSummary);
    if (!trilobeSummary.includes('3 阶棱圆')) {
      throw new Error(`Expected C3 trilobe distortion summary, got: ${trilobeSummary}`);
    }

    await page.screenshot({
      path: path.join(SCRATCH_DIR, 'p2_02_chuck_trilobe_distortion.png'),
    });

    if (consoleErrors.length > 0 || pageErrors.length > 0 || failedRequests.length > 0) {
      throw new Error(
        `Runtime errors:\nconsole=${JSON.stringify(consoleErrors)}\npage=${JSON.stringify(pageErrors)}\nreq=${JSON.stringify(failedRequests)}`,
      );
    }

    console.log('✓ ALL PHASE 2 HEADLESS CHROME CHECKS PASSED WITH 0 ERRORS');
  } finally {
    if (browser) await browser.close();
    serverProc.kill('SIGTERM');
  }
}

run().catch((err) => {
  console.error('PHASE 2 VERIFICATION FAILED:', err);
  process.exit(1);
});
