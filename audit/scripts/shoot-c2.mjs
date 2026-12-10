/** Audit C metrics harness v3 — focused, fast, robust. Outputs audit/shots/metrics.json */
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'http://127.0.0.1:4321';
const OUT = path.resolve('audit/shots');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const M = {};

const browser = await puppeteer.launch({
  headless: true,
  protocolTimeout: 120000,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'],
});

async function open(url, w, h, { mobile = false, dpr = 1 } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile });
  const msgs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) msgs.push(`[${m.type()}] ${m.text().slice(0, 240)}`); });
  page.on('pageerror', (e) => msgs.push(`[pageerror] ${String(e).slice(0, 240)}`));
  page._msgs = msgs;
  await page.goto(BASE + url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await sleep(7000);
  return page;
}
async function shot(page, name) {
  const f = path.join(OUT, `${name}.png`);
  try { await page.screenshot({ path: f, captureBeyondViewport: false }); console.log('shot', name); } catch (e) { console.log('SHOT FAIL', name, String(e).slice(0, 100)); }
}

const countFn = () => {
  const q = (s) => Array.from(document.querySelectorAll(s));
  const vis = (el) => { const r = el.getBoundingClientRect(); const st = getComputedStyle(el); return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const interactives = q('button,a[href],input,select,textarea,[role="button"],[role="tab"],[role="switch"],[role="slider"],[tabindex]:not([tabindex="-1"])').filter(vis);
  const out = interactives.map((el) => { const r = el.getBoundingClientRect(); return { tag: el.tagName.toLowerCase(), testid: el.getAttribute('data-testid') || '', text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; });
  const ctx = document.createElement('canvas'); const gl = ctx.getContext('webgl2') || ctx.getContext('webgl');
  const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
  return {
    viewport: [innerWidth, innerHeight],
    docScroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
    interactiveCount: interactives.length,
    canvasCount: q('canvas').filter(vis).length,
    smallTargets: out.filter((c) => c.w < 24 || c.h < 24),
    horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
    rightPanelWidth: (() => { const p = document.querySelector('[data-testid="unified-right-panel"]'); return p ? Math.round(p.getBoundingClientRect().width) : null; })(),
    mainViewportWidth: (() => { const p = document.querySelector('[data-testid="workbench-3d-viewport"]'); return p ? Math.round(p.getBoundingClientRect().width) : null; })(),
    tinyFontCount: Array.from(document.querySelectorAll('*')).filter((el) => { if (el.children.length) return false; if (!vis(el)) return false; const t = (el.textContent || '').trim(); return t && parseFloat(getComputedStyle(el).fontSize) < 11; }).length,
    webgl: gl ? (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'webgl-no-dbg') : 'NO WEBGL',
    controls: out.slice(0, 80),
  };
};

const a11yFn = () => {
  const q = (s) => Array.from(document.querySelectorAll(s));
  return {
    htmlLang: document.documentElement.lang,
    darkClass: document.documentElement.classList.contains('dark'),
    bodyFont: getComputedStyle(document.body).fontFamily,
    iconOnlyButtons: q('button').filter((b) => !(b.textContent || '').trim() && b.querySelector('svg')).map((b) => ({ testid: b.getAttribute('data-testid'), aria: b.getAttribute('aria-label'), title: b.getAttribute('title') })),
    canvases: q('canvas').map((c) => ({ aria: c.getAttribute('aria-label'), role: c.getAttribute('role'), tabindex: c.getAttribute('tabindex') })),
    unlabeledInputs: q('input,select,textarea').filter((el) => !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby') && !el.closest('label') && !(el.id && document.querySelector(`label[for="${el.id}"]`))).map((el) => ({ tag: el.tagName.toLowerCase(), type: el.type, testid: el.getAttribute('data-testid') })),
    tabs: q('[role="tab"]').map((t) => ({ text: (t.textContent || '').trim(), selected: t.getAttribute('aria-selected'), controls: t.getAttribute('aria-controls') })),
    tabpanels: q('[role="tabpanel"]').length,
    progressbars: q('[role="progressbar"]').length,
    liveRegions: q('[aria-live],[role="status"],[role="alert"]').map((e) => e.getAttribute('role') || e.getAttribute('aria-live')),
    dialogs: q('[role="dialog"],[role="alertdialog"]').map((d) => ({ labelledby: d.getAttribute('aria-labelledby'), describedby: d.getAttribute('aria-describedby') })),
    svgImagesNoTitle: q('svg:not([aria-label]):not([role="img"])').length,
    animatedElements: document.getAnimations ? document.getAnimations().length : -1,
  };
};

const contrastFn = () => {
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (el) => { let n = el; while (n && n !== document.documentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0.05) return c; n = n.parentElement; } return { r: 255, g: 255, b: 255, a: 1 }; };
  const res = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.children.length) continue; const t = (el.textContent || '').trim(); if (!t) continue;
    const r = el.getBoundingClientRect(); if (r.width <= 0 || r.height <= 0 || r.top > innerHeight || r.bottom < 0) continue;
    const st = getComputedStyle(el); const fg = parse(st.color); if (!fg) continue;
    const bg = bgOf(el); const L1 = lum(fg), L2 = lum(bg);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = parseFloat(st.fontSize), weight = parseInt(st.fontWeight) || 400;
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const need = large ? 3 : 4.5;
    res.push({ text: t.slice(0, 36), size: Math.round(size * 10) / 10, weight, ratio: Math.round(ratio * 100) / 100, need, pass: ratio >= need - 0.02, cls: String(el.className).slice(0, 70) });
  }
  const fails = res.filter((x) => !x.pass);
  return { total: res.length, failCount: fails.length, fails: fails.slice(0, 30) };
};

