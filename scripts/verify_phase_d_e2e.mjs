import path from 'node:path';
import puppeteer from 'puppeteer';

const BASE_URL = 'http://localhost:3000/?notour=1';
const OUT_DIR =
  '/Users/wenbo/.gemini/antigravity/brain/f25c9284-ef88-427f-9243-3388a6001fdf/scratch';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const browser = await puppeteer.launch({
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

  const errors = [];
  try {
    const page = await browser.newPage();
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto(BASE_URL, { waitUntil: 'networkidle0' });
    await sleep(1000);

    // 1. Switch to Task 2
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const t2 = btns.find((b) => b.textContent?.includes('任务二'));
      if (!t2) throw new Error('Task 2 nav button not found');
      t2.click();
    });
    await sleep(1200);

    // 2. Capture Task 2 Parametric Blueprints for Steps 0, 1, 2, 4
    const stepFiles = [
      [0, 't2_bp_0_fault.png'],
      [1, 't2_bp_1_metric.png'],
      [2, 't2_bp_2_tool.png'],
      [4, 't2_bp_4_rig.png'],
    ];

    for (const [idx, fname] of stepFiles) {
      await page.click(`[data-testid="step-pill-${idx}"]`);
      await sleep(500);
      await page.click('[data-testid="btn-open-task2-drawing"]');
      await sleep(450);
      await page.screenshot({ path: path.join(OUT_DIR, fname) });
      console.log(`Captured ${fname}`);
      await page.keyboard.press('Escape');
      await sleep(300);
    }

    // 3. Switch to Final Deliverable Report
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const rep = btns.find((b) => b.textContent?.includes('成果报告'));
      if (!rep) throw new Error('Report nav button not found');
      rep.click();
    });
    await sleep(1000);
    await page.screenshot({ path: path.join(OUT_DIR, 'phase_d_final_report.png') });
    console.log('Captured phase_d_final_report.png');

    if (errors.length > 0) {
      throw new Error(`Browser errors:\n${errors.join('\n')}`);
    }
    console.log('✅ Phase D End-to-End Verification PASSED with 0 browser errors!');
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
