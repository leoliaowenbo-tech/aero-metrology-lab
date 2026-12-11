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

    // Click Task 2 button in top nav
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const t2 = btns.find((b) => b.textContent?.includes('任务二'));
      if (!t2) throw new Error('Task 2 nav button not found');
      t2.click();
    });
    await sleep(1400);

    const names = [
      't2_0_fault_spalling.png',
      't2_1_metric_roundness.png',
      't2_2_tool_dial_chuck.png',
      't2_3_metrology_workbench.png',
      't2_4_bearing_test_rig.png',
    ];

    for (let i = 0; i < 5; i++) {
      await page.click(`[data-testid="step-pill-${i}"]`);
      await sleep(i === 3 || i === 4 ? 2400 : 1800);
      await page.screenshot({ path: path.join(OUT_DIR, names[i]) });
      console.log(`Captured ${names[i]}`);
    }

    if (errors.length > 0) {
      throw new Error(`Browser errors:\n${errors.join('\n')}`);
    }
    console.log('✅ All 5 Task-2 diagnosis & test-rig 3D scenes captured with 0 errors!');
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