const focusFn = (ids) => ids.map((id) => {
  const el = document.querySelector(`[data-testid="${id}"]`) ;
  if (!el) return { id, found: false };
  el.focus(); const st = getComputedStyle(el);
  return { id, found: true, outlineW: st.outlineWidth, outlineStyle: st.outlineStyle, outlineColor: st.outlineColor, boxShadow: st.boxShadow && st.boxShadow !== 'none' ? 'has-shadow' : 'none', focused: document.activeElement === el };
});

// -------- 1280x800 sandbox --------
{
  const p = await open('/?sandbox=1&notour=1', 1280, 800);
  M.main1280 = await p.evaluate(countFn);
  M.a11y1280 = await p.evaluate(a11yFn);
  M.contrast1280 = await p.evaluate(contrastFn);
  M.focus1280 = await p.evaluate(focusFn, ['tab-measure', 'btn-exam-mode', 'btn-export-report', 'nav-stage1_design', 'open-handbook', 'btn-calibrate-zero']);
  // exam mode state
  await p.evaluate(() => document.querySelector('[data-testid="btn-exam-mode"]')?.click());
  await sleep(2500); await shot(p, '17-1280-exam-mode');
  M.console_sandbox = p._msgs.slice(0, 30);
  await p.close();
}

// -------- guided welcome + tour --------
{
  const p = await open('/', 1280, 800);
  M.welcomeA11y = await p.evaluate(a11yFn);
  M.welcomeContrast = await p.evaluate(contrastFn);
  // click start tour
  const btns = await p.$$('button');
  for (const b of btns) { const t = await p.evaluate((e) => e.textContent.trim(), b); if (t.includes('开启交互箭头指引')) { await b.click(); break; } }
  await sleep(2500); await shot(p, '18-1280-tour-step1');
  await p.close();
}

// -------- 1920 & 1024 & 390 with overflow measurement --------
for (const [w, h, name, mobile] of [[1920, 1080, '1920', false], [1024, 768, '1024', false], [390, 844, '390', true]]) {
  const p = await open('/?notour=1', w, h, { mobile, dpr: mobile ? 2 : 1 });
  const c = await p.evaluate(countFn);
  M[`stage1_${name}`] = { interactiveCount: c.interactiveCount, docScroll: c.docScroll, viewport: c.viewport, horizontalOverflow: c.horizontalOverflow, mainViewportWidth: c.mainViewportWidth, tinyFontCount: c.tinyFontCount };
  if (name === '390') M.mobile390 = c;
  await shot(p, `19-stage1-${name}`);
  await p.close();
}

// -------- no webgl --------
{
  const p = await browser.newPage();
  await p.setViewport({ width: 1280, height: 800 });
  await p.evaluateOnNewDocument(() => {
    const o = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, ...r) { return String(t).includes('webgl') ? null : o.call(this, t, ...r); };
  });
  await p.goto(BASE + '/?sandbox=1&notour=1', { waitUntil: 'domcontentloaded', timeout: 90000 }).catch(() => {});
  await sleep(6000);
  await shot(p, '20-1280-no-webgl');
  M.noWebgl = await p.evaluate(() => {
    const v = document.querySelector('[data-testid="workbench-3d-viewport"]');
    return { mainText: (v?.textContent || '').trim().slice(0, 300), bodyMentionsError: /R3F|Error|error|WebGL|不支持|失败/i.test(document.body.innerText.slice(0, 3000)) };
  });
  await p.close();
}

// -------- reduced motion --------
{
  const p = await browser.newPage();
  await p.setViewport({ width: 1280, height: 800 });
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await p.goto(BASE + '/?sandbox=1&notour=1', { waitUntil: 'domcontentloaded', timeout: 90000 }).catch(() => {});
  await sleep(6000);
  M.reducedMotion = await p.evaluate(() => ({ match: matchMedia('(prefers-reduced-motion: reduce)').matches, animations: document.getAnimations ? document.getAnimations().length : -1, spinning: document.querySelector('[data-testid="toggle-spin"]')?.textContent?.trim() }));
  await shot(p, '21-1280-reduced-motion');
  await p.close();
}

fs.writeFileSync(path.join(OUT, 'metrics.json'), JSON.stringify(M, null, 2));
await browser.close();
console.log('DONE');
