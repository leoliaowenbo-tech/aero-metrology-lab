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
    await page.click('[data-testid="step-pill-5"]');
    await sleep(2200);
    await page.screenshot({ path: path.join(OUT_DIR, 'hands_on_0_initial.png') });
    console.log('Captured hands_on_0_initial.png');

    // 1. Try cold mount (should be physically blocked!)
    await page.click('[data-testid="btn-mount-bearing"]');
    await sleep(600);

    // 2. Heat induction heater to 110 °C
    await page.evaluate(() => {
      const el = document.querySelector('[data-testid="slider-induction-heater"]');
      const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      nativeSetter.call(el, '110');
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await sleep(400);

    // 3. Mount Bearing -> MB6 -> KM6 -> Tighten KM6 (x2) -> Key -> Gear -> Run 12,000 rpm Test Bench!
    await page.click('[data-testid="btn-mount-bearing"]');
    await sleep(500);
    await page.click('[data-testid="btn-mount-mb6"]');
    await sleep(300);
    await page.click('[data-testid="btn-mount-km6"]');
    await sleep(300);
    await page.click('[data-testid="btn-tighten-km6"]');
    await sleep(250);
    await page.click('[data-testid="btn-tighten-km6"]');
    await sleep(250);
    await page.click('[data-testid="btn-mount-key"]');
    await sleep(250);
    await page.click('[data-testid="btn-mount-gear"]');
    await sleep(600);
    await page.click('[data-testid="btn-run-test-bench"]');
    await sleep(1600);

    const verdictText = await page.$eval('[data-testid="test-bench-result-card"]', (el) => el.textContent);
    if (!verdictText?.includes('试车通过')) {
      throw new Error(`Expected PASS verdict, got: ${verdictText}`);
    }

    await page.screenshot({ path: path.join(OUT_DIR, 'hands_on_1_assembled_running.png') });
    console.log('Captured hands_on_1_assembled_running.png');

    if (errors.length > 0) {
      throw new Error(`Browser errors:\n${errors.join('\n')}`);
    }
    console.log('✅ Stage 1 Hands-On 3D Induction Shrink-Fit & 12,000 rpm Test Bench PASSED with 0 errors!');
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
