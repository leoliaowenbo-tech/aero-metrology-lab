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
    await page.waitForSelector('canvas');
    await sleep(3200);

    const names = [
      't1_0_engine_turbofan.png',
      't1_1_bearing_angular.png',
      't1_2_fit_k6_locknut.png',
      't1_3_spline_16t.png',
      't1_4_helical_gear_mesh.png',
      't1_5_final_assembly.png',
    ];

    for (let i = 0; i < 6; i++) {
      await page.click(`[data-testid="step-pill-${i}"]`);
      await sleep(i === 0 ? 2800 : 1800);
      await page.screenshot({ path: path.join(OUT_DIR, names[i]) });
      console.log(`Captured ${names[i]}`);
    }

    if (errors.length > 0) {
      throw new Error(`Browser errors:\n${errors.join('\n')}`);
    }
    console.log('✅ All 6 Task-1 upgraded CAD 3D scenes captured with 0 errors!');
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
