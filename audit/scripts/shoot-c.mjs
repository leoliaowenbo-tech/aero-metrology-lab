/**
 * Audit C screenshot harness (read-only; does not touch src/).
 * Usage: node audit/scripts/shoot-c.mjs
 * Outputs PNGs to audit/shots/ and a JSON report to audit/shots/metrics.json
 */
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'http://127.0.0.1:4321';
const OUT = path.resolve('audit/shots');
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  headless: true,
  protocolTimeout: 240000,
  args: [
    '--no-sandbox',
    '--enable-unsafe-swiftshader',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--ignore-gpu-blocklist',
    '--font-render-hinting=none',
  ],
});

const metrics = {};

async function newPage({ width, height, dpr = 1, mobile = false }) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile });
  const consoleMsgs = [];
  page.on('console', (m) => {
    const t = m.type();
    if (t === 'error' || t === 'warning') consoleMsgs.push(`[${t}] ${m.text().slice(0, 300)}`);
  });
  page.on('pageerror', (e) => consoleMsgs.push(`[pageerror] ${String(e).slice(0, 300)}`));
  page._consoleMsgs = consoleMsgs;
  return page;
}

async function shot(page, name, opts = {}) {
  const file = path.join(OUT, `${name}.png`);
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await page.screenshot({ path: file, captureBeyondViewport: false, ...opts });
      console.log('shot ok', name);
      return file;
    } catch (e) {
      console.log('shot retry', name, String(e).slice(0, 120));
      await sleep(2500);
    }
  }
  return null;
}

async function webglInfo(page) {
  return page.evaluate(() => {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) return { ok: false };
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        ok: true,
        version: gl.getParameter(gl.VERSION),
        renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      };
    } catch (e) {
      return { ok: false, err: String(e) };
    }
  });
}

/** Count interactive elements + information blocks on the first screen */
async function countControls(page) {
  return page.evaluate(() => {
    const q = (sel) => Array.from(document.querySelectorAll(sel));
    const visible = (el) => {
      const r = el.getBoundingClientRect();
      const st = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none' &&
        r.bottom > 0 && r.top < window.innerHeight;
    };
    const interactives = q('button, a[href], input, select, textarea, [role="button"], [role="tab"], [role="switch"], [role="slider"], [role="checkbox"], [role="radio"], [tabindex]:not([tabindex="-1"])').filter(visible);
    const canvases = q('canvas').filter(visible);
    const texts = q('h1,h2,h3,h4,p,span,li,label,td,th,div').filter((el) => {
      if (!visible(el)) return false;
      if (el.children.length) return false; // leaf text only
      return (el.textContent || '').trim().length > 0;
    });
    const controlsOut = interactives.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        tag: el.tagName.toLowerCase(),
        testid: el.getAttribute('data-testid') || '',
        text: (el.textContent || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '').trim().slice(0, 40),
        w: Math.round(r.width),
        h: Math.round(r.height),
        ariaLabel: el.getAttribute('aria-label'),
        title: el.getAttribute('title'),
      };
    });
    const smallTargets = controlsOut.filter((c) => c.w < 24 || c.h < 24);
    const tinyFonts = q('*').filter((el) => {
      if (!visible(el) || el.children.length) return false;
      const txt = (el.textContent || '').trim();
      if (!txt) return false;
      return parseFloat(getComputedStyle(el).fontSize) < 12;
    }).length;
    return {
      viewport: { w: window.innerWidth, h: window.innerHeight },
      docScroll: { w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight },
      interactiveCount: interactives.length,
      leafTextBlocks: texts.length,
      canvasCount: canvases.length,
      controls: controlsOut,
      smallTargets: smallTargets.length,
      smallTargetSample: smallTargets.slice(0, 12),
      tinyFontLeaves: tinyFonts,
      horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
}

/** DOM a11y probes */
async function a11yProbe(page) {
  return page.evaluate(() => {
    const q = (s) => Array.from(document.querySelectorAll(s));
    const iconOnlyButtons = q('button').filter((b) => {
      const t = (b.textContent || '').trim();
      const hasSvg = !!b.querySelector('svg,img');
      return hasSvg && t.length === 0;
    }).map((b) => ({
      testid: b.getAttribute('data-testid'),
      ariaLabel: b.getAttribute('aria-label'),
      title: b.getAttribute('title'),
    }));
    const canvases = q('canvas').map((c) => ({
      ariaLabel: c.getAttribute('aria-label'),
      role: c.getAttribute('role'),
      tabindex: c.getAttribute('tabindex'),
      fallbackText: (c.textContent || '').trim().slice(0, 60),
    }));
    const imgs = q('img').map((i) => ({ alt: i.getAttribute('alt'), src: i.getAttribute('src') }));
    const dialogs = q('[role="dialog"]').map((d) => ({
      labelledby: d.getAttribute('aria-labelledby'),
      describedby: d.getAttribute('aria-describedby'),
      heading: (d.querySelector('h1,h2,h3,[id]')?.textContent || '').trim().slice(0, 60),
    }));
    const inputsNoLabel = q('input,select,textarea').filter((el) => {
      if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return false;
      if (el.closest('label')) return false;
      return !(el.id && document.querySelector(`label[for="${el.id}"]`));
    }).map((el) => ({ tag: el.tagName.toLowerCase(), type: el.type, testid: el.getAttribute('data-testid') }));
    const tabs = q('[role="tab"]').map((t) => ({
      text: (t.textContent || '').trim(),
      selected: t.getAttribute('aria-selected'),
    }));
    // focus outline check on a sample of buttons
    const body = document.body;
    return {
      iconOnlyButtons,
      canvases,
      imgs,
      dialogs,
      inputsNoLabel,
      tabs,
      hasReducedMotionCSS: Array.from(document.styleSheets).some((ss) => {
        try { return Array.from(ss.cssRules).some((r) => String(r.cssText).includes('prefers-reduced-motion')); } catch { return false; }
      }),
      darkModeClass: document.documentElement.classList.contains('dark'),
      htmlLang: document.documentElement.lang,
      bodyFont: getComputedStyle(document.body).fontFamily,
      bodyFontSize: getComputedStyle(document.body).fontSize,
    };
  });
}

