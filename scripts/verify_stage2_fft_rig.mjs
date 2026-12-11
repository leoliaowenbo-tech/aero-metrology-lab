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
    await sleep(800);

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const t2 = btns.find((b) => b.textContent?.includes('任务二'));
      if (!t2) throw new Error('Task 2 nav button not found');
      t2.click();
    });
    await sleep(800);

    await page.click('[data-testid="step-pill-4"]');
    await sleep(2200);
    await page.screenshot({ path: path.join(OUT_DIR, 'stage2_0_unmounted.png') });
    console.log('Captured stage2_0_unmounted.png');

    // Mount sensor at pedestal_top, connect BNC CH1, set cursor to 54 Hz, submit outer BPFO
    await page.click('[data-testid="btn-sensor-pedestal_top"]');
    await sleep(400);
    await page.click('[data-testid="btn-toggle-bnc"]');
    await sleep(400);
    await page.evaluate(() => {
      const el = document.querySelector('[data-testid="slider-fft-cursor"]');
      const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      nativeSetter.call(el, '54');
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await sleep(300);
    await page.click('[data-testid="btn-site-outer"]');
    await sleep(200);
    await page.click('[data-testid="btn-submit-fft-diagnosis"]');
    await sleep(1400);

    const text = await page.$eval('[data-testid="fft-diagnosis-result"]', (el) => el.textContent);
    if (!text?.includes('频谱抓峰诊断通过')) {
      throw new Error(`Expected PASS FFT diagnosis, got: ${text}`);
    }

    await page.screenshot({ path: path.join(OUT_DIR, 'stage2_1_diagnosed.png') });
    console.log('Captured stage2_1_diagnosed.png');

    if (errors.length > 0) {
      throw new Error(`Browser errors:\n${errors.join('\n')}`);
    }
    console.log('✅ Stage 2 Hands-On IEPE Sensor + BNC + FFT Cursor Diagnosis PASSED with 0 errors!');
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
