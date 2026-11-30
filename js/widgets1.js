/* Widżety 1: trójkąt prostokątny, wartości szczególne, okrąg jednostkowy, konwerter kątów. */
(function () {
  'use strict';
  const T = window.T, C = T.COL, PI = Math.PI;
  T.widgets = T.widgets || {};

  /* ======================================================================
     1. Interaktywny trójkąt prostokątny
     ====================================================================== */
  T.widgets.triangle = function (host) {
    const st = { mode: 'angle', alpha: 37, c: 10, a: 6, b: 8, similar: false };
    const view = T.h('div'); const controls = T.h('div', { class: 'controls' });
    const read = T.h('div', { class: 'readout' }); const note = T.h('p', { class: 'wnote' });

    function geom() {
      if (st.mode === 'angle') { const al = T.rad(st.alpha); return { al, c: st.c, a: st.c * Math.sin(al), b: st.c * Math.cos(al) }; }
      const c = Math.hypot(st.a, st.b); return { al: Math.atan2(st.a, st.b), c, a: st.a, b: st.b };
    }

    const cvw = T.canvas(view, w => (w < 520 ? 0.85 : 0.6), function (ctx, W, H) {
      const g = geom();
      const m = 46, ext = 10;
      const s = Math.min((W - 2 * m) / ext, (H - 2 * m) / ext);
      const P = [m, H - m], Q = [m + g.b * s, H - m], R = [m + g.b * s, H - m - g.a * s];
      ctx.save(); ctx.fillStyle = 'rgba(70,110,200,.28)'; ctx.beginPath(); ctx.moveTo(...P); ctx.lineTo(...Q); ctx.lineTo(...R); ctx.closePath(); ctx.fill(); ctx.restore();
      if (st.similar) {
        const k = 0.5, Q2 = [P[0] + (Q[0] - P[0]) * k, P[1]], R2 = [Q2[0], P[1] - g.a * s * k];
        ctx.save(); ctx.strokeStyle = C.tg; ctx.setLineDash([6, 5]); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(...P); ctx.lineTo(...Q2); ctx.lineTo(...R2); ctx.closePath(); ctx.stroke(); ctx.restore();
        T.text(ctx, 'trójkąt podobny (×½)', Q2[0] - 4, P[1] + 22, C.tg, 12, 'center');
      }
      T.line(ctx, ...P, ...Q, C.cos, 5); T.line(ctx, ...Q, ...R, C.sin, 5); T.line(ctx, ...P, ...R, C.hyp, 5);
      const q = 14; ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(Q[0] - q, Q[1] - q, q, q); ctx.restore();
      const ar = Math.min(40, g.b * s * 0.5, g.a * s * 0.7 + 12);
      T.arcM(ctx, P[0], P[1], Math.max(ar, 18), 0, g.al, C.alfa, 3);
      T.text(ctx, 'α', P[0] + Math.max(ar, 18) * 1.5 * Math.cos(g.al / 2) + 4, P[1] - Math.max(ar, 18) * 1.5 * Math.sin(g.al / 2), C.alfa, 17);
      T.text(ctx, 'b = ' + T.fmt(g.b, 2), (P[0] + Q[0]) / 2, P[1] + 22, C.cos, 15);
      T.text(ctx, 'a = ' + T.fmt(g.a, 2), Q[0] + 10, (Q[1] + R[1]) / 2, C.sin, 15, 'left');
      const nx = -(R[1] - P[1]), ny = (R[0] - P[0]), nl = Math.hypot(nx, ny);
      T.text(ctx, 'c = ' + T.fmt(g.c, 2), (P[0] + R[0]) / 2 + 22 * (nx / nl) * -1, (P[1] + R[1]) / 2 + 22 * (ny / nl) * -1 - 4, C.hyp, 15);
    });

    const mode = T.seg([{ v: 'angle', t: 'Zadaj kąt α i przeciwprostokątną' }, { v: 'sides', t: 'Zadaj przyprostokątne a i b' }], 'angle', v => { st.mode = v; build(); update(); });
    const simBox = T.h('label', { class: 'wnote', style: 'display:flex;gap:8px;align-items:center;cursor:pointer' }, [
      T.h('input', { type: 'checkbox', onchange: e => { st.similar = e.target.checked; update(); } }), 'Pokaż trójkąt podobny (2× mniejszy) i porównaj stosunki']);

    function build() {
      controls.innerHTML = '';
      if (st.mode === 'angle') {
        controls.appendChild(T.slider({ label: 'kąt α', min: 5, max: 85, step: 1, value: st.alpha, show: v => v + '°', onInput: v => { st.alpha = v; update(); } }).el);
        controls.appendChild(T.slider({ label: 'przeciwprostokątna c', min: 2, max: 10, step: 0.5, value: st.c, show: v => T.fmt(v, 1), onInput: v => { st.c = v; update(); } }).el);
      } else {
        controls.appendChild(T.slider({ label: 'przyprostokątna a (przeciwległa)', min: 1, max: 10, step: 0.5, value: st.a, show: v => T.fmt(v, 1), onInput: v => { st.a = v; update(); } }).el);
        controls.appendChild(T.slider({ label: 'przyprostokątna b (przyległa)', min: 1, max: 10, step: 0.5, value: st.b, show: v => T.fmt(v, 1), onInput: v => { st.b = v; update(); } }).el);
      }
    }
    function cell(cls, small, tex) { const d = T.h('div', { class: 'cell ' + cls }, [T.h('small', { text: small }), T.h('span')]); T.math(d.lastChild, tex); return d; }
    function update() {
      const g = geom();
      cvw.redraw();
      read.innerHTML = '';
      const f = x => T.tex(x, 2);
      read.appendChild(cell('alfa', 'kąt α', '\\alpha=' + f(T.deg(g.al)) + '^\\circ'));
      read.appendChild(cell('sin', 'sinus = przeciwległa / przeciwprostokątna', '\\sin\\alpha=\\frac{a}{c}=\\frac{' + f(g.a) + '}{' + f(g.c) + '}=' + T.tex(g.a / g.c, 3)));
      read.appendChild(cell('cos', 'cosinus = przyległa / przeciwprostokątna', '\\cos\\alpha=\\frac{b}{c}=\\frac{' + f(g.b) + '}{' + f(g.c) + '}=' + T.tex(g.b / g.c, 3)));
      read.appendChild(cell('tg', 'tangens = przeciwległa / przyległa', '\\operatorname{tg}\\alpha=\\frac{a}{b}=\\frac{' + f(g.a) + '}{' + f(g.b) + '}=' + T.tex(g.a / g.b, 3)));
      read.appendChild(cell('ctg', 'cotangens (uzupełnienie) = przyległa / przeciwległa', '\\operatorname{ctg}\\alpha=\\frac{b}{a}=' + T.tex(g.b / g.a, 3)));
      note.textContent = st.mode === 'angle'
        ? 'Zmieniaj c przy stałym α: trójkąt rośnie, ale sin α, cos α i tg α się nie zmieniają. Zmieniaj α: zmieniają się wszystkie.'
        : 'Zmieniaj a i b tak, aby ich stosunek był stały (np. 3 i 4, potem 6 i 8): kąt α i wartości funkcji zostają takie same.';
    }
    host.append(view, T.h('div', { style: 'margin-top:12px' }, [mode.el]), controls, T.h('div', { style: 'margin-top:8px' }, [simBox]), read, note);
    build(); update();
  };

  /* ======================================================================
     2. Wartości szczególne – tabela do sprawdzania się
     ====================================================================== */
  T.widgets.special = function (host) {
    const angs = [0, 30, 45, 60, 90];
    const rows = [
      { n: '\\sin', c: C.sin, v: ['0', '\\frac12', '\\frac{\\sqrt2}{2}', '\\frac{\\sqrt3}{2}', '1'], p: ['\\frac{\\sqrt0}{2}', '\\frac{\\sqrt1}{2}', '\\frac{\\sqrt2}{2}', '\\frac{\\sqrt3}{2}', '\\frac{\\sqrt4}{2}'] },
      { n: '\\cos', c: C.cos, v: ['1', '\\frac{\\sqrt3}{2}', '\\frac{\\sqrt2}{2}', '\\frac12', '0'], p: ['\\frac{\\sqrt4}{2}', '\\frac{\\sqrt3}{2}', '\\frac{\\sqrt2}{2}', '\\frac{\\sqrt1}{2}', '\\frac{\\sqrt0}{2}'] },
      { n: '\\operatorname{tg}', c: C.tg, v: ['0', '\\frac{\\sqrt3}{3}', '1', '\\sqrt3', '\\text{nie istnieje}'] },
    ];
    let hidden = false, showPattern = false;
    const tb = T.h('div', { class: 'table-wrap' });
    function render() {
      const t = T.h('table'); const head = T.h('tr'); head.appendChild(T.h('th'));
      angs.forEach(a => { const th = T.h('th'); T.math(th, a + '^\\circ'); head.appendChild(th); });
      t.appendChild(T.h('thead', null, [head]));
      const body = T.h('tbody');
      rows.forEach(r => {
        const tr = T.h('tr'); const th = T.h('th'); T.math(th, r.n); th.style.color = r.c; tr.appendChild(th);
        r.v.forEach((v, i) => {
          const td = T.h('td'); T.math(td, showPattern && r.p ? r.p[i] : v);
          if (hidden) { td.classList.add('hide-val'); td.tabIndex = 0; td.setAttribute('role', 'button'); td.setAttribute('aria-label', 'Odkryj wartość');
            const open = () => td.classList.remove('hide-val'); td.addEventListener('click', open); td.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }); }
          tr.appendChild(td);
        });
        body.appendChild(tr);
      });
      t.appendChild(body); tb.innerHTML = ''; tb.appendChild(t);
    }
    const bHide = T.h('button', { class: 'btn small', type: 'button', onclick: () => { hidden = !hidden; bHide.textContent = hidden ? 'Odkryj wszystko' : 'Ukryj wartości i sprawdź się'; render(); } }, ['Ukryj wartości i sprawdź się']);
    const bPat = T.h('button', { class: 'btn small', type: 'button', onclick: () => { showPattern = !showPattern; bPat.textContent = showPattern ? 'Pokaż wartości uproszczone' : 'Pokaż wzór √k / 2'; render(); } }, ['Pokaż wzór √k / 2']);
    const info = T.h('p', { class: 'wnote' });
    info.innerHTML = 'Wskazówka do zapamiętania: wartości $\\sin$ dla $0^\\circ, 30^\\circ, 45^\\circ, 60^\\circ, 90^\\circ$ to kolejno $\\frac{\\sqrt{k}}{2}$ dla $k=0,1,2,3,4$. Cosinus to ta sama lista od końca. Tangens to iloraz $\\frac{\\sin}{\\cos}$.';
    T.renderIn(info);
    host.append(T.h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px' }, [bHide, bPat]), tb, info);
    render();
  };

  /* ======================================================================
     3. Okrąg jednostkowy
     ====================================================================== */
  const SPECIAL = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360];
  T.widgets.circle = function (host) {
    const st = { th: T.rad(40), unit: 'deg', snap: false, tgLine: false, tri: true };
    const view = T.h('div'); const read = T.h('div', { class: 'readout' }); const note = T.h('div', { class: 'out-text' });
    let slider;

    function setTheta(t, fromSlider) {
      t = T.mod(t, 2 * PI);
      if (st.snap) { let best = 0, bd = 1e9; SPECIAL.forEach(d => { const dd = Math.abs(T.rad(d) - t); if (dd < bd) { bd = dd; best = d; } }); t = T.rad(best); }
      st.th = t; if (!fromSlider) slider.set(Math.round(T.deg(t))); update();
    }

    const cvw = T.canvas(view, w => (w < 560 ? 1 : 0.62), function (ctx, W, H) {
      const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - (W < 520 ? 34 : 52);
      const X = x => cx + x * R, Y = y => cy - y * R;
      const th = st.th, co = Math.cos(th), si = Math.sin(th);
      // siatka i osie
      for (let i = -1.5; i <= 1.5; i += 0.5) { T.line(ctx, X(i), cy - 1.6 * R, X(i), cy + 1.6 * R, C.grid, 1); T.line(ctx, cx - 1.6 * R, Y(i), cx + 1.6 * R, Y(i), C.grid, 1); }
      T.arrow(ctx, cx - 1.55 * R, cy, cx + 1.55 * R, cy, C.axis, 2); T.arrow(ctx, cx, cy + 1.45 * R, cx, cy - 1.5 * R, C.axis, 2);
      ctx.save(); ctx.strokeStyle = '#5ab0e6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * PI); ctx.stroke(); ctx.restore();
      // znaczniki osi
      const lab = (x, y, s) => T.text(ctx, s, x, y, C.muted, 12);
      lab(X(1) + 10, cy + 14, '1'); lab(X(-1) - 10, cy + 14, '−1'); lab(cx + 12, Y(1) - 2, '1'); lab(cx + 14, Y(-1) + 2, '−1');
      // etykiety kątów głównych
      const unitLab = d => (st.unit === 'deg' ? d + '°' : ({ 0: '0', 90: 'π/2', 180: 'π', 270: '3π/2' })[d]);
      [[0, 1, 0], [90, 0, 1], [180, -1, 0], [270, 0, -1]].forEach(([d, x, y]) => { if (d !== 0) T.text(ctx, unitLab(d), X(x * 1.18) + (x === 0 ? 0 : 0), Y(y * 1.18) + (y === 0 ? -14 : 0), C.muted, 12); });
      // ćwiartki
      if (R > 90) [['I', .6, .6], ['II', -.6, .6], ['III', -.6, -.6], ['IV', .6, -.6]].forEach(([s, x, y]) => T.text(ctx, s, X(x), Y(y), 'rgba(164,171,201,.45)', 20, 'center', '800'));
      // tangens
      if (st.tgLine) {
        T.line(ctx, X(1), Y(-1.5), X(1), Y(1.5), C.tg, 1.5, [5, 4]);
        if (Math.abs(co) > 0.02) {
          const ty = si / co;
          if (Math.abs(ty) < 1.55) { T.line(ctx, cx, cy, X(1), Y(ty), C.tg, 1.5, [2, 4]); T.line(ctx, X(1), Y(0), X(1), Y(ty), C.tg, 5); T.dot(ctx, X(1), Y(ty), 4, C.tg); }
        }
      }
      // kąt
      T.arcM(ctx, cx, cy, Math.max(18, R * 0.22), 0, Math.max(th, 0.001), C.alfa, 4);
      // trójkąt: rzuty
      const px = X(co), py = Y(si);
      if (st.tri) { T.line(ctx, cx, cy, px, cy, C.cos, 6); T.line(ctx, px, cy, px, py, C.sin, 6); }
      T.line(ctx, cx, cy, px, py, '#fff', 3);
      T.dot(ctx, px, py, 8, C.tg, '#0d1024');
      // podpis punktu
      const plab = 'P(' + T.fmt(co, 2) + '; ' + T.fmt(si, 2) + ')';
      const lx = T.clamp(px + (co >= 0 ? 12 : -12), 90, W - 90), oy = T.clamp(py + (si >= 0 ? -16 : 16), 14, H - 14);
      T.text(ctx, plab, lx, oy, '#fff', 13, 'center');
      if (st.tri) { T.text(ctx, 'cos α', (cx + px) / 2, cy + (si >= 0 ? 16 : -16), C.cos, 13); T.text(ctx, 'sin α', px + (co >= 0 ? 8 : -8), (cy + py) / 2, C.sin, 13, co >= 0 ? 'left' : 'right'); }
    });
    T.drag(cvw.cv, (x, y) => { const W = cvw.W, H = cvw.H; setTheta(Math.atan2(-(y - H / 2), x - W / 2)); });
    cvw.cv.setAttribute('aria-label', 'Okrąg jednostkowy: przeciągnij punkt, aby zmienić kąt');

    slider = T.slider({ label: 'kąt α (możesz też przeciągać punkt na okręgu)', min: 0, max: 360, step: 1, value: 40, show: v => v + '°', onInput: v => { st.th = T.rad(v); if (st.snap) setTheta(st.th, false); else update(); } });
    const tools = T.h('div', { style: 'display:flex;flex-wrap:wrap;gap:12px 18px;align-items:center;margin-top:12px' }, [
      T.h('span', { class: 'wnote', style: 'margin:0', text: 'Jednostka:' }), T.seg([{ v: 'deg', t: 'stopnie' }, { v: 'rad', t: 'radiany' }], 'deg', v => { st.unit = v; update(); }).el,
      T.h('label', { style: 'display:flex;gap:6px;align-items:center;cursor:pointer;min-height:44px' }, [T.h('input', { type: 'checkbox', onchange: e => { st.snap = e.target.checked; if (st.snap) setTheta(st.th); } }), 'przyciągaj do kątów szczególnych']),
      T.h('label', { style: 'display:flex;gap:6px;align-items:center;cursor:pointer;min-height:44px' }, [T.h('input', { type: 'checkbox', onchange: e => { st.tgLine = e.target.checked; update(); } }), 'pokaż tangens (styczna x = 1)']),
    ]);
    const jump = T.h('div', { class: 'seg', style: 'margin-top:8px' });
    [30, 45, 60, 90, 120, 135, 150, 180, 210, 270, 315].forEach(d => jump.appendChild(T.h('button', { type: 'button', text: d + '°', onclick: () => setTheta(T.rad(d)) })));

    function update() {
      const th = st.th, d = Math.round(T.deg(th) * 1e6) / 1e6, co = Math.cos(th), si = Math.sin(th);
      cvw.redraw();
      const cell = (cls, small, tex) => { const e = T.h('div', { class: 'cell ' + cls }, [T.h('small', { text: small }), T.h('span')]); T.math(e.lastChild, tex); return e; };
      read.innerHTML = '';
      read.appendChild(cell('alfa', 'kąt', Math.round(d) + '^\\circ=' + T.piTex(th) + '\\ \\mathrm{rad}' + (T.fracOf(th / PI, [1, 2, 3, 4, 6, 12]) ? '' : '\\approx' + T.tex(th, 3))));
      read.appendChild(cell('cos', 'cos α = współrzędna x', '\\cos\\alpha=' + T.val(co, 3)));
      read.appendChild(cell('sin', 'sin α = współrzędna y', '\\sin\\alpha=' + T.val(si, 3)));
      read.appendChild(cell('tg', 'tg α = sin α / cos α', Math.abs(co) < 1e-9 ? '\\operatorname{tg}\\alpha\\ \\text{nie istnieje}' : '\\operatorname{tg}\\alpha=' + T.val(si / co, 3)));
      const q = d === 0 || d === 360 ? 'na osi' : d < 90 ? 'I' : d === 90 ? 'na osi' : d < 180 ? 'II' : d === 180 ? 'na osi' : d < 270 ? 'III' : d === 270 ? 'na osi' : 'IV';
      const sg = v => (Math.abs(v) < 1e-9 ? '0' : v > 0 ? '+' : '−');
      const lvlTxt = d > 180 ? ' <span class="lvl lvl-r">ROZSZERZENIE</span> (kąt większy niż 180°)' : ' <span class="lvl lvl-p">PODSTAWA</span> (kąt z przedziału 0°–180°)';
      note.innerHTML = 'Ćwiartka: <b>' + q + '</b>. Znaki: sin ' + sg(si) + ', cos ' + sg(co) + ', tg ' + (Math.abs(co) < 1e-9 ? 'nie istnieje' : sg(si / co)) + '.' + lvlTxt;
    }
    host.append(view, T.h('div', { class: 'controls' }, [slider.el]), tools, jump, read, note);
    update();
  };

  /* ======================================================================
     4. Konwerter stopnie ↔ radiany
     ====================================================================== */
  function parseNum(s) {
    s = String(s).trim().replace(',', '.').replace(/\s+/g, '');
    if (/^-?\d+(\.\d+)?\/\d+(\.\d+)?$/.test(s)) { const [p, q] = s.split('/'); return parseFloat(p) / parseFloat(q); }
    const v = parseFloat(s); return /^-?\d+(\.\d+)?$/.test(s) ? v : NaN;
  }
  T.parseNum = parseNum;
  T.widgets.converter = function (host) {
    const degIn = T.h('input', { type: 'text', inputmode: 'decimal', value: '150', 'aria-label': 'Kąt w stopniach', style: 'width:130px' });
    const radIn = T.h('input', { type: 'text', inputmode: 'text', value: '5/6', 'aria-label': 'Kąt w radianach jako wielokrotność π', style: 'width:130px' });
    const out = T.h('div', { class: 'out-text' });
    function show(deg) {
      if (!isFinite(deg)) { out.textContent = 'Wpisz liczbę (np. 150, 7,5 albo 5/6).'; return; }
      const r = T.rad(deg);
      T.math(out, T.tex(deg, 4) + '^\\circ=\\frac{' + T.tex(deg, 4) + '}{180}\\cdot\\pi=' + T.piTex(r, 4) + '\\approx' + T.tex(r, 4) + '\\ \\mathrm{rad}', true);
    }
    degIn.addEventListener('input', () => { const d = parseNum(degIn.value); show(d); if (isFinite(d)) { const f = T.fracOf(d / 180, [1, 2, 3, 4, 5, 6, 8, 9, 10, 12]); radIn.value = f ? (f[1] === 1 ? String(f[0]) : f[0] + '/' + f[1]) : T.fmt(d / 180, 4); } });
    radIn.addEventListener('input', () => { const k = parseNum(radIn.value); if (isFinite(k)) { const d = k * 180; degIn.value = T.fmt(d, 4); show(d); } else show(NaN); });
    host.append(T.h('div', { style: 'display:flex;flex-wrap:wrap;gap:14px;align-items:center' }, [
      T.h('label', null, ['Stopnie: ', degIn, ' °']),
      T.h('span', { text: '⇄' }),
      T.h('label', null, ['Radiany: ', radIn, ' · π']),
    ]), out, T.h('p', { class: 'wnote', text: 'W polu „radiany” wpisujesz, ile razy π (np. 1/4 oznacza π/4, 1,5 oznacza 1,5π).' }));
    show(150);
  };
})();
