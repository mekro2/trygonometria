const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', headless: true });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(500);
  let ok = 0, bad = 0; const chk = (c, m) => { if (c) ok++; else { bad++; console.log('FAIL', m); } };
  const navX = () => p.evaluate(() => document.querySelector('#sidenav').getBoundingClientRect().left);
  chk(await navX() < -200, 'menu zamknięte na starcie: ' + await navX());
  await p.tap('#menuBtn'); await p.waitForTimeout(400); chk(await navX() >= -1, 'menu otwarte');
  await p.tap('.sidenav a[href="#rozdzial-4"]'); await p.waitForTimeout(2500);
  chk(await navX() < -200, 'menu zamyka się po wyborze');
  chk(await p.evaluate(() => Math.abs(document.querySelector('#rozdzial-4').getBoundingClientRect().top) < 140), 'przewinięcie do rozdziału 4');
  // dotyk na okręgu przez CDP
  const cv = p.locator('[data-widget="circle"] canvas'); await cv.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
  const bb = await cv.boundingBox(); const cdp = await ctx.newCDPSession(p);
  const cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await touch('touchStart', cx + 60, cy); await touch('touchMove', cx, cy - 70); await touch('touchEnd');
  const r = await p.locator('[data-widget="circle"] .readout').evaluate(el => [...el.querySelectorAll('annotation')].map(a => a.textContent).join(' '));
  chk(/9[01]\^/.test(r), 'dotyk: przeciągnięcie do ~90°: ' + r.slice(0, 80));
  // filtr zapisany + przełączenie na all: rozmiary canvasów
  await p.evaluate(() => localStorage.setItem('tryg.filter', '"p"')); await p.reload(); await p.waitForTimeout(600);
  await p.tap('#menuBtn'); await p.tap('.level-switch button[data-lv="all"]', { force: true }).catch(() => {});
  await p.evaluate(() => document.querySelector('.level-switch button[data-lv="all"]').click()); await p.waitForTimeout(600);
  const sizes = await p.evaluate(() => [...document.querySelectorAll('canvas')].map(c => [c.clientWidth, c.clientHeight]));
  chk(sizes.length === 7 && sizes.every(s => s[0] > 250 && s[1] > 150 && s[0] <= 390), 'canvasy po przełączeniu filtra: ' + JSON.stringify(sizes));
  chk(await p.evaluate(() => document.documentElement.scrollWidth) <= 390, 'brak poziomego przewijania');
  console.log(errs.length ? errs : 'brak błędów', 'ok', ok, 'bad', bad);
  await b.close();
})();
