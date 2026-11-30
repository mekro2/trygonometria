/* Widżety 2: wykresy, tożsamości, wzory redukcyjne, suma/różnica kątów. */
(function () {
  'use strict';
  const T = window.T, C = T.COL, PI = Math.PI;
  T.widgets = T.widgets || {};
  const cellOf = (cls, small, tex) => { const e = T.h('div', { class: 'cell ' + cls }, [T.h('small', { text: small }), T.h('span')]); T.math(e.lastChild, tex); return e; };

  const FN = {
    sin: { f: Math.sin, col: C.sin, tex: '\\sin', per: 2 * PI },
    cos: { f: Math.cos, col: C.cos, tex: '\\cos', per: 2 * PI },
    tg: { f: Math.tan, col: C.tg, tex: '\\operatorname{tg}', per: PI },
    ctg: { f: T.cot, col: C.ctg, tex: '\\operatorname{ctg}', per: PI },
  };
  T.FN = FN;

  /* ======================================================================
     Wykres y = a·f(b(x − c)) + d
     ====================================================================== */
  T.widgets.graph = function (host) {
    const st = { fn: 'sin', a: 1, b: 1, c: 0, d: 0, x0: 1 };
    const view = T.h('div'); const controls = T.h('div', { class: 'controls' }); const read = T.h('div', { class: 'readout' });
    const X0 = -2 * PI, X1 = 2 * PI, Y0 = -5, Y1 = 5;

    const val = (fn, x) => st.a * FN[fn].f(st.b * (x - st.c)) + st.d;
    const cvw = T.canvas(view, w => (w < 520 ? 0.75 : 0.5), function (ctx, W, H) {
      const l = 34, r = 12, t = 12, b = 28;
      const px = x => l + (x - X0) / (X1 - X0) * (W - l - r), py = y => t + (Y1 - y) / (Y1 - Y0) * (H - t - b);
      ctx.save(); ctx.beginPath(); ctx.rect(l, t, W - l - r, H - t - b); ctx.clip();
      for (let k = -4; k <= 4; k++) T.line(ctx, px(k * PI / 2), t, px(k * PI / 2), H - b, k % 2 ? 'rgba(42,50,96,.55)' : C.grid, 1);
      for (let y = Y0; y <= Y1; y++) T.line(ctx, l, py(y), W - r, py(y), y === 0 ? C.axis : 'rgba(42,50,96,.55)', y === 0 ? 2 : 1);
      T.line(ctx, px(0), t, px(0), H - b, C.axis, 2);
      // wykres bazowy (przerywany)
      const draw = (g, col, w, dash, alpha) => {
        ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.globalAlpha = alpha || 1; ctx.lineJoin = 'round'; ctx.beginPath();
        let pen = false, prev = null; const n = Math.max(400, W * 2);
        for (let i = 0; i <= n; i++) {
          const x = X0 + (X1 - X0) * i / n, y = g(x);
          if (!isFinite(y) || Math.abs(y) > 60 || (prev !== null && Math.abs(y - prev) > 8)) { pen = false; prev = isFinite(y) && Math.abs(y) <= 60 ? y : null; if (prev !== null) { ctx.moveTo(px(x), py(y)); pen = true; } continue; }
          if (!pen) { ctx.moveTo(px(x), py(y)); pen = true; } else ctx.lineTo(px(x), py(y));
          prev = y;
        }
        ctx.stroke(); ctx.restore();
      };
      draw(x => FN[st.fn].f(x), '#ffffff', 2, [6, 6], 0.35);
      // asymptoty
      if (st.fn === 'tg' || st.fn === 'ctg') {
        const off = st.fn === 'tg' ? PI / 2 : 0;
        for (let k = -12; k <= 12; k++) { const x = st.c + (off + k * PI) / st.b; if (x > X0 && x < X1) T.line(ctx, px(x), t, px(x), H - b, 'rgba(255,255,255,.28)', 1.5, [4, 5]); }
      }
      draw(x => val(st.fn, x), FN[st.fn].col, 3.5);
      const y0 = val(st.fn, st.x0);
      if (isFinite(y0) && Math.abs(y0) < 5) { T.line(ctx, px(st.x0), py(0), px(st.x0), py(y0), 'rgba(255,255,255,.5)', 1.5, [3, 3]); T.dot(ctx, px(st.x0), py(y0), 6, '#fff', FN[st.fn].col); }
      ctx.restore();
      // opisy osi
      const lab = k => { const sg = k < 0 ? '−' : '', n = Math.abs(k); return n % 2 === 0 ? sg + (n / 2 === 1 ? '' : n / 2) + 'π' : sg + (n === 1 ? '' : n) + 'π/2'; };
      for (let k = -4; k <= 4; k++) if (k !== 0) T.text(ctx, lab(k), px(k * PI / 2), H - b + 14, C.muted, 11);
      for (let y = -4; y <= 4; y++) if (y !== 0) T.text(ctx, String(y).replace('-', '−'), l - 12, py(y), C.muted, 11);
    });

    const fnSeg = T.seg([{ v: 'sin', t: 'sin x' }, { v: 'cos', t: 'cos x' }, { v: 'tg', t: 'tg x' }, { v: 'ctg', t: 'ctg x (uzupełnienie)' }], 'sin', v => { st.fn = v; update(); });
    const sA = T.slider({ label: 'a – rozciągnięcie w pionie (amplituda)', min: -3, max: 3, step: 0.5, value: 1, show: v => T.fmt(v, 1), onInput: v => { st.a = v; update(); } });
    const sB = T.slider({ label: 'b – zagęszczenie w poziomie', min: 0.5, max: 4, step: 0.5, value: 1, show: v => T.fmt(v, 1), onInput: v => { st.b = v; update(); } });
    const sC = T.slider({ label: 'c – przesunięcie w prawo', min: -12, max: 12, step: 1, value: 0, showHtml: true, show: v => '$' + (v === 0 ? '0' : T.piTex(v * PI / 12)) + '$', onInput: v => { st.c = v * PI / 12; update(); } });
    const sD = T.slider({ label: 'd – przesunięcie w górę', min: -3, max: 3, step: 0.5, value: 0, show: v => T.fmt(v, 1), onInput: v => { st.d = v; update(); } });
    const sX = T.slider({ label: 'punkt śledzący: x', min: -12, max: 12, step: 1, value: 4, showHtml: true, show: v => '$' + (v === 0 ? '0' : T.piTex(v * PI / 6)) + '$', onInput: v => { st.x0 = v * PI / 6; update(); } });
    st.x0 = 4 * PI / 6;
    const reset = T.h('button', { class: 'btn small', type: 'button', onclick: () => { st.a = 1; st.b = 1; st.c = 0; st.d = 0; sA.set(1); sB.set(1); sC.set(0); sD.set(0); update(); } }, ['Przywróć y = f(x)']);
    controls.append(sA.el, sB.el, sC.el, sD.el, sX.el);

    function update() {
      cvw.redraw(); read.innerHTML = '';
      const f = FN[st.fn];
      const fa = st.a === 1 ? '' : st.a === -1 ? '-' : T.tex(st.a, 1);
      const innerFull = st.c === 0 ? (st.b === 1 ? 'x' : T.tex(st.b, 1) + 'x') : (st.b === 1 ? '' : T.tex(st.b, 1)) + '\\left(x' + (st.c > 0 ? '-' : '+') + T.piTex(Math.abs(st.c)) + '\\right)';
      const form = 'y=' + fa + f.tex + '\\left(' + innerFull + '\\right)' + (st.d === 0 ? '' : (st.d > 0 ? '+' : '-') + T.tex(Math.abs(st.d), 1));
      read.appendChild(cellOf('hyp', 'wzór funkcji', form));
      const per = f.per / st.b;
      read.appendChild(cellOf('alfa', 'okres podstawowy', 'T=\\frac{' + (st.fn === 'sin' || st.fn === 'cos' ? '2\\pi' : '\\pi') + '}{' + T.tex(st.b, 1) + '}=' + T.piTex(per)));
      if (st.fn === 'sin' || st.fn === 'cos') read.appendChild(cellOf('ok', 'zbiór wartości', 'ZW=\\left[' + T.tex(st.d - Math.abs(st.a), 1) + ',\\ ' + T.tex(st.d + Math.abs(st.a), 1) + '\\right]'));
      else read.appendChild(cellOf('ok', 'zbiór wartości', 'ZW=\\mathbb{R}'));
      const y0 = val(st.fn, st.x0);
      read.appendChild(cellOf(st.fn === 'sin' ? 'sin' : st.fn === 'cos' ? 'cos' : st.fn === 'tg' ? 'tg' : 'ctg', 'wartość w punkcie śledzącym', 'x=' + T.piTex(st.x0) + '\\ \\Rightarrow\\ y=' + (Math.abs(y0) > 1e6 || !isFinite(y0) ? '\\text{nie istnieje}' : T.val(y0, 3))));
    }
    host.append(view, T.h('div', { style: 'margin-top:12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center' }, [fnSeg.el, reset]), controls, read,
      T.h('p', { class: 'wnote', text: 'Biała przerywana krzywa to wykres wyjściowy y = f(x). Zauważ: parametr c działa „na odwrót” niż się wydaje: wzór (x − c) przesuwa wykres w prawo o c.' }));
    update();
  };

  /* ======================================================================
     Tożsamości: sin² + cos² = 1, tg = sin/cos
     ====================================================================== */
  T.widgets.identity = function (host) {
    const st = { a: 35 };
    const view = T.h('div'); const read = T.h('div', { class: 'readout' });
    const cvw = T.canvas(view, w => (w < 540 ? 1.1 : 0.5), function (ctx, W, H) {
      const narrow = W < 540;
      const R = narrow ? Math.min(W / 2 - 30, H * 0.3) : Math.min(H / 2 - 24, W * 0.22);
      const cx = narrow ? W / 2 : W * 0.27, cy = narrow ? R + 20 : H / 2;
      const a = T.rad(st.a), co = Math.cos(a), si = Math.sin(a);
      T.arrow(ctx, cx - R * 1.3, cy, cx + R * 1.3, cy, C.axis, 1.5); T.arrow(ctx, cx, cy + R * 1.3, cx, cy - R * 1.3, C.axis, 1.5);
      ctx.save(); ctx.strokeStyle = '#5ab0e6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * PI); ctx.stroke(); ctx.restore();
      const px = cx + co * R, py = cy - si * R;
      ctx.save(); ctx.fillStyle = 'rgba(70,110,200,.28)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, cy); ctx.lineTo(px, py); ctx.closePath(); ctx.fill(); ctx.restore();
      T.line(ctx, cx, cy, px, cy, C.cos, 5); T.line(ctx, px, cy, px, py, C.sin, 5); T.line(ctx, cx, cy, px, py, C.hyp, 4);
      T.dot(ctx, px, py, 6, C.tg);
      T.text(ctx, '1', cx + co * R / 2 - 14 * Math.sin(a), cy - si * R / 2 - 14 * Math.cos(a) * (si >= 0 ? 1 : -1) * 0 - 12, C.hyp, 14);
      // pasek długości 1 = cos² + sin²
      const bx = narrow ? 20 : W * 0.52, bw = narrow ? W - 40 : W * 0.42, by = narrow ? cy + R + 50 : cy - 30, bh = 34;
      T.text(ctx, 'Pole kwadratu o boku 1 = cos²α + sin²α', bx + bw / 2, by - 24, C.text, 14);
      ctx.save(); ctx.fillStyle = C.cos; ctx.fillRect(bx, by, bw * co * co, bh); ctx.fillStyle = C.sin; ctx.fillRect(bx + bw * co * co, by, bw * si * si, bh);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, bh); ctx.restore();
      if (bw * co * co > 60) T.text(ctx, 'cos²α = ' + T.fmt(co * co, 3), bx + bw * co * co / 2, by + bh / 2, '#08121f', 13);
      if (bw * si * si > 60) T.text(ctx, 'sin²α = ' + T.fmt(si * si, 3), bx + bw * co * co + bw * si * si / 2, by + bh / 2, '#08121f', 13);
      T.text(ctx, 'razem = ' + T.fmt(co * co + si * si, 3), bx + bw / 2, by + bh + 22, C.ok, 16);
    });
    const sl = T.slider({ label: 'kąt α', min: 0, max: 360, step: 1, value: st.a, show: v => v + '°', onInput: v => { st.a = v; update(); } });
    function update() {
      cvw.redraw(); read.innerHTML = '';
      const a = T.rad(st.a), s = Math.sin(a), c = Math.cos(a);
      read.appendChild(cellOf('ok', 'jedynka trygonometryczna', '\\sin^2\\alpha+\\cos^2\\alpha=' + T.tex(s * s, 3) + '+' + T.tex(c * c, 3) + '=' + T.tex(s * s + c * c, 3)));
      if (Math.abs(c) > 1e-9) {
        read.appendChild(cellOf('tg', 'tg α = sin α / cos α', '\\operatorname{tg}\\alpha=' + T.val(s / c, 3) + ',\\ \\ \\frac{\\sin\\alpha}{\\cos\\alpha}=' + T.val(s / c, 3)));
        read.appendChild(cellOf('hyp', 'uzupełnienie: 1 + tg² α = 1 / cos² α', '1+\\operatorname{tg}^2\\alpha=' + T.tex(1 + s * s / (c * c), 3) + ',\\ \\ \\frac1{\\cos^2\\alpha}=' + T.tex(1 / (c * c), 3)));
      } else read.appendChild(cellOf('tg', 'tg α', '\\cos\\alpha=0\\ \\Rightarrow\\ \\operatorname{tg}\\alpha\\ \\text{nie istnieje}'));
    }
    host.append(view, T.h('div', { class: 'controls' }, [sl.el]), read, T.h('p', { class: 'wnote', text: 'Niezależnie od kąta suma pól jest równa 1: to twierdzenie Pitagorasa dla trójkąta o przeciwprostokątnej 1.' }));
    update();
  };

  /* ======================================================================
     Wzory redukcyjne – eksplorator
     ====================================================================== */
  const FORMS = [
    { k: 2, s: -1, tex: '\\pi-\\alpha' }, { k: 2, s: 1, tex: '\\pi+\\alpha' }, { k: 4, s: -1, tex: '2\\pi-\\alpha' },
    { k: 1, s: -1, tex: '\\frac{\\pi}{2}-\\alpha' }, { k: 1, s: 1, tex: '\\frac{\\pi}{2}+\\alpha' },
    { k: 3, s: -1, tex: '\\frac{3\\pi}{2}-\\alpha' }, { k: 3, s: 1, tex: '\\frac{3\\pi}{2}+\\alpha' }, { k: 0, s: -1, tex: '-\\alpha' },
  ];
  const CO = { sin: 'cos', cos: 'sin', tg: 'ctg', ctg: 'tg' };
  /* zwraca regułę redukcji dla f(k·π/2 + s·α), α ostry */
  T.reduce = function (fn, form) {
    const a0 = PI / 6, ang0 = form.k * PI / 2 + form.s * a0;
    const swap = form.k % 2 === 1, name = swap ? CO[fn] : fn;
    const sign = Math.sign(FN[fn].f(ang0)) || 1;
    const q = Math.floor(T.mod(ang0, 2 * PI) / (PI / 2)) + 1;
    return { name, sign, swap, quad: q };
  };
  T.widgets.reduction = function (host) {
    const st = { fn: 'sin', form: 0, a: 30 };
    const out = T.h('div', { class: 'out-text' }); const read = T.h('div', { class: 'readout' });
    const fnSeg = T.seg([{ v: 'sin', t: 'sin' }, { v: 'cos', t: 'cos' }, { v: 'tg', t: 'tg' }], 'sin', v => { st.fn = v; update(); });
    const formSeg = T.seg(FORMS.map((f, i) => ({ v: i, t: '$' + f.tex + '$' })), 0, v => { st.form = v; update(); });
    const sl = T.slider({ label: 'kąt ostry α', min: 5, max: 85, step: 5, value: 30, show: v => v + '°', onInput: v => { st.a = v; update(); } });
    const QN = ['I', 'II', 'III', 'IV'];
    function update() {
      const fm = FORMS[st.form], fn = st.fn, rule = T.reduce(fn, fm), a = T.rad(st.a);
      const ang = fm.k * PI / 2 + fm.s * a;
      const lhs = FN[fn].f(ang), rhs = rule.sign * FN[rule.name].f(a);
      const nm = n => FN[n].tex;
      const rhsTex = (rule.sign < 0 ? '-' : '') + nm(rule.name) + '\\alpha';
      const sgnW = rule.sign > 0 ? 'dodatni' : 'ujemny';
      const fnPl = { sin: 'sinus', cos: 'cosinus', tg: 'tangens' }[fn];
      out.innerHTML = '<div class="formula"><span class="rtex"></span></div>' +
        '<ol style="margin:0"><li>Dla ostrego $\\alpha$ kąt $' + fm.tex + '$ leży w <b>' + QN[rule.quad - 1] + ' ćwiartce</b>, a tam ' + fnPl + ' jest <b>' + sgnW + '</b>, więc znak: <b>' + (rule.sign > 0 ? '+' : '−') + '</b>.</li>' +
        '<li>Kąt to ' + (fm.k % 2 === 1 ? '<b>nieparzysta</b> wielokrotność $\\frac{\\pi}{2}$ (oś pionowa), więc <b>zmieniamy funkcję</b> na kofunkcję: ' + fn + ' → ' + rule.name + '.' : '<b>parzysta</b> wielokrotność $\\frac{\\pi}{2}$ (oś pozioma), więc <b>funkcja zostaje ta sama</b>.') + '</li></ol>';
      T.renderIn(out);
      T.math(out.querySelector('.rtex'), nm(fn) + '\\left(' + fm.tex + '\\right)=' + rhsTex, true);
      read.innerHTML = '';
      read.appendChild(cellOf('hyp', 'lewa strona dla α = ' + st.a + '°', nm(fn) + '(' + T.piTex(ang) + ')=' + T.val(lhs, 4)));
      read.appendChild(cellOf('ok', 'prawa strona', rhsTex + '=' + T.val(rhs, 4)));
      read.appendChild(cellOf(T.eq(lhs, rhs, 1e-9) ? 'ok' : 'sin', 'sprawdzenie', T.eq(lhs, rhs, 1e-9) ? '\\text{równe}\\ \\checkmark' : '\\text{różne!}'));
    }
    host.append(T.h('p', { class: 'wnote', text: 'Wybierz funkcję i postać kąta. Kreator pokaże dwa kroki: znak (z ćwiartki) i to, czy funkcja się zmienia.' }), fnSeg.el, T.h('div', { style: 'margin-top:10px' }, [formSeg.el]), T.h('div', { class: 'controls' }, [sl.el]), out, read);
    update();
  };

  /* ======================================================================
     Suma i różnica kątów, kąt podwojony
     ====================================================================== */
  T.widgets.sumdiff = function (host) {
    const st = { a: 50, b: 25, op: 1 };
    const view = T.h('div'); const read = T.h('div', { class: 'readout' });
    const cvw = T.canvas(view, w => (w < 520 ? 1 : 0.55), function (ctx, W, H) {
      const R = Math.min(W, H) / 2 - 30, cx = W / 2, cy = H / 2;
      T.arrow(ctx, cx - R * 1.25, cy, cx + R * 1.25, cy, C.axis, 1.5); T.arrow(ctx, cx, cy + R * 1.2, cx, cy - R * 1.25, C.axis, 1.5);
      ctx.save(); ctx.strokeStyle = '#5ab0e6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * PI); ctx.stroke(); ctx.restore();
      const a = T.rad(st.a), b = T.rad(st.b), s = a + st.op * b;
      const pt = t => [cx + R * Math.cos(t), cy - R * Math.sin(t)];
      T.arcM(ctx, cx, cy, R * 0.35, 0, a, C.sin, 3); T.arcM(ctx, cx, cy, R * 0.5, 0, b, C.cos, 3);
      if (st.op === 1) T.arcM(ctx, cx, cy, R * 0.68, 0, s, C.tg, 3); else T.arcM(ctx, cx, cy, R * 0.68, Math.min(a, b), Math.max(a, b), C.tg, 3);
      [[a, C.sin, 'A (α)'], [b, C.cos, 'B (β)'], [s, C.tg, st.op === 1 ? 'C (α+β)' : 'C (α−β)']].forEach(([t, col, lab]) => {
        const p = pt(t); T.line(ctx, cx, cy, p[0], p[1], col, 3); T.dot(ctx, p[0], p[1], 6, col, '#0d1024');
        T.text(ctx, lab, cx + (R + 24) * Math.cos(t), cy - (R + 22) * Math.sin(t), col, 13);
      });
    });
    const sa = T.slider({ label: 'kąt α', min: -180, max: 180, step: 5, value: st.a, show: v => v + '°', onInput: v => { st.a = v; update(); } });
    const sb = T.slider({ label: 'kąt β', min: -180, max: 180, step: 5, value: st.b, show: v => v + '°', onInput: v => { st.b = v; update(); } });
    const op = T.seg([{ v: 1, t: 'suma α + β' }, { v: -1, t: 'różnica α − β' }], 1, v => { st.op = v; update(); });
    function update() {
      cvw.redraw(); read.innerHTML = '';
      const a = T.rad(st.a), b = T.rad(st.b), s = a + st.op * b, o = st.op > 0 ? '+' : '-';
      const sA = Math.sin(a), cA = Math.cos(a), sB = Math.sin(b), cB = Math.cos(b);
      const f = x => T.tex(x, 4), sg = st.op > 0 ? '+' : '-', sg2 = st.op > 0 ? '-' : '+';
      read.appendChild(cellOf('sin', 'sin(α ' + o + ' β) – bezpośrednio', '\\sin(' + st.a + '^\\circ' + o + st.b + '^\\circ)=' + f(Math.sin(s))));
      read.appendChild(cellOf('ok', 'sinα·cosβ ' + o + ' cosα·sinβ', '\\sin\\alpha\\cos\\beta' + sg + '\\cos\\alpha\\sin\\beta=' + f(sA * cB + st.op * cA * sB)));
      read.appendChild(cellOf('sin', 'błąd: sinα ' + o + ' sinβ', '\\sin\\alpha' + o + '\\sin\\beta=' + f(sA + st.op * sB) + (T.eq(sA + st.op * sB, Math.sin(s), 1e-4) ? '\\ (przypadek)' : '\\ \\neq\\ ' + f(Math.sin(s)))));
      read.appendChild(cellOf('cos', 'cos(α ' + o + ' β) – bezpośrednio', '\\cos(\\alpha' + o + '\\beta)=' + f(Math.cos(s))));
      read.appendChild(cellOf('ok', 'cosα·cosβ ' + sg2 + ' sinα·sinβ', '\\cos\\alpha\\cos\\beta' + sg2 + '\\sin\\alpha\\sin\\beta=' + f(cA * cB - st.op * sA * sB)));
      const cs = Math.cos(s);
      if (Math.abs(cs) > 1e-9 && Math.abs(cA * cB) > 1e-9 && Math.abs(1 - st.op * (sA / cA) * (sB / cB)) > 1e-9)
        read.appendChild(cellOf('tg', 'tg(α ' + o + ' β) ze wzoru', '\\frac{\\operatorname{tg}\\alpha' + o + '\\operatorname{tg}\\beta}{1' + sg2 + '\\operatorname{tg}\\alpha\\operatorname{tg}\\beta}=' + f((sA / cA + st.op * sB / cB) / (1 - st.op * (sA / cA) * (sB / cB))) + ',\\ \\operatorname{tg}(\\alpha' + o + '\\beta)=' + f(Math.tan(s))));
      else read.appendChild(cellOf('tg', 'tg(α ' + o + ' β)', '\\text{wzór na tg nie ma sensu dla tych kątów (zerowy mianownik lub brak tg)}'));
    }
    host.append(view, T.h('div', { class: 'controls' }, [sa.el, sb.el]), T.h('div', { style: 'margin-top:10px' }, [op.el]), read,
      T.h('p', { class: 'wnote', text: 'Zielone pola zawsze zgadzają się z obliczeniem bezpośrednim. Czerwone pole pokazuje typowy błąd (sin(α+β) ≠ sin α + sin β).' }));
    update();
  };

  T.widgets.double = function (host) {
    const st = { a: 35 }; const read = T.h('div', { class: 'readout' });
    const sl = T.slider({ label: 'kąt α', min: -90, max: 180, step: 5, value: 35, show: v => v + '°', onInput: v => { st.a = v; update(); } });
    function update() {
      read.innerHTML = ''; const a = T.rad(st.a), f = x => T.tex(x, 4), s = Math.sin(a), c = Math.cos(a);
      read.appendChild(cellOf('sin', 'sin 2α', '\\sin2\\alpha=' + f(Math.sin(2 * a)) + ',\\ \\ 2\\sin\\alpha\\cos\\alpha=' + f(2 * s * c)));
      read.appendChild(cellOf('cos', 'cos 2α – trzy postacie', '\\cos2\\alpha=' + f(Math.cos(2 * a)) + ';\\ \\cos^2\\alpha-\\sin^2\\alpha=' + f(c * c - s * s) + ';\\ 2\\cos^2\\alpha-1=' + f(2 * c * c - 1) + ';\\ 1-2\\sin^2\\alpha=' + f(1 - 2 * s * s)));
      if (Math.abs(c) > 1e-9 && Math.abs(Math.cos(2 * a)) > 1e-9) { const t = s / c; read.appendChild(cellOf('tg', 'tg 2α', '\\operatorname{tg}2\\alpha=' + f(Math.tan(2 * a)) + ',\\ \\ \\frac{2\\operatorname{tg}\\alpha}{1-\\operatorname{tg}^2\\alpha}=' + f(2 * t / (1 - t * t)))); }
      else read.appendChild(cellOf('tg', 'tg 2α', '\\text{dla tego kąta tg nie istnieje}'));
      read.appendChild(cellOf('sin', 'błąd: 2·sin α', '2\\sin\\alpha=' + f(2 * s) + (T.eq(2 * s, Math.sin(2 * a), 1e-4) ? '\\ (przypadek)' : '\\neq\\sin2\\alpha')));
    }
    host.append(T.h('div', { class: 'controls' }, [sl.el]), read); update();
  };
})();
