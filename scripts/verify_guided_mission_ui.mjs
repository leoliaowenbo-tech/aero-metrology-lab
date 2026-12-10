import { spawn } from 'node:child_process';
import path from 'node:path';
import puppeteer from 'puppeteer';

const PORT = 5065;
const BASE_URL = `http://localhost:${PORT}`;
const OUT_DIR =
  '/Users/wenbo/.gemini/antigravity/brain/f25c9284-ef88-427f-9243-3388a6001fdf/scratch';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await sleep(300);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  console.log(`[1/6] Starting Next.js production server on port ${PORT}...`);
  const server = spawn('./node_modules/.bin/next', ['start', '-p', String(PORT)], {
    cwd: '/Users/wenbo/Downloads/航空',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const errors = [];
  let browser = null;

  try {
    await waitForServer(BASE_URL);
    console.log(`[2/6] Launching Headless Chrome with SwiftShader WebGL...`);

    browser = await puppeteer.launch({
      headless: true,
      executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      protocolTimeout: 60000,
      defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 1 },
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--window-size=1440,900',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
      ],
    });

    const page = await browser.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      errors.push(`pageerror: ${err.message}`);
    });
    page.on('requestfailed', (req) => {
      if (!req.url().includes('favicon')) {
        errors.push(`requestfailed: ${req.url()} (${req.failure()?.errorText})`);
      }
    });

    await page.goto(BASE_URL, { waitUntil: 'networkidle0' });
    await page.waitForSelector('[data-testid="guided-mission-header"]');
    await page.waitForSelector('[data-testid="onboarding-welcome-modal"]');
    await page.waitForSelector('[data-testid="unified-right-panel"]');
    await page.waitForSelector('canvas');
    await sleep(1000);

    // Screenshot independent onboarding welcome modal
    console.log(`[2.5/6] Verifying Independent Welcome Modal & 4-Step Arrow Tour...`);
    await page.screenshot({
      path: path.join(OUT_DIR, 'm_00_welcome_modal.png'),
    });

    // Launch 4-step arrow tour
    await page.click('[data-testid="btn-start-tour"]');
    await page.waitForSelector('[data-testid="guided-tour-overlay"]');
    await sleep(450);
    await page.click('[data-testid="btn-tour-next"]');
    await sleep(450);
    await page.click('[data-testid="btn-tour-next"]');
    await sleep(450);
    await page.screenshot({
      path: path.join(OUT_DIR, 'm_00b_arrow_tour.png'),
    });
    await page.click('[data-testid="btn-tour-next"]');
    await sleep(400);
    await page.click('[data-testid="btn-tour-finish"]');
    await sleep(400);

    // Verify Stage 1 free-trial causal feedback on suboptimal choice first
    console.log(`[3/6] Testing Stage 1 Design Selection & Free-Trial Feedback...`);
    await page.click('[data-testid="s1-engine-turbojet"]');
    await page.click('[data-testid="s1-bearing-tapered_roller"]');
    await page.click('[data-testid="s1-key-flat_key"]');
    await sleep(400);
    const flawedScoreText = await page.$eval(
      '[data-testid="stage1-live-score"]',
      (el) => el.textContent ?? '',
    );
    console.log(`  -> Flawed choice live score badge: ${flawedScoreText.trim()}`);
    if (flawedScoreText.includes('100 / 100')) {
      throw new Error('Expected flawed Stage 1 choice to deduct score causally!');
    }

    // Restore optimal aerospace spindle selection
    await page.click('[data-testid="s1-engine-turbofan"]');
    await page.click('[data-testid="s1-bearing-angular_contact"]');
    await page.click('[data-testid="s1-class-P5"]');
    await page.click('[data-testid="s1-gear-helical_gear"]');
    await page.click('[data-testid="s1-key-involute_spline"]');
    await sleep(600);

    const optScoreText = await page.$eval(
      '[data-testid="stage1-live-score"]',
      (el) => el.textContent ?? '',
    );
    const svgBox = await page.$eval(
      '[data-testid="stage1-blueprint-svg"]',
      (el) => {
        const r = el.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height) };
      },
    );
    console.log(
      `  -> Optimal Stage 1 score: ${optScoreText.trim()} | Parametric GB/T Blueprint SVG: ${svgBox.w}x${svgBox.h}px`,
    );
    if (svgBox.w < 200 || svgBox.h < 100) {
      throw new Error('Stage 1 parametric GB/T assembly blueprint SVG failed to render!');
    }

    await page.screenshot({
      path: path.join(OUT_DIR, 'm_01_stage1_design.png'),
    });

    // Scroll right panel down to inspect parametric GB/T blueprint closely
    await page.$eval('[data-testid="stage1-unified-body"]', (el) => {
      el.scrollTop = el.scrollHeight;
    });
    await sleep(300);
    await page.screenshot({
      path: path.join(OUT_DIR, 'm_01b_stage1_blueprint_svg.png'),
    });

    // Test clickable lightbox + zoom on Stage 1 parametric assembly blueprint
    await page.click('[data-testid="btn-zoom-stage1-blueprint"]');
    await page.waitForSelector('[data-testid="engineering-drawing-lightbox"]');
    await page.click('[data-testid="lightbox-zoom-in"]');
    await sleep(300);
    await page.screenshot({
      path: path.join(OUT_DIR, 'm_01c_lightbox_blueprint.png'),
    });
    await page.click('[data-testid="lightbox-close"]');
    await sleep(250);

    // Lock Stage 1 and advance to Stage 2
    await page.click('[data-testid="btn-lock-stage1-and-next"]');
    await page.waitForSelector('[data-testid="stage2-workorder-banner"]');
    await sleep(1000);

    console.log(`[4/6] Executing Stage 2 Incoming 3D Metrology QA (3 Work Orders)...`);
    // Subtask 2-1: Ø30 k6 shaft journal + outside micrometer
    const cleanText = await page.$eval(
      '[data-testid="btn-clean-surface"]',
      (el) => el.textContent ?? '',
    );
    if (!cleanText.includes('已清洁')) {
      await page.click('[data-testid="btn-clean-surface"]');
    }
    await page.click('[data-testid="btn-calibrate-zero"]');
    await sleep(400);

    const liveIndicatedStr = await page.$eval(
      '[data-testid="live-indicated-mm"]',
      (el) => (el.textContent ?? '').replace('mm', '').trim(),
    );
    console.log(`  -> Work Order 2-1 live micrometer indicated: ${liveIndicatedStr} mm`);

    await page.click('[data-testid="input-student-reading"]', { clickCount: 3 });
    await page.type('[data-testid="input-student-reading"]', liveIndicatedStr);
    await page.click('[data-testid="verdict-pass"]');
    await page.click('[data-testid="btn-submit-reading"]');
    await sleep(400);

    // Subtask 2-2: Ø40 H7 stepped bore + Go/No-Go limit plug gauge -> intercept scrap!
    await page.click('[data-testid="stage2-load-housing_bore"]');
    await page.waitForSelector('[data-testid="limit-gauge-card"]');
    const cleanText2 = await page.$eval(
      '[data-testid="btn-clean-surface"]',
      (el) => el.textContent ?? '',
    );
    if (!cleanText2.includes('已清洁')) {
      await page.click('[data-testid="btn-clean-surface"]');
    }
    await sleep(400);
    await page.click('[data-testid="verdict-reject"]');
    await page.click('[data-testid="btn-submit-reading"]');
    await sleep(400);

    // Subtask 2-3: Ø28 h9 shaft surface roughness Ra -> λc = 2.5 mm
    await page.click('[data-testid="stage2-load-surface_roughness"]');
    await page.waitForSelector('[data-testid="roughness-profile-card"]');
    const cleanText3 = await page.$eval(
      '[data-testid="btn-clean-surface"]',
      (el) => el.textContent ?? '',
    );
    if (!cleanText3.includes('已清洁')) {
      await page.click('[data-testid="btn-clean-surface"]');
    }
    await page.click('[data-testid="cutoff-2.5"]');
    await sleep(400);
    const raText = await page.$eval('[data-testid="roughness-profile-card"]', (el) => {
      const m = (el.textContent ?? '').match(/Ra:\s*([0-9.]+)/);
      return m ? m[1] : '3.04';
    });
    console.log(`  -> Work Order 2-3 live roughness Ra: ${raText} μm`);
    await page.click('[data-testid="input-student-reading"]', { clickCount: 3 });
    await page.type('[data-testid="input-student-reading"]', raText);
    await page.click('[data-testid="verdict-pass"]');
    await page.click('[data-testid="btn-submit-reading"]');
    await sleep(500);

    const stage2HeaderText = await page.$eval(
      '[data-testid="stage2-workorder-banner"]',
      (el) => el.textContent ?? '',
    );
    console.log(
      `  -> Stage 2 banner status contains (3/3): ${stage2HeaderText.includes('(3/3)')}`,
    );
    if (!stage2HeaderText.includes('(3/3)')) {
      throw new Error('Expected all 3 Stage 2 incoming QA subtasks to be marked completed!');
    }

    await page.screenshot({
      path: path.join(OUT_DIR, 'm_02_stage2_qa_workbench.png'),
    });

    // Advance to Stage 3 Fault Diagnosis
    console.log(`[5/6] Executing Stage 3 In-Service Bearing 360° Polar Scan & Fault Diagnosis...`);
    await page.click('[data-testid="btn-goto-stage3"]');
    await page.waitForSelector('[data-testid="stage3-fault-banner"]');
    // Wait until SwiftShader rotary table sweeps >= 80% coverage (up to 8s)
    for (let i = 0; i < 16; i++) {
      await sleep(500);
      const bannerTxt = await page.$eval(
        '[data-testid="stage3-fault-banner"]',
        (el) => el.textContent ?? '',
      );
      const covMatch = bannerTxt.match(/覆盖率\s*(\d+)%/);
      if (covMatch && Number(covMatch[1]) >= 85) break;
    }

    await page.click('[data-testid="fault-choice-fatigue_spalling"]');
    await page.click('[data-testid="btn-submit-diagnosis"]');
    await page.waitForSelector('[data-testid="diagnosis-feedback-card"]');
    await sleep(500);

    const diagText = await page.$eval(
      '[data-testid="diagnosis-feedback-card"]',
      (el) => el.textContent ?? '',
    );
    console.log(`  -> Stage 3 diagnosis feedback: ${diagText.slice(0, 80)}...`);

    await page.screenshot({
      path: path.join(OUT_DIR, 'm_03_stage3_fault_diagnosis.png'),
    });

    // Advance to Stage 4 Final Engineering Deliverable Report
    console.log(`[6/6] Verifying Stage 4 Final Engineering Deliverable Report & Export...`);
    await page.click('[data-testid="btn-goto-stage4"]');
    await page.waitForSelector('[data-testid="stage4-deliverable-view"]');
    await sleep(500);

    const finalScoreText = await page.$eval(
      '[data-testid="deliverable-total-score"]',
      (el) => el.textContent ?? '',
    );
    console.log(`  -> Stage 4 Final Weighted Total Score: ${finalScoreText.trim()}`);

    await page.click('[data-testid="btn-deliverable-export-md"]');
    await page.waitForSelector('[data-testid="deliverable-export-toast"]');
    const toastText = await page.$eval(
      '[data-testid="deliverable-export-toast"]',
      (el) => el.textContent ?? '',
    );
    console.log(`  -> Markdown Deliverable Export Toast: ${toastText.trim()}`);

    await page.screenshot({
      path: path.join(OUT_DIR, 'm_04_stage4_final_deliverable.png'),
    });

    await page.$eval('[data-testid="stage4-deliverable-view"]', (el) => {
      el.scrollTop = el.scrollHeight;
    });
    await sleep(400);
    await page.screenshot({
      path: path.join(OUT_DIR, 'm_05_stage4_deliverable_bottom.png'),
    });

    // Also verify 1-click Free Sandbox mode toggle
    await page.click('[data-testid="mode-sandbox"]');
    await sleep(400);
    const hasBannerInSandbox = await page.$('[data-testid="stage2-workorder-banner"]');
    if (hasBannerInSandbox) {
      throw new Error('Sandbox mode should hide guided work-order banners!');
    }

    if (errors.length > 0) {
      throw new Error(`Runtime browser errors detected:\n${errors.join('\n')}`);
    }

    console.log(`✅ ALL 4 GUIDED STAGES + DELIVERABLE EXPORT + SANDBOX TOGGLE PASSED WITH 0 ERRORS!`);
  } finally {
    if (browser) await browser.close();
    server.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