async function contrastProbe(page) {
  return page.evaluate(() => {
    function parse(c) {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const p = m[1].split(',').map((x) => parseFloat(x));
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    }
    function lum({ r, g, b }) {
      const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    }
    function bgOf(el) {
      let n = el;
      while (n && n !== document.documentElement) {
        const c = parse(getComputedStyle(n).backgroundColor);
        if (c && c.a > 0.05) return c;
        n = n.parentElement;
      }
      return { r: 255, g: 255, b: 255, a: 1 };
    }
    const leaves = Array.from(document.querySelectorAll('body *')).filter((el) => {
      if (el.children.length) return false;
      const t = (el.textContent || '').trim();
      if (!t) return false;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || r.top > innerHeight || r.bottom < 0) return false;
      return true;
    });
    const results = [];
    for (const el of leaves) {
      const st = getComputedStyle(el);
      const fg = parse(st.color);
      if (!fg) continue;
      const bg = bgOf(el);
      const L1 = lum(fg), L2 = lum(bg);
      const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      const size = parseFloat(st.fontSize);
      const weight = parseInt(st.fontWeight) || 400;
      const large = size >= 24 || (size >= 18.66 && weight >= 700);
      const need = large ? 3 : 4.5;
      results.push({
        text: el.textContent.trim().slice(0, 40),
        size: Math.round(size * 10) / 10,
        weight,
        ratio: Math.round(ratio * 100) / 100,
        need,
        pass: ratio >= need - 0.01,
        cls: (el.className || '').toString().slice(0, 70),
      });
    }
    const fails = results.filter((r) => !r.pass);
    return {
      total: results.length,
      fails: fails.slice(0, 40),
      failCount: fails.length,
    };
  });
}

async function focusProbe(page, testidList) {
  const out = [];
  for (const tid of testidList) {
    const r = await page.evaluate((id) => {
      const el = document.querySelector(`[data-testid="${id}"]`);
      if (!el) return { id, found: false };
      el.focus();
      const st = getComputedStyle(el);
      return {
        id,
        found: true,
        outlineWidth: st.outlineWidth,
        outlineStyle: st.outlineStyle,
        outlineColor: st.outlineColor,
        boxShadow: st.boxShadow,
        isActive: document.activeElement === el,
      };
    }, tid);
    out.push(r);
  }
  return out;
}

