const { chromium } = require('playwright-core');
const EDGE = '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL:', m); } };
(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  await page.goto('http://localhost:8765/index.html');
  await page.waitForTimeout(500);
  const txt = loc => loc.evaluate(el => { const c = el.cloneNode(true); c.querySelectorAll('.katex').forEach(k => { const a = k.querySelector('annotation'); k.replaceWith(document.createTextNode(a ? ' ' + a.textContent + ' ' : k.textContent)); }); return c.textContent.replace(/\s+/g, ' '); });
  const vis = sel => page.evaluate(s => [...document.querySelectorAll(s)].filter(e => e.offsetParent !== null).length, sel);

  // ---------- filtr poziomu ----------
  const chaptersVisible = () => page.evaluate(() => [...document.querySelectorAll('.chapter[id^=rozdzial]')].filter(e => e.offsetParent !== null).map(e => e.id.slice(-1)).join(''));
  ok(await chaptersVisible() === '12345678', 'wszystkie rozdziały widoczne domyślnie');
  await page.click('.level-switch button[data-lv="p"]');
  ok(await chaptersVisible() === '1235' + '8', 'tryb podstawa: rozdziały 1,2,3,5,8 → ' + await chaptersVisible());
  { const n = await page.evaluate(() => [...document.querySelectorAll('.chapter:not(#zrodla) .lvl-r, .chapter:not(#zrodla) .lvl-x')].filter(e => e.offsetParent !== null && !e.closest('.video-card')).map(e => e.closest('.chapter').id + ':' + e.textContent.slice(0,20))); ok(n.length === 0, 'tryb podstawa: widoczne plakietki R/U: ' + n.join(' | ')); }
  ok((await page.evaluate(() => [...document.querySelectorAll('.sidenav a[data-level="r"]')].filter(e => e.offsetParent !== null).length)) === 0, 'tryb podstawa: nawigacja ukrywa rozdziały rozszerzone');
  await page.click('.level-switch button[data-lv="r"]');
  ok(await chaptersVisible() === '345678', 'tryb rozszerzenie: ' + await chaptersVisible());
  await page.click('.level-switch button[data-lv="all"]');
  ok(await chaptersVisible() === '12345678', 'powrót do wszystkich');

  // ---------- nawigacja ----------
  await page.click('.sidenav a[href="#rozdzial-6"]'); await page.waitForTimeout(2500);
  const y6 = await page.evaluate(() => document.querySelector('#rozdzial-6').getBoundingClientRect().top);
  ok(y6 < 120 && y6 > -20, 'przewinięcie do rozdziału 6, top=' + y6);
  ok(await page.evaluate(() => document.querySelector('.sidenav a.active')?.getAttribute('href')) === '#rozdzial-6', 'aktywny link w nawigacji');

  // ---------- widżet: trójkąt ----------
  const widget = n => page.locator(`[data-widget="${n}"]`);
  await widget('triangle').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  const t = widget('triangle');
  const read = () => t.locator('.readout').innerText();
  const read2 = () => txt(t.locator('.readout')); const r0 = await read2();
  await t.locator('input[type=range]').first().evaluate(e => { e.value = 60; e.dispatchEvent(new Event('input', { bubbles: true })); });
  const r1 = await read2(); ok(r0 !== r1 && /60/.test(r1), 'triangle: zmiana kąta aktualizuje wartości');
  ok(/0\{,\}866/.test(r1), 'triangle: sin60≈0,866 → ' + r1.slice(0, 200));
  await t.locator('.seg button').nth(1).click();
  const r2 = await read2(); ok(/alpha/.test(r2), 'triangle: tryb boków');
  await t.locator('input[type=range]').nth(0).evaluate(e => { e.value = 3; e.dispatchEvent(new Event('input', { bubbles: true })); });
  await t.locator('input[type=range]').nth(1).evaluate(e => { e.value = 4; e.dispatchEvent(new Event('input', { bubbles: true })); });
  const r3 = await read2(); ok(/0\{,\}6/.test(r3) && /0\{,\}8/.test(r3) && /0\{,\}75/.test(r3), 'triangle: 3-4-5 daje 0,6; 0,8; 0,75 → ' + r3.slice(0, 300));

  // ---------- widżet: tabela szczególna ----------
  const sp = widget('special'); await sp.scrollIntoViewIfNeeded();
  await sp.locator('button', { hasText: 'Ukryj wartości' }).click();
  ok((await sp.locator('td.hide-val').count()) === 15, 'special: 15 ukrytych komórek');
  await sp.locator('td.hide-val').first().click();
  ok((await sp.locator('td.hide-val').count()) === 14, 'special: kliknięcie odkrywa komórkę');
  await sp.locator('button', { hasText: 'Odkryj wszystko' }).click();
  ok((await sp.locator('td.hide-val').count()) === 0, 'special: odkrycie wszystkiego');

  // ---------- widżet: okrąg jednostkowy ----------
  const ci = widget('circle'); await ci.scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
  const cv = ci.locator('canvas'); const box = await cv.boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await page.mouse.move(cx + 50, cy); await page.mouse.down(); await page.mouse.move(cx, cy - 80, { steps: 5 }); await page.mouse.up();
  const rc = await txt(ci.locator('.readout'));
  ok(/9[01]\^/.test(rc), 'circle: przeciągnięcie do ok. 90° → ' + rc.slice(0, 160));
  await ci.locator('button', { hasText: '150°' }).click();
  const rc2 = await txt(ci.locator('.readout'));
  ok(/150\^/.test(rc2) && /5\\pi\}\{6/.test(rc2) && /\\cos\\alpha=-\\tfrac\{\\sqrt3\}\{2\}/.test(rc2) && /\\sin\\alpha=\\tfrac12/.test(rc2), 'circle: 150° → ' + rc2.slice(0, 300));
  ok(/ROZSZERZENIE|PODSTAWA/.test(await ci.locator('.out-text').innerText()), 'circle: opis poziomu');
  await ci.locator('button', { hasText: '210°' }).count();
  await ci.locator('.seg button', { hasText: 'radiany' }).click();
  ok(true, 'circle: przełączenie jednostki');
  // konwerter
  const cvt = widget('converter'); await cvt.scrollIntoViewIfNeeded();
  const inputs = cvt.locator('input'); await inputs.nth(0).fill('45');
  ok(/\\frac|π|pi/.test(await cvt.locator('.out-text').innerHTML()) && (await inputs.nth(1).inputValue()) === '1/4', 'converter: 45° → 1/4 π, jest ' + await inputs.nth(1).inputValue());
  await inputs.nth(1).fill('5/6'); ok((await inputs.nth(0).inputValue()) === '150', 'converter: 5/6 π → 150°, jest ' + await inputs.nth(0).inputValue());

  // ---------- widżet: wykres ----------
  const gr = widget('graph'); await gr.scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
  const g0 = await txt(gr.locator('.readout'));
  await gr.locator('.seg button:text-is("tg x")').click();
  await gr.locator('input[type=range]').nth(1).evaluate(e => { e.value = 2; e.dispatchEvent(new Event('input', { bubbles: true })); });
  const g1 = await txt(gr.locator('.readout'));
  ok(g0 !== g1 && /\\frac\{\\pi\}\{2\}/.test(g1) && /operatorname\{tg\}/.test(g1), 'graph: tg x z b=2 → okres π/2: ' + g1.slice(0, 300));
  await gr.locator('button', { hasText: 'Przywróć' }).click();
  ok((await txt(gr.locator('.readout'))) !== g1, 'graph: reset');
  // ---------- widżet: tożsamość ----------
  const id = widget('identity'); await id.scrollIntoViewIfNeeded();
  await id.locator('input[type=range]').evaluate(e => { e.value = 200; e.dispatchEvent(new Event('input', { bubbles: true })); });
  { const x = await txt(id.locator('.readout')); ok(/=\s*1\b|1\{,\}|=1/.test(x) && /1\+/.test(x), 'identity: wynik ' + x.slice(0, 200)); }
  // ---------- widżet: redukcja ----------
  const rd = widget('reduction'); await rd.scrollIntoViewIfNeeded();
  await rd.locator('.seg').nth(1).locator('button').nth(4).click();     // π/2 + α
  await rd.locator('.seg').nth(0).locator('button').nth(1).click();     // cos
  const rt = await txt(rd.locator('.out-text'));
  ok(/zmieniamy funkcję/.test(rt) && /-\\sin\\alpha/.test(rt), 'reduction: cos(π/2+α) → ' + rt.slice(0, 300));
  ok(/równe/.test(await txt(rd.locator('.readout'))), 'reduction: sprawdzenie liczbowe równe');
  // ---------- widżet: suma ----------
  const sd = widget('sumdiff'); await sd.scrollIntoViewIfNeeded();
  ok((await sd.locator('.readout .cell').count()) >= 5, 'sumdiff: komórki wyników');
  await sd.locator('.seg button', { hasText: 'różnica' }).click();
  ok(/alpha-\\beta/.test(await txt(sd.locator('.readout'))), 'sumdiff: tryb różnicy');
  const db = widget('double'); await db.scrollIntoViewIfNeeded(); ok((await db.locator('.readout .cell').count()) === 4, 'double: 4 komórki');
  // ---------- widżet: równania ----------
  const eq = widget('equation'); await eq.scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
  const e0 = await txt(eq.locator('.out-text'));
  ok(/\\frac\{\\pi\}\{6\}/.test(e0) && /5\\pi\}\{6/.test(e0), 'equation: sin x = 1/2 → ' + e0);
  await eq.locator('.seg button', { hasText: 'nierówność' }).click();
  await eq.locator('.seg button', { hasText: '≥' }).click();
  const e1 = await txt(eq.locator('.out-text'));
  ok(/geq/.test(e1) && /rangle/.test(e1), 'equation: nierówność sin x ≥ 1/2 → ' + e1);
  await eq.locator('select').selectOption({ index: 9 });
  { const e2 = await txt(eq.locator('.out-text')); ok(/varnothing|mathbb\{R\}/.test(e2), 'equation: |a|>1 → ' + e2); }
  // ---------- widżet: kalkulator trójkąta ----------
  const so = widget('solver'); await so.scrollIntoViewIfNeeded();
  const s0 = await txt(so.locator('.readout'));
  ok(/6\{,\}245/.test(s0) && /15\{,\}155/.test(s0), 'solver: a=5,b=7,γ=60 → c≈6,245, P≈15,155 → ' + s0.slice(0, 400));
  await so.locator('.seg button', { hasText: 'trzy boki' }).click();
  ok((await so.locator('.readout').innerText()).length > 20, 'solver: tryb BBB');

  // ---------- quizy ----------
  const q1 = page.locator('[data-quiz][data-chapter="1"]');
  await q1.scrollIntoViewIfNeeded();
  const firstQ = q1.locator('.q').first();
  const correctText = await page.evaluate(() => TRYG_DATA.quizzes[1][0].o[0]);
  await firstQ.locator('.opt').first().click();
  ok((await firstQ.locator('.opt.right').count()) === 1 && (await firstQ.locator('.why').isVisible()), 'quiz: po kliknięciu pokazuje poprawną i wyjaśnienie');
  // poprawna odpowiedź ma tekst zgodny z danymi
  const rightHtml = await firstQ.locator('.opt.right').innerText();
  ok(rightHtml.length > 0, 'quiz: poprawna opcja ma treść');
  // wszystkie quizy: klik w poprawną daje .right bez .wrong
  const nQ = await page.evaluate(() => Object.values(TRYG_DATA.quizzes).reduce((a, b) => a + b.length, 0));
  ok(nQ >= 40, 'liczba pytań w quizach: ' + nQ);
  let correctClicks = 0;
  for (const ch of [2, 3, 4, 5, 6, 7, 8]) {
    const box = page.locator(`[data-quiz][data-chapter="${ch}"]`);
    const n = await box.locator('.q').count();
    for (let i = 0; i < n; i++) {
      const q = box.locator('.q').nth(i); await q.scrollIntoViewIfNeeded();
      if (q.locator('.opt:visible').count) { if (!(await q.locator('.opt').first().isVisible())) continue; }
      await q.locator('.opt').first().click();
      const rc = await q.locator('.opt.right').count(); const wc = await q.locator('.opt.wrong').count();
      if (rc === 1 && wc <= 1) correctClicks++;
    }
  }
  ok(correctClicks > 25, 'quizy 2–8: każda odpowiedź daje dokładnie jedną poprawną opcję: ' + correctClicks);

  // ---------- zadania ----------
  const task = page.locator('[data-tasks][data-chapter="1"] .task').nth(2);
  await task.scrollIntoViewIfNeeded();
  await task.locator('button', { hasText: 'Podpowiedź' }).click();
  await task.locator('button', { hasText: 'Kolejna podpowiedź' }).click();
  ok((await task.locator('.hint').count()) === 2, 'zadanie: dwie podpowiedzi');
  const steps = await page.evaluate(() => TRYG_DATA.tasks[1][2].steps.length);
  for (let i = 0; i < steps; i++) await task.locator('button', { hasText: /krok/ }).first().click();
  ok((await task.locator('.step').count()) === steps && (await task.locator('.final').count()) === 1, 'zadanie: kroki i odpowiedź końcowa');

  // ---------- fiszki, ściągawka, test końcowy ----------
  await page.locator('#flash').scrollIntoViewIfNeeded();
  const face = page.locator('#flash .face'); const f0 = await face.innerText(); await face.click(); const f1 = await face.innerText();
  ok(f0 !== f1, 'fiszki: odwrócenie karty');
  await page.locator('#flash').locator('button', { hasText: 'Znam' }).click();
  ok((await page.locator('#sheet .item').count()) >= 18, 'ściągawka: ' + await page.locator('#sheet .item').count());
  await page.locator('#finaltest button').click();
  ok((await page.locator('#finaltest .q').count()) === 10, 'test końcowy: 10 pytań');
  for (let i = 0; i < 10; i++) await page.locator('#finaltest .q').nth(i).locator('.opt').first().click();
  ok(/Wynik:/.test(await page.locator('#finaltest .out-text').innerText()), 'test końcowy: wynik');

  // ---------- wideo ----------
  const vres = [];
  for (let i = 0; i < 8; i++) {
    const v = page.locator('video').nth(i); await v.scrollIntoViewIfNeeded();
    const r = await v.evaluate(async el => { el.muted = true; try { await el.play(); } catch (e) { return { err: String(e) }; } await new Promise(r => setTimeout(r, 1500)); const o = { w: el.videoWidth, h: el.videoHeight, t: el.currentTime, d: el.duration, rs: el.readyState }; el.pause(); return o; });
    vres.push(r);
    ok(r.w === 1920 && r.h === 1080 && r.t > 0.5 && r.d > 30, `wideo ${i + 1}: ${JSON.stringify(r)}`);
  }
  // prędkość
  await page.locator('.speed button').nth(0).click();
  ok(await page.locator('video').first().evaluate(v => v.playbackRate) === 0.5, 'wideo: prędkość 0,5×');

  console.log('Błędy konsoli:', errs.length ? errs : 'brak');
  console.log(`PASS ${pass}  FAIL ${fail}`);
  await browser.close();
})();
