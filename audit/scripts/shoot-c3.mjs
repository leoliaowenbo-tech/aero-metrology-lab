import puppeteer from 'puppeteer';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: true, protocolTimeout: 120000, args: ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'] });
const out = {};
const calc = (el) => {
  const p = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const q = m[1].split(',').map(Number); return { r:q[0], g:q[1], b:q[2], a:q[3] ?? 1 }; };
  const L = ({r,g,b}) => { const f = v => { v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4); }; return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b); };
  const chain = [];
  let n = el;
  while (n && chain.length < 8) { const st = getComputedStyle(n); chain.push({ tag: n.tagName + '.' + String(n.className).slice(0,60), bg: st.backgroundColor, color: st.color, opacity: st.opacity }); n = n.parentElement; }
  return chain;
};
{ // welcome
  const p = await browser.newPage(); await p.setViewport({width:1280,height:800});
  await p.goto('http://127.0.0.1:4321/', {waitUntil:'domcontentloaded'});
  await sleep(6000);
  out.welcome = await p.evaluate((fnStr) => {
    const calc = new Function('return ' + fnStr)();
    const h = Array.from(document.querySelectorAll('h1,h2,h3')).find(e => e.textContent.includes('欢迎进入'));
    return { chain: calc(h), titleParentBg: getComputedStyle(h.parentElement).backgroundColor };
  }, calc.toString());
  out.welcomeBackdrop = await p.evaluate(() => {
    const ov = document.querySelector('[data-testid="onboarding-welcome-modal"]');
    return ov ? getComputedStyle(ov).backgroundColor : 'n/a';
  });
  await p.close();
}
{ // mobile
  const p = await browser.newPage(); await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.goto('http://127.0.0.1:4321/?sandbox=1&notour=1', {waitUntil:'domcontentloaded'});
  await sleep(7000);
  out.mobile = await p.evaluate(fnStr => {
    const calc = new Function('return ' + fnStr)();
    const main = document.querySelector('[data-testid="workbench-3d-viewport"]');
    const aside = document.querySelector('[data-testid="unified-right-panel"]');
    const r = (e) => e ? (() => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; })() : null;
    // find elements extending beyond viewport right edge
    const offRight = Array.from(document.querySelectorAll('button,input,select,div,span')).filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 1; }).slice(0,6).map(e => ({ tag: e.tagName, cls: String(e.className).slice(0,70), right: Math.round(e.getBoundingClientRect().right) }));
    // the left overlay pills
    const pills = Array.from(document.querySelectorAll('[data-testid="workbench-3d-viewport"] .pointer-events-none')).map(e => ({ cls: String(e.className).slice(0,80), rect: r(e), text: e.textContent.slice(0,30) }));
    const scrollW = document.documentElement.scrollWidth;
    const c = document.querySelector('canvas');
    return { main: r(main), aside: r(aside), canvas: r(c), scrollW, innerW: innerWidth, offRight, pills, bodyScrollW: document.body.scrollWidth };
  }, calc.toString());
  // scroll the aside horizontally?
  out.mobile2 = await p.evaluate(() => {
    const a = document.querySelector('[data-testid="unified-right-panel"]');
    if (!a) return null;
    return { scrollW: a.scrollWidth, clientW: a.clientWidth, overflowX: getComputedStyle(a).overflowX };
  });
  await p.close();
}
console.log(JSON.stringify(out, null, 2));
await browser.close();