// ---------- 1. Landing / first screen (guided, welcome modal open) ----------
{
  const page = await newPage({ width: 1280, height: 800 });
  await page.goto(BASE + '/', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(4000);
  metrics.webgl_1280 = await webglInfo(page);
  await shot(page, '01-1280-welcome');
  metrics.welcome = await a11yProbe(page);
  metrics.console_1280 = page._consoleMsgs.slice(0, 40);
  await page.close();
}

// ---------- 2. 1280x800 sandbox=1&notour=1 main workbench ----------
{
  const page = await newPage({ width: 1280, height: 800 });
  await page.goto(BASE + '/?sandbox=1&notour=1', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(6000);
  await shot(page, '02-1280-main-measure');
  metrics.main1280 = await countControls(page);
  metrics.main1280_a11y = await a11yProbe(page);
  metrics.contrast1280 = await contrastProbe(page);
  metrics.focus1280 = await focusProbe(page, ['tab-measure', 'btn-exam-mode', 'btn-export-report', 'nav-stage1_design']);

  // tabs
  for (const [tid, name] of [['tab-diagnosis', '03-1280-tab-diagnosis'], ['tab-gbt', '04-1280-tab-gbt'], ['tab-telemetry', '05-1280-tab-telemetry']]) {
    const el = await page.$(`[data-testid="${tid}"]`);
    if (el) { await el.click(); await sleep(1800); await shot(page, name); }
  }
  // back to measure, open handbook dialog
  await (await page.$('[data-testid="tab-measure"]'))?.click();
  await sleep(600);
  await (await page.$('[data-testid="open-handbook"]'))?.click();
  await sleep(2500);
  await shot(page, '06-1280-handbook-dialog');
  metrics.handbookA11y = await a11yProbe(page);
  const dialogMetrics = await page.evaluate(() => {
    const d = document.querySelector('[role="dialog"]');
    if (!d) return null;
    const imgs = Array.from(d.querySelectorAll('img')).map((i) => ({
      src: i.getAttribute('src'), w: i.naturalWidth, h: i.naturalHeight, alt: i.getAttribute('alt'),
      rendered: { w: Math.round(i.getBoundingClientRect().width), h: Math.round(i.getBoundingClientRect().height) },
    }));
    const cards = Array.from(d.querySelectorAll('.h-44')).map((c) => ({
      w: Math.round(c.getBoundingClientRect().width),
      overflow: c.scrollWidth > c.clientWidth,
    }));
    return {
      scrollH: d.scrollHeight, clientH: d.clientHeight, imgs,
      labelledby: d.getAttribute('aria-labelledby'), describedby: d.getAttribute('aria-describedby'),
      cards: cards.slice(0, 6),
    };
  });
  metrics.handbookDialog = dialogMetrics;

  // big SVG viewport check for legibility: measure a handbook thumbnail's effective scale
  await page.keyboard.press('Escape');
  await sleep(600);
  metrics.console_sandbox = page._consoleMsgs.slice(0, 60);
  await page.close();
}

// ---------- 3. 1920x1080 ----------
{
  const page = await newPage({ width: 1920, height: 1080 });
  await page.goto(BASE + '/?sandbox=1&notour=1', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(6000);
  await shot(page, '07-1920-main');
  metrics.main1920 = await countControls(page);
  await shot(page, '08-1920-scale-closeup');
  // switch camera preset 刻度微距
  await (await page.$('[data-testid="cam-scale_closeup"]'))?.click();
  await sleep(2500);
  await shot(page, '09-1920-cam-scale-closeup');
  await (await page.$('[data-testid="cam-bench"]'))?.click();
  await sleep(2500);
  // stage 1 guided (remove sandbox)
  await page.goto(BASE + '/?notour=1', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(6000);
  await shot(page, '10-1920-stage1-design');
  metrics.stage1 = await countControls(page);
  await page.close();
}

// ---------- 4. 1366x768 classroom projector ----------
{
  const page = await newPage({ width: 1366, height: 768 });
  await page.goto(BASE + '/?notour=1', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(6000);
  await shot(page, '11-1366-stage1');
  await page.close();
}

// ---------- 5. 1024x768 iPad ----------
{
  const page = await newPage({ width: 1024, height: 768 });
  await page.goto(BASE + '/?notour=1', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(6000);
  await shot(page, '12-1024-stage1-ipad');
  metrics.main1024 = await countControls(page);
  await page.close();
}

// ---------- 6. 390x844 phone ----------
{
  const page = await newPage({ width: 390, height: 844, mobile: true, dpr: 2 });
  await page.goto(BASE + '/?sandbox=1&notour=1', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(6000);
  await shot(page, '13-390-phone-main');
  metrics.main390 = await countControls(page);
  await page.goto(BASE + '/?notour=1', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(6000);
  await shot(page, '14-390-phone-stage1');
  metrics.main390_stage1 = await countControls(page);
  await page.close();
}

// ---------- 7. prefers-reduced-motion probe ----------
{
  const page = await newPage({ width: 1280, height: 800 });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(BASE + '/?sandbox=1&notour=1', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(5000);
  await shot(page, '15-1280-reduced-motion');
  metrics.reducedMotion = await page.evaluate(() => {
    const anims = document.getAnimations ? document.getAnimations().length : -1;
    return { runningAnimations: anims, matchReduce: matchMedia('(prefers-reduced-motion: reduce)').matches };
  });
  await page.close();
}

// ---------- 8. WebGL disabled fallback probe ----------
{
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  await page.setRequestInterception(true);
  // nothing blocked; instead remove WebGL by overriding getContext in an evaluateOnNewDocument
  await page.evaluateOnNewDocument(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      if (String(type).includes('webgl')) return null;
      return orig.call(this, type, ...rest);
    };
  });
  await page.goto(BASE + '/?sandbox=1&notour=1', { waitUntil: 'networkidle2', timeout: 60000 });
  await sleep(5000);
  await shot(page, '16-1280-no-webgl-fallback');
  metrics.noWebglText = await page.evaluate(() => {
    const main = document.querySelector('[data-testid="workbench-3d-viewport"]');
    return { text: (main?.textContent || '').trim().slice(0, 400), hasErrorBoundaryText: /error|错误|不支持|失败/i.test(document.body.innerText.slice(0, 4000)) };
  });
  await page.close();
}

fs.writeFileSync(path.join(OUT, 'metrics.json'), JSON.stringify(metrics, null, 2), 'utf8');
await browser.close();
console.log('done ->', OUT);
