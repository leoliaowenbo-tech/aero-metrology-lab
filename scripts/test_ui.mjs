
import puppeteer from 'puppeteer';
import path from 'path';

const ARTIFACT_DIR = '/Users/wenbo/.gemini/antigravity/brain/6c3f895f-840b-4a6e-b310-f47f68e4adf1';
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const delay = (ms) => new Promise(r => setTimeout(r, ms));

async function clickByText(page, text) {
  return await page.evaluate((t) => {
    const btns = Array.from(document.querySelectorAll('button, a'));
    const b = btns.find(x => x.textContent.includes(t));
    if (b) {
      b.scrollIntoView();
      b.click();
      return true;
    }
    return false;
  }, text);
}

async function selectFirstReason(page) {
  await page.evaluate(() => {
    const reasonBtns = Array.from(document.querySelectorAll('div.space-y-2 button'));
    if (reasonBtns.length > 0) {
      reasonBtns[0].click();
    }
  });
  await delay(400);
}

async function clickConfirm(page) {
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const b = btns.find(x => x.textContent.includes('确认选择') || x.textContent.includes('下一步'));
    if (b) b.click();
  });
  await delay(800);
}

async function scrollTop(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await delay(300);
}

async function run() {
  console.log('Launching Chrome...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  console.log('Navigating to http://localhost:3000...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '01_home_screen.png') });

  // 1. Enter Bearing module
  await clickByText(page, '轴承选型设计');
  await delay(800);
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '02_bearing_task_intro.png') });

  // Click start bearing task
  await clickByText(page, '开始设计');
  await delay(800);
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '03_bearing_step0_default.png') });

  // Click turbofan
  await clickByText(page, '涡扇发动机主轴');
  await delay(600);
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '04_bearing_step0_turbofan.png') });

  // Go back to home
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle0' });
  await delay(600);

  // 2. Enter Fault module
  await clickByText(page, '轴承故障诊断');
  await delay(800);
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '05_fault_task_intro.png') });

  // Click start fault task
  await clickByText(page, '开始诊断');
  await delay(800);
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '06_fault_step0_default.png') });

  // Step 0: Click composite fault
  await clickByText(page, '疲劳剥落+磨损');
  await delay(500);
  await selectFirstReason(page);
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '07_fault_step0_selected.png') });

  // Click confirm next to Step 1
  await clickConfirm(page);

  // --- FAULT STEP 1: MEASUREMENT INDICATORS (FORMERLY MISSING IMAGES) ---
  console.log('Capturing Fault Step 1 indicators...');
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '08_fault_step1_overview.png') });

  // 1) 尺寸精度测量
  await clickByText(page, '尺寸精度测量');
  await delay(600);
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '09_fault_step1_size.png') });

  // 2) 几何公差测量
  await clickByText(page, '几何公差测量');
  await delay(600);
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '10_fault_step1_geometry.png') });

  // 3) 表面质量测量
  await clickByText(page, '表面质量测量');
  await delay(600);
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '11_fault_step1_roughness.png') });

  // 4) 失效形貌测量
  await clickByText(page, '失效形貌测量');
  await delay(600);
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '12_fault_step1_morphology.png') });

  // Select reason and advance to Step 2
  await selectFirstReason(page);
  await clickConfirm(page);

  // --- FAULT STEP 2: TOOLS ---
  console.log('Capturing Fault Step 2 tools...');
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '13_fault_step2_tools_overview.png') });

  // Click 粗糙度仪
  await clickByText(page, '粗糙度仪');
  await delay(600);
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '14_fault_step2_roughness_meter.png') });

  // Click 内径千分尺
  await clickByText(page, '内径千分尺');
  await delay(600);
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '15_fault_step2_micrometer.png') });

  // Click 百分表
  await clickByText(page, '百分表');
  await delay(600);
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '16_fault_step2_dial.png') });

  // Click 圆度仪
  await clickByText(page, '圆度仪');
  await delay(600);
  await scrollTop(page);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '17_fault_step2_roundness.png') });

  await browser.close();
  console.log('COMPLETE ALL 17 AUTOMATION SCREENSHOTS!');
}

run().catch(console.error);
