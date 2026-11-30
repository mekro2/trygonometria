/* Widżety 3: równania i nierówności na okręgu, kalkulator trójkąta. */
(function () {
  'use strict';
  const T = window.T, C = T.COL, PI = Math.PI;
  T.widgets = T.widgets || {};
  const cellOf = (cls, small, tex) => { const e = T.h('div', { class: 'cell ' + cls }, [T.h('small', { text: small }), T.h('span')]); T.math(e.lastChild, tex); return e; };

  /* ---------- logika rozwiązań (wykorzystywana też w audycie) ---------- */
  const NICE_VALUES = {
    sin: [['-1', -1, '−1'], ['-\\frac{\\sqrt3}{2}', -Math.sqrt(3) / 2, '−√3/2'], ['-\\frac{\\sqrt2}{2}', -Math.SQRT2 / 2, '−√2/2'], ['-\\frac12', -0.5, '−1/2'], ['0', 0, '0'],
          ['\\frac12', 0.5, '1/2'], ['\\frac{\\sqrt2}{2}', Math.SQRT2 / 2, '√2/2'], ['\\frac{\\sqrt3}{2}', Math.sqrt(3) / 2, '√3/2'], ['1', 1, '1'], ['\\frac32', 1.5, '3/2 (brak rozwiązań)']],
    tg: [['-\\sqrt3', -Math.sqrt(3), '−√3'], ['-1', -1, '−1'], ['-\\frac{\\sqrt3}{3}', -Math.sqrt(3) / 3, '−√3/3'], ['0', 0, '0'], ['\\frac{\\sqrt3}{3}', Math.sqrt(3) / 3, '√3/3'], ['1', 1, '1'], ['\\sqrt3', Math.sqrt(3), '√3']],
  };
  NICE_VALUES.cos = NICE_VALUES.sin;
  T.NICE_VALUES = NICE_VALUES;
  const pt = r => T.piTex(r);
  const plus = (t, per) => { const k = per === 2 ? '2k\\pi' : 'k\\pi'; return t === '0' ? k : (t[0] === '-' ? t + '+' + k : t + '+' + k); };

  /* zwraca {tex: rozwiązanie ogólne równania f(x)=a} */
  T.solveEq = function (fn, a) {
    if (fn !== 'tg' && Math.abs(a) > 1 + 1e-12) return { none: true, tex: 'x\\in\\varnothing\\ \\text{(brak rozwiązań, bo }|a|>1\\text{)}' };
    if (fn === 'sin') {
      if (T.eq(a, 0)) return { fam: [[0, PI]], tex: 'x=k\\pi,\\ k\\in\\mathbb{Z}' };
      if (T.eq(a, 1)) return { fam: [[PI / 2, 2 * PI]], tex: 'x=\\frac{\\pi}{2}+2k\\pi,\\ k\\in\\mathbb{Z}' };
      if (T.eq(a, -1)) return { fam: [[-PI / 2, 2 * PI]], tex: 'x=-\\frac{\\pi}{2}+2k\\pi,\\ k\\in\\mathbb{Z}' };
      const th = Math.asin(a);
      return { fam: [[th, 2 * PI], [PI - th, 2 * PI]], tex: 'x=' + plus(pt(th), 2) + '\\ \\text{lub}\\ x=' + plus(pt(PI - th), 2) + ',\\ k\\in\\mathbb{Z}' };
    }
    if (fn === 'cos') {
      if (T.eq(a, 0)) return { fam: [[PI / 2, PI]], tex: 'x=\\frac{\\pi}{2}+k\\pi,\\ k\\in\\mathbb{Z}' };
      if (T.eq(a, 1)) return { fam: [[0, 2 * PI]], tex: 'x=2k\\pi,\\ k\\in\\mathbb{Z}' };
      if (T.eq(a, -1)) return { fam: [[PI, 2 * PI]], tex: 'x=\\pi+2k\\pi,\\ k\\in\\mathbb{Z}' };
      const ph = Math.acos(a);
      return { fam: [[ph, 2 * PI], [-ph, 2 * PI]], tex: 'x=' + plus(pt(ph), 2) + '\\ \\text{lub}\\ x=' + plus(pt(-ph), 2) + ',\\ k\\in\\mathbb{Z}' };
    }
    const th = Math.atan(a);
    return { fam: [[th, PI]], tex: 'x=' + plus(pt(th), 1) + ',\\ k\\in\\mathbb{Z}' };
  };

  /* rozwiązania w [0, 2π) jako lista kątów */
  T.solveList = function (fn, a) {
    if (fn === 'sin') { if (Math.abs(a) > 1 + 1e-12) return []; const t = Math.asin(a); return [...new Set([T.mod(t, 2 * PI), T.mod(PI - t, 2 * PI)].map(x => Math.round(x * 1e9) / 1e9))]; }
    if (fn === 'cos') { if (Math.abs(a) > 1 + 1e-12) return []; const t = Math.acos(a); return [...new Set([T.mod(t, 2 * PI), T.mod(-t, 2 * PI)].map(x => Math.round(x * 1e9) / 1e9))]; }
    const t = Math.atan(a); return [T.mod(t, 2 * PI), T.mod(t + PI, 2 * PI)];
  };

  /* nierówność f(x) ∘ a  → {tex, arcs:[[from,to,fromClosed,toClosed]...] w radianach, all, none} */
  T.solveIneq = function (fn, op, a) {
    const gt = op === '>' || op === '>=', closed = op === '>=' || op === '<=';
    const bnd = (l, r, cl) => (cl ? '\\left\\langle' : '\\left(') + l + ',\\ ' + r + (cl ? '\\right\\rangle' : '\\right)');
    const out = { arcs: [], period: 2 * PI };
    const K = ',\\ k\\in\\mathbb{Z}';
    if (fn === 'sin' || fn === 'cos') {
      const sgn = fn === 'sin' ? 1 : 1;
      const top = a > 1 + 1e-12, bot = a < -1 - 1e-12;
      if (top || bot) { const all = (top && !gt) || (bot && gt); out.all = all; out.none = !all; out.tex = all ? 'x\\in\\mathbb{R}' : 'x\\in\\varnothing'; return out; }
      if (T.eq(a, 1)) {
        const at = fn === 'sin' ? 'x=\\frac{\\pi}{2}+2k\\pi' : 'x=2k\\pi', ex = fn === 'sin' ? '\\frac{\\pi}{2}+2k\\pi' : '2k\\pi', ang = fn === 'sin' ? PI / 2 : 0;
        if (gt && !closed) { out.none = true; out.tex = 'x\\in\\varnothing'; }
        else if (gt && closed) { out.points = [ang]; out.tex = at + K; }
        else if (!gt && closed) { out.all = true; out.tex = 'x\\in\\mathbb{R}'; }
        else { out.except = [ang]; out.tex = 'x\\neq ' + ex + K; }
        return out;
      }
      if (T.eq(a, -1)) {
        const at = fn === 'sin' ? 'x=-\\frac{\\pi}{2}+2k\\pi' : 'x=\\pi+2k\\pi', ex = fn === 'sin' ? '-\\frac{\\pi}{2}+2k\\pi' : '\\pi+2k\\pi', ang = fn === 'sin' ? -PI / 2 : PI;
        if (!gt && !closed) { out.none = true; out.tex = 'x\\in\\varnothing'; }
        else if (!gt && closed) { out.points = [ang]; out.tex = at + K; }
        else if (gt && closed) { out.all = true; out.tex = 'x\\in\\mathbb{R}'; }
        else { out.except = [ang]; out.tex = 'x\\neq ' + ex + K; }
        return out;
      }
      if (fn === 'sin') {
        const t = Math.asin(a);
        if (gt) { out.arcs.push([t, PI - t, closed, closed]); out.tex = 'x\\in' + bnd(plus(pt(t), 2), plus(pt(PI - t), 2), closed) + K; }
        else { out.arcs.push([PI - t, 2 * PI + t, closed, closed]); out.tex = 'x\\in' + bnd(plus(pt(PI - t), 2), plus(pt(2 * PI + t), 2), closed) + K; }
      } else {
        const p = Math.acos(a);
        if (gt) { out.arcs.push([-p, p, closed, closed]); out.tex = 'x\\in' + bnd(plus(pt(-p), 2), plus(pt(p), 2), closed) + K; }
        else { out.arcs.push([p, 2 * PI - p, closed, closed]); out.tex = 'x\\in' + bnd(plus(pt(p), 2), plus(pt(2 * PI - p), 2), closed) + K; }
      }
      out.closed = closed; return out;
    }
    const t = Math.atan(a);
    const l = gt ? t : -PI / 2, r = gt ? PI / 2 : t;
    out.arcs.push([l, r, gt && closed, !gt && closed], [l + PI, r + PI, gt && closed, !gt && closed]);
    out.tex = 'x\\in\\left' + (gt ? (closed ? '\\langle' : '(') : '(') + plus(pt(l), 1) + ',\\ ' + plus(pt(r), 1) + '\\right' + (gt ? ')' : (closed ? '\\rangle' : ')')) + K;
    out.closed = closed; out.tg = true; return out;
  };

  T.widgets.equation = function (host) {
    const st = { fn: 'sin', mode: 'eq', op: '>', idx: 5 };
    const view = T.h('div'); const out = T.h('div', { class: 'out-text' }); const read = T.h('div', { class: 'readout' });
    const sel = T.h('select', { 'aria-label': 'Wartość a' });
    const aVal = () => NICE_VALUES[st.fn][st.idx][1];

    const cvw = T.canvas(view, w => (w < 520 ? 1 : 0.6), function (ctx, W, H) {
      const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - (W < 520 ? 30 : 46), a = aVal();
      const X = x => cx + x * R, Y = y => cy - y * R;
      T.arrow(ctx, cx - R * 1.3, cy, cx + R * 1.4, cy, C.axis, 1.5); T.arrow(ctx, cx, cy + R * 1.3, cx, cy - R * 1.4, C.axis, 1.5);
      ctx.save(); ctx.strokeStyle = '#5ab0e6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * PI); ctx.stroke(); ctx.restore();
      let sol = null;
      if (st.mode === 'ineq') sol = T.solveIneq(st.fn, st.op, a);
      // prosta pomocnicza
      if (st.fn === 'sin') T.line(ctx, X(-1.3), Y(a), X(1.3), Y(a), C.sin, 2, [6, 5]);
      else if (st.fn === 'cos') T.line(ctx, X(a), Y(-1.3), X(a), Y(1.3), C.cos, 2, [6, 5]);
      else { T.line(ctx, X(1), Y(-1.3), X(1), Y(1.3), C.tg, 1.5, [5, 4]); T.line(ctx, X(-1.3), Y(-1.3 * a), X(1.3), Y(1.3 * a), C.tg, 2); T.dot(ctx, X(1), Y(a), 5, C.tg); }
      // łuki rozwiązań nierówności
      if (sol) {
        sol.arcs.forEach(([a1, a2]) => { ctx.save(); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 9; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(cx, cy, R, -a1, -a2, true); ctx.stroke(); ctx.restore(); });
        sol.arcs.forEach(([a1, a2, c1, c2]) => [[a1, c1], [a2, c2]].forEach(([t, cl]) => T.dot(ctx, X(Math.cos(t)), Y(Math.sin(t)), 6, cl ? '#ffd166' : '#0d1024', '#ffd166')));
        (sol.points || []).forEach(t => T.dot(ctx, X(Math.cos(t)), Y(Math.sin(t)), 7, '#ffd166', '#fff'));
        (sol.except || []).forEach(t => T.dot(ctx, X(Math.cos(t)), Y(Math.sin(t)), 7, '#0d1024', '#ffd166'));
      } else {
        T.solveList(st.fn, a).forEach(t => {
          const px = X(Math.cos(t)), py = Y(Math.sin(t)); T.line(ctx, cx, cy, px, py, 'rgba(255,255,255,.55)', 1.5);
          T.dot(ctx, px, py, 7, C.tg, '#0d1024');
          T.text(ctx, Math.round(T.deg(t) * 100) / 100 + '°', cx + (R + 28) * Math.cos(t), cy - (R + 20) * Math.sin(t), '#fff', 13);
        });
      }
    });

    function fillSel() {
      sel.innerHTML = '';
      NICE_VALUES[st.fn].forEach((v, i) => sel.appendChild(T.h('option', { value: i, text: v[2] })));
      st.idx = Math.min(st.idx, NICE_VALUES[st.fn].length - 1); sel.value = st.idx;
    }
    sel.addEventListener('change', () => { st.idx = +sel.value; update(); });
    const fnSeg = T.seg([{ v: 'sin', t: 'sin x = a' }, { v: 'cos', t: 'cos x = a' }, { v: 'tg', t: 'tg x = a' }], 'sin', v => { st.fn = v; st.idx = v === 'tg' ? 5 : 5; fillSel(); update(); });
    const modeSeg = T.seg([{ v: 'eq', t: 'równanie' }, { v: 'ineq', t: 'nierówność' }], 'eq', v => { st.mode = v; opSeg.el.style.display = v === 'ineq' ? '' : 'none'; update(); });
    const opSeg = T.seg([{ v: '>', t: '>' }, { v: '>=', t: '≥' }, { v: '<', t: '<' }, { v: '<=', t: '≤' }], '>', v => { st.op = v; update(); });
    opSeg.el.style.display = 'none';

    function update() {
      cvw.redraw(); read.innerHTML = '';
      const a = aVal(), fn = st.fn, ftex = FNTEX[fn];
      const aTex = NICE_VALUES[fn][st.idx][0];
      const sym = { '>': '>', '>=': '\\geq', '<': '<', '<=': '\\leq' }[st.op];
      if (st.mode === 'eq') {
        const r = T.solveEq(fn, a);
        T.math(out, ftex + 'x=' + aTex + '\\quad\\Longrightarrow\\quad ' + r.tex, true);
        const list = T.solveList(fn, a);
        read.appendChild(cellOf('tg', 'rozwiązania w [0, 2π)', list.length ? list.map(t => T.piTex(t)).join(',\\ ') : '\\text{brak}'));
      } else {
        const r = T.solveIneq(fn, st.op, a);
        T.math(out, ftex + 'x' + sym + aTex + '\\quad\\Longrightarrow\\quad ' + r.tex, true);
        read.appendChild(cellOf('tg', 'kolor żółty na okręgu', '\\text{punkty, dla których nierówność jest prawdziwa}'));
        read.appendChild(cellOf('hyp', 'końce przedziałów', r.closed ? '\\text{domknięte (znak }\\geq,\\ \\leq\\text{)}' : '\\text{otwarte (znak }>,\\ <\\text{)}'));
      }
    }
    const FNTEX = { sin: '\\sin ', cos: '\\cos ', tg: '\\operatorname{tg}\\,' };
    host.append(view, T.h('div', { style: 'display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin-top:12px' }, [fnSeg.el, modeSeg.el, opSeg.el]),
      T.h('div', { class: 'controls' }, [T.h('div', { class: 'ctrl' }, [T.h('label', null, [T.h('span', { text: 'wartość a' })]), sel])]), out, read,
      T.h('p', { class: 'wnote', text: 'Dla sin i cos „a” spoza przedziału [−1, 1] daje brak rozwiązań (równanie) albo zbiór pusty / wszystkie liczby (nierówność). Tangens przyjmuje każdą wartość.' }));
    fillSel(); update();
  };

  /* ======================================================================
     Kalkulator trójkąta: pole, twierdzenie cosinusów i sinusów
     ====================================================================== */
  T.triangleSolve = function (a, b, gamma) {
    const c = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(gamma));
    const alpha = Math.acos((b * b + c * c - a * a) / (2 * b * c)), beta = Math.acos((a * a + c * c - b * b) / (2 * a * c));
    return { c, alpha, beta, gamma, area: 0.5 * a * b * Math.sin(gamma), R: c / (2 * Math.sin(gamma)) };
  };
  T.widgets.solver = function (host) {
    const st = { mode: 'sks', a: 5, b: 7, g: 60, c: 6 };
    const view = T.h('div'); const controls = T.h('div', { class: 'controls' }); const read = T.h('div', { class: 'readout' }); const msg = T.h('div', { class: 'out-text' });
    function geom() {
      if (st.mode === 'sks') return T.triangleSolve(st.a, st.b, T.rad(st.g));
      const g = Math.acos((st.a * st.a + st.b * st.b - st.c * st.c) / (2 * st.a * st.b));
      if (!isFinite(g)) return null; return T.triangleSolve(st.a, st.b, g);
    }
    const cvw = T.canvas(view, w => (w < 520 ? 0.8 : 0.5), function (ctx, W, H) {
      const g = geom(); if (!g) { T.text(ctx, 'Z takich boków nie da się zbudować trójkąta', W / 2, H / 2, C.sin, 16); return; }
      const a = st.a, b = st.b, ga = g.gamma;
      // C w (0,0), A = (b,0), B = a(cosγ, sinγ)
      const pts = [[0, 0], [b, 0], [a * Math.cos(ga), a * Math.sin(ga)]];
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const minx = Math.min(...xs), maxx = Math.max(...xs), maxy = Math.max(...ys);
      const m = 50, s = Math.min((W - 2 * m) / (maxx - minx), (H - 2 * m - 10) / maxy);
      const sx = m + (W - 2 * m - (maxx - minx) * s) / 2, X = x => sx + (x - minx) * s, Y = y => H - m - y * s;
      const Cc = [X(0), Y(0)], A = [X(b), Y(0)], B = [X(pts[2][0]), Y(pts[2][1])];
      ctx.save(); ctx.fillStyle = 'rgba(70,110,200,.28)'; ctx.beginPath(); ctx.moveTo(...Cc); ctx.lineTo(...A); ctx.lineTo(...B); ctx.closePath(); ctx.fill(); ctx.restore();
      T.line(ctx, ...Cc, ...A, '#fff', 3); T.line(ctx, ...A, ...B, '#fff', 3); T.line(ctx, ...B, ...Cc, '#fff', 3);
      T.arcM(ctx, Cc[0], Cc[1], 26, 0, ga, C.alfa, 3);
      const aA = Math.atan2(-(B[1] - A[1]), B[0] - A[0]); T.arcM(ctx, A[0], A[1], 26, aA, PI, C.sin, 3);
      const aB1 = Math.atan2(-(Cc[1] - B[1]), Cc[0] - B[0]), aB2 = Math.atan2(-(A[1] - B[1]), A[0] - B[0]); T.arcM(ctx, B[0], B[1], 24, aB1, aB1 + T.mod(aB2 - aB1, 2 * PI), C.cos, 3);
      T.text(ctx, 'C', Cc[0] - 14, Cc[1] + 14, '#fff', 15); T.text(ctx, 'A', A[0] + 14, A[1] + 14, '#fff', 15); T.text(ctx, 'B', B[0], B[1] - 16, '#fff', 15);
      T.text(ctx, 'γ=' + T.fmt(T.deg(ga), 1) + '°', Cc[0] + 46, Cc[1] - 12, C.alfa, 13);
      T.text(ctx, 'α=' + T.fmt(T.deg(g.alpha), 1) + '°', A[0] - 48, A[1] - 12, C.sin, 13);
      T.text(ctx, 'β=' + T.fmt(T.deg(g.beta), 1) + '°', B[0] + (B[0] < (Cc[0] + A[0]) / 2 ? 44 : -44), B[1] + 24, C.cos, 13);
      T.text(ctx, 'b=' + T.fmt(b, 2), (Cc[0] + A[0]) / 2, Cc[1] + 24, '#fff', 14);
      T.text(ctx, 'a=' + T.fmt(a, 2), (Cc[0] + B[0]) / 2 - 24, (Cc[1] + B[1]) / 2 - 8, '#fff', 14);
      T.text(ctx, 'c=' + T.fmt(g.c, 2), (A[0] + B[0]) / 2 + 26, (A[1] + B[1]) / 2 - 6, '#fff', 14);
    });
    const modeSeg = T.seg([{ v: 'sks', t: 'Dane: a, b i kąt γ między nimi' }, { v: 'bbb', t: 'Dane: trzy boki a, b, c' }], 'sks', v => { st.mode = v; build(); update(); });
    function build() {
      controls.innerHTML = '';
      controls.appendChild(T.slider({ label: 'bok a', min: 2, max: 10, step: 0.5, value: st.a, show: v => T.fmt(v, 1), onInput: v => { st.a = v; update(); } }).el);
      controls.appendChild(T.slider({ label: 'bok b', min: 2, max: 10, step: 0.5, value: st.b, show: v => T.fmt(v, 1), onInput: v => { st.b = v; update(); } }).el);
      if (st.mode === 'sks') controls.appendChild(T.slider({ label: 'kąt γ (między a i b)', min: 10, max: 170, step: 5, value: st.g, show: v => v + '°', onInput: v => { st.g = v; update(); } }).el);
      else controls.appendChild(T.slider({ label: 'bok c', min: 1, max: 15, step: 0.5, value: st.c, show: v => T.fmt(v, 1), onInput: v => { st.c = v; update(); } }).el);
    }
    function update() {
      cvw.redraw(); read.innerHTML = ''; const g = geom();
      if (!g) { T.html(msg, 'Warunek istnienia trójkąta nie jest spełniony: każdy bok musi być krótszy niż suma dwóch pozostałych ($|a-b|<c<a+b$).'); return; }
      const f = x => T.tex(x, 3), a = st.a, b = st.b;
      read.appendChild(cellOf('hyp', 'tw. cosinusów: c² = a² + b² − 2ab·cosγ', 'c^2=' + f(a * a) + '+' + f(b * b) + '-2\\cdot' + f(a) + '\\cdot' + f(b) + '\\cdot' + f(Math.cos(g.gamma)) + '=' + f(g.c * g.c) + '\\Rightarrow c=' + f(g.c)));
      read.appendChild(cellOf('tg', 'pole: P = ½·a·b·sinγ', 'P=\\tfrac12\\cdot' + f(a) + '\\cdot' + f(b) + '\\cdot' + f(Math.sin(g.gamma)) + '=' + f(g.area)));
      read.appendChild(cellOf('ok', 'tw. sinusów: a/sinα = b/sinβ = c/sinγ = 2R', '\\frac{a}{\\sin\\alpha}=' + f(a / Math.sin(g.alpha)) + ',\\ \\frac{b}{\\sin\\beta}=' + f(b / Math.sin(g.beta)) + ',\\ \\frac{c}{\\sin\\gamma}=' + f(g.c / Math.sin(g.gamma))));
      read.appendChild(cellOf('ok', 'promień okręgu opisanego', 'R=\\frac{c}{2\\sin\\gamma}=' + f(g.R)));
      const mx = Math.max(g.alpha, g.beta, g.gamma), eps = 1e-9, sq = (x, y, z) => x * x + y * y - z * z;
      const typ = Math.abs(mx - PI / 2) < 1e-6 ? 'prostokątny' : mx > PI / 2 ? 'rozwartokątny' : 'ostrokątny';
      T.html(msg, 'Rodzaj trójkąta: <b>' + typ + '</b> (największy kąt: ' + T.fmt(T.deg(mx), 1) + '°). Suma kątów: ' + T.fmt(T.deg(g.alpha + g.beta + g.gamma), 1) + '°.');
    }
    host.append(view, T.h('div', { style: 'margin-top:12px' }, [modeSeg.el]), controls, read, msg,
      T.h('p', { class: 'wnote', text: 'Pole i twierdzenie cosinusów są w wymaganiach na poziomie podstawowym, twierdzenie sinusów i promień okręgu opisanego: na rozszerzonym.' }));
    build(); update();
  };
})();
