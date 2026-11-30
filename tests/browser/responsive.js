const { chromium } = require('playwright-core');
const EDGE = '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const sizes = [[1440, 900, 'desktop'], [1024, 768, 'laptop-tablet'], [820, 1180, 'tablet'], [390, 844, 'phone'], [320, 640, 'small-phone']];
  for (const [w, h, name] of sizes) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 900 });
    const page = await ctx.newPage();
    const errs = [], fails = [];
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
    page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
    page.on('requestfailed', r => { if (!/\.mp4/.test(r.url())) fails.push(r.url()); });
    page.on('response', r => { if (r.status() >= 400) fails.push(r.status() + ' ' + r.url()); });
    await page.goto('http://localhost:8765/index.html', { waitUntil: 'load' });
    // przewiń całą stronę, aby uruchomić widżety
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += Math.max(300, h - 100)) { await page.evaluate(yy => window.scrollTo(0, yy), y); await page.waitForTimeout(60); }
    await page.waitForTimeout(500);
    const info = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth, iw: window.innerWidth,
      canvases: document.querySelectorAll('canvas').length, widgets: document.querySelectorAll('[data-widget]').length, ready: document.querySelectorAll('[data-widget][data-ready]').length,
      katexErr: document.querySelectorAll('.katex-error').length, katexOk: document.querySelectorAll('.katex').length,
      videos: document.querySelectorAll('video').length,
      overflowEls: [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > window.innerWidth + 1 && getComputedStyle(e).position !== 'fixed' && !e.closest('.table-wrap, .formula, .opt, .out-text, .cell, .face, .sheet-grid .item, .hint, .step, .final, .sidenav, .katex-display') && !e.closest('.katex'); }).slice(0, 8).map(e => e.tagName + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().right)),
      emptyCanvas: [...document.querySelectorAll('canvas')].filter(c => c.width < 10).length,
    }));
    console.log(name, w + 'x' + h, JSON.stringify(info));
    console.log('  errors:', errs.length ? errs.slice(0, 8) : 'none', ' failed:', fails.length ? fails.slice(0, 8) : 'none');
    await ctx.close();
  }
  await browser.close();
})();
