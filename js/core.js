/* Wspólne narzędzia: matematyka, formatowanie, KaTeX, canvas, suwaki. */
(function (root) {
  'use strict';
  const T = root.T = root.T || {};
  const PI = Math.PI;

  T.COL = { sin: '#ff6b6b', cos: '#4ecdc4', tg: '#ffd166', ctg: '#c77dff', alfa: '#ffa94d', hyp: '#74c0fc',
            grid: '#2a3260', axis: '#8791bd', text: '#e8ebf7', muted: '#a4abc9', bg: '#0d1024', ok: '#51cf66' };

  T.rad = d => d * PI / 180;
  T.deg = r => r * 180 / PI;
  T.tan = x => Math.tan(x);
  T.cot = x => Math.cos(x) / Math.sin(x);
  T.eq = (a, b, eps) => Math.abs(a - b) < (eps || 1e-9);
  T.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  T.mod = (x, m) => ((x % m) + m) % m;
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  T.gcd = gcd;

  /* liczba po polsku: przecinek dziesiętny, bez zbędnych zer */
  T.fmt = function (x, n) {
    if (!isFinite(x)) return '—';
    n = n == null ? 3 : n;
    let s = (Math.abs(x) < 0.5 * Math.pow(10, -n) ? 0 : x).toFixed(n);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s.replace('.', ',');
  };
  /* wersja do wnętrza TeX-a: {,} zamiast , */
  T.tex = function (x, n) { return T.fmt(x, n).replace(',', '{,}').replace('-', '-'); };

  /* ułamek p/q (q z listy) rozpoznany dla x */
  T.fracOf = function (x, dens) {
    dens = dens || [1, 2, 3, 4, 6, 12];
    for (const q of dens) {
      const p = Math.round(x * q);
      if (Math.abs(x - p / q) < 1e-9) { const g = gcd(p, q) || 1; return [p / g, q / g]; }
    }
    return null;
  };
  /* kąt w radianach jako TeX: wielokrotność π, jeśli się da */
  T.piTex = function (r, digits) {
    const f = T.fracOf(r / PI, [1, 2, 3, 4, 6, 12, 5, 8, 9, 10]);
    if (!f) return T.tex(r, digits == null ? 3 : digits);
    const [p, q] = f;
    if (p === 0) return '0';
    const sgn = p < 0 ? '-' : '', ap = Math.abs(p);
    const num = ap === 1 ? '\\pi' : ap + '\\pi';
    return q === 1 ? sgn + num : sgn + '\\frac{' + num + '}{' + q + '}';
  };

  /* wartości „ładne” – dokładny zapis TeX, jeśli wartość jest znana */
  const NICE = [
    [0, '0'], [0.5, '\\tfrac12'], [Math.SQRT2 / 2, '\\tfrac{\\sqrt2}{2}'], [Math.sqrt(3) / 2, '\\tfrac{\\sqrt3}{2}'],
    [1, '1'], [Math.sqrt(3) / 3, '\\tfrac{\\sqrt3}{3}'], [Math.sqrt(3), '\\sqrt3'], [Math.SQRT2, '\\sqrt2'], [2, '2']
  ];
  T.nice = function (x) {
    for (const [v, s] of NICE) {
      if (Math.abs(Math.abs(x) - v) < 1e-9) return (x < -1e-12 ? '-' : '') + s;
    }
    return null;
  };
  T.val = (x, n) => T.nice(x) || T.tex(x, n == null ? 3 : n);

  /* ---------- KaTeX ---------- */
  const macros = { '\\tg': '\\operatorname{tg}', '\\ctg': '\\operatorname{ctg}', '\\R': '\\mathbb{R}', '\\Z': '\\mathbb{Z}' };
  T.macros = macros;
  T.math = function (el, tex, display) {
    if (!el) return;
    if (root.katex) {
      try { root.katex.render(tex, el, { throwOnError: false, displayMode: !!display, macros: Object.assign({}, macros) }); return; }
      catch (e) { /* spadnij do tekstu */ }
    }
    el.textContent = tex;
  };
  /* ustaw innerHTML i wyrenderuj $...$ w środku */
  T.html = function (el, html) {
    el.innerHTML = html;
    T.renderIn(el);
  };
  T.renderIn = function (el) {
    if (root.renderMathInElement) {
      root.renderMathInElement(el, {
        delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
        throwOnError: false, macros: Object.assign({}, macros)
      });
    }
  };

  /* ---------- DOM ---------- */
  T.h = function (tag, attrs, children) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === 'class') el.className = attrs[k];
      else if (k === 'html') el.innerHTML = attrs[k];
      else if (k === 'text') el.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else el.setAttribute(k, attrs[k]);
    }
    (children || []).forEach(c => c && el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
    return el;
  };

  let uid = 0;
  /* suwak z etykietą i wartością */
  T.slider = function (o) {
    const id = 'sl' + (++uid);
    const out = T.h('output', { for: id });
    const input = T.h('input', { type: 'range', id, min: o.min, max: o.max, step: o.step || 1, value: o.value });
    const wrap = T.h('div', { class: 'ctrl' }, [T.h('label', { for: id }, [T.h('span', { html: o.label }), out]), input]);
    const api = {
      el: wrap, input,
      get: () => parseFloat(input.value),
      set(v) { input.value = v; show(); },
    };
    function show() { const v = parseFloat(input.value); if (o.show) { if (o.showHtml) out.innerHTML = o.show(v); else out.textContent = o.show(v); } else out.textContent = T.fmt(v, 2); }
    input.addEventListener('input', () => { show(); o.onInput && o.onInput(parseFloat(input.value)); });
    show();
    T.renderIn(wrap);
    return api;
  };

  /* przyciski wyboru (segmented) */
  T.seg = function (items, value, onChange) {
    const box = T.h('div', { class: 'seg', role: 'group' });
    let cur = value;
    const btns = items.map(it => {
      const b = T.h('button', { type: 'button', 'aria-pressed': String(it.v === cur), html: it.t });
      b.addEventListener('click', () => { cur = it.v; btns.forEach((x, i) => x.setAttribute('aria-pressed', String(items[i].v === cur))); onChange(cur); });
      box.appendChild(b); return b;
    });
    T.renderIn(box);
    return { el: box, get: () => cur, set(v) { cur = v; btns.forEach((x, i) => x.setAttribute('aria-pressed', String(items[i].v === cur))); } };
  };

  /* ---------- canvas ---------- */
  /* Zwraca {ctx, W, H, redraw}. Rysujemy w pikselach CSS; skalowanie DPR robione tu. */
  T.canvas = function (host, aspect, draw) {
    const cv = T.h('canvas', { role: 'img' });
    host.appendChild(cv);
    const ctx = cv.getContext('2d');
    const api = { cv, ctx, W: 0, H: 0 };
    function size() {
      const w = Math.max(220, Math.floor(host.clientWidth || cv.parentElement.clientWidth || 600));
      const a = typeof aspect === 'function' ? aspect(w) : aspect;
      const h = Math.round(w * a);
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      api.W = w; api.H = h;
    }
    api.redraw = function () {
      size();
      ctx.clearRect(0, 0, api.W, api.H);
      draw(ctx, api.W, api.H);
    };
    if (root.ResizeObserver) {
      let last = 0;
      new ResizeObserver(() => { const w = host.clientWidth; if (Math.abs(w - last) > 1) { last = w; api.redraw(); } }).observe(host);
    } else window.addEventListener('resize', api.redraw);
    api.redraw();
    return api;
  };

  /* przeciąganie wskaźnikiem (mysz + dotyk); cb(x, y) w pikselach CSS */
  T.drag = function (cv, cb) {
    let on = false;
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (cv.clientWidth / r.width), (e.clientY - r.top) * (cv.clientHeight / r.height)]; };
    cv.addEventListener('pointerdown', e => { on = true; cv.setPointerCapture(e.pointerId); const p = pos(e); cb(p[0], p[1]); e.preventDefault(); });
    cv.addEventListener('pointermove', e => { if (on) { const p = pos(e); cb(p[0], p[1]); } });
    const off = () => { on = false; };
    cv.addEventListener('pointerup', off); cv.addEventListener('pointercancel', off);
  };

  /* narzędzia rysunkowe */
  T.line = function (ctx, x1, y1, x2, y2, col, w, dash) {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w || 2; ctx.setLineDash(dash || []); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
  };
  T.dot = function (ctx, x, y, r, col, ring) {
    ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * PI); ctx.fill();
    if (ring) { ctx.strokeStyle = ring; ctx.lineWidth = 2; ctx.stroke(); } ctx.restore();
  };
  T.text = function (ctx, s, x, y, col, size, align, weight) {
    ctx.save(); ctx.fillStyle = col || T.COL.text; ctx.font = (weight || '600') + ' ' + (size || 14) + 'px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); ctx.restore();
  };
  T.arrow = function (ctx, x1, y1, x2, y2, col, w) {
    T.line(ctx, x1, y1, x2, y2, col, w);
    const a = Math.atan2(y2 - y1, x2 - x1), s = 8;
    ctx.save(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - s * Math.cos(a - 0.4), y2 - s * Math.sin(a - 0.4));
    ctx.lineTo(x2 - s * Math.cos(a + 0.4), y2 - s * Math.sin(a + 0.4)); ctx.closePath(); ctx.fill(); ctx.restore();
  };
  /* łuk matematyczny (kąty rosną przeciwnie do ruchu wskazówek; oś y w górę) */
  T.arcM = function (ctx, cx, cy, r, a1, a2, col, w) {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w || 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r, -a1, -a2, true); ctx.stroke(); ctx.restore();
  };

  /* sprawdzenie, czy dotyk/ekran jest wąski */
  T.narrow = () => window.innerWidth < 560;
})(typeof window !== 'undefined' ? window : globalThis);
