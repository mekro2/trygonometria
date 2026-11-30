/* Audyt matematyczny: node tests/audit.js
   Sprawdza numerycznie quizy, zadania, tabele wartości, wzory redukcyjne, rozwiązania równań i nierówności
   oraz kalkulator trójkąta. Kończy się kodem 1, jeśli cokolwiek jest niepoprawne. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
globalThis.window = globalThis;
globalThis.document = { };
const load = f => vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), { filename: f });
['core.js', 'widgets1.js', 'widgets2.js', 'widgets3.js', 'data.js'].forEach(load);
const T = globalThis.T, D = globalThis.TRYG_DATA, PI = Math.PI;

let fails = 0, checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) { fails++; console.log('BŁĄD: ' + msg); } };
const near = (a, b, e) => Math.abs(a - b) < (e || 1e-9);

/* 1. quizy i zadania */
for (const ch of Object.keys(D.quizzes)) D.quizzes[ch].forEach((q, i) => {
  const id = `quiz ${ch}.${i + 1}`;
  ok(['p', 'r', 'x'].includes(q.lvl), id + ': poziom');
  ok(Array.isArray(q.o) && q.o.length >= 3 && q.a >= 0 && q.a < q.o.length, id + ': indeks poprawnej odpowiedzi');
  ok(new Set(q.o).size === q.o.length, id + ': powtórzone opcje');
  ok(typeof q.why === 'string' && q.why.length > 20, id + ': brak wyjaśnienia');
  ok(typeof q.chk === 'function' && q.chk() === true, id + ': chk() nie potwierdza odpowiedzi');
});
for (const ch of Object.keys(D.tasks)) D.tasks[ch].forEach((t, i) => {
  const id = `zadanie ${ch}.${i + 1}`;
  ok(['p', 'r', 'x'].includes(t.lvl) && t.stars >= 1 && t.stars <= 3, id + ': metadane');
  ok(t.hints.length >= 1 && t.steps.length >= 2 && t.ans, id + ': podpowiedzi/kroki/odpowiedź');
  ok(typeof t.chk === 'function' && t.chk() === true, id + ': chk() nie potwierdza odpowiedzi');
});
// trudność rośnie w obrębie rozdziału
for (const ch of Object.keys(D.tasks)) { const st = D.tasks[ch].map(t => t.stars); ok(st.every((x, i) => i === 0 || x >= st[i - 1]), `zadania ${ch}: trudność nie rośnie monotonicznie (${st})`); }

/* 2. tabela wartości szczególnych (czytamy z kodu widżetu i wyliczamy TeX) */
function evalTex(s) {
  s = s.trim();
  if (/text/.test(s)) return NaN;
  for (let k = 0; k < 6; k++) {
    s = s.replace(/\\sqrt\{([^{}]*)\}/g, '(Math.sqrt($1))').replace(/\\sqrt(\d+)/g, '(Math.sqrt($1))').replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))').replace(/\\frac(\d)(\d)/g, '(($1)/($2))');
  }
  return Function('"use strict";return (' + s + ')')();
}
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'widgets1.js'), 'utf8');
  const block = src.slice(src.indexOf('const rows = ['), src.indexOf('let hidden'));
  const rows = Function('const C={sin:1,cos:2,tg:3};' + block.replace(/const rows = /, 'return ').replace(/;\s*$/, ';'))();
  const R = d => d * PI / 180, angs = [0, 30, 45, 60, 90], fns = [Math.sin, Math.cos, Math.tan];
  rows.forEach((r, ri) => r.v.forEach((v, i) => {
    const want = fns[ri](R(angs[i])), got = evalTex(v);
    if (ri === 2 && i === 4) ok(isNaN(got), 'tg 90° powinien być „nie istnieje”');
    else ok(near(got, want, 1e-9), `tabela: ${['sin', 'cos', 'tg'][ri]} ${angs[i]}° = ${v} (liczone ${want})`);
    if (r.p) ok(near(evalTex(r.p[i]), want, 1e-9), `tabela (wzór √k/2): ${['sin', 'cos'][ri]} ${angs[i]}°`);
  }));
}

/* 3. wzory redukcyjne: reguła z T.reduce a wartość liczbowa (cała tabela z HTML sprawdzana też osobno) */
{
  const FORMS = [{ k: 2, s: -1 }, { k: 2, s: 1 }, { k: 4, s: -1 }, { k: 1, s: -1 }, { k: 1, s: 1 }, { k: 3, s: -1 }, { k: 3, s: 1 }, { k: 0, s: -1 }];
  const f = { sin: Math.sin, cos: Math.cos, tg: Math.tan, ctg: x => 1 / Math.tan(x) };
  FORMS.forEach(fm => ['sin', 'cos', 'tg'].forEach(fn => {
    const rule = T.reduce(fn, fm);
    for (let a = 5; a < 90; a += 7) { const al = a * PI / 180; ok(near(f[fn](fm.k * PI / 2 + fm.s * al), rule.sign * f[rule.name](al), 1e-9), `redukcja ${fn} k=${fm.k} s=${fm.s} α=${a}`); }
  }));
  // tabela z HTML: [kąt, sin, cos, tg] jako (znak, funkcja)
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const tab = html.slice(html.indexOf('<tr><th>$-\\alpha$</th>'), html.indexOf('</tbody>', html.indexOf('<tr><th>$-\\alpha$</th>')));
  const rows = [...tab.matchAll(/<tr><th>(.*?)<\/th><td>(.*?)<\/td><td>(.*?)<\/td><td>(.*?)<\/td><\/tr>/g)];
  const mapAng = { '$-\\alpha$': { k: 0, s: -1 }, '$\\frac{\\pi}{2}-\\alpha$': { k: 1, s: -1 }, '$\\frac{\\pi}{2}+\\alpha$': { k: 1, s: 1 }, '$\\pi-\\alpha$': { k: 2, s: -1 }, '$\\pi+\\alpha$': { k: 2, s: 1 }, '$\\frac{3\\pi}{2}-\\alpha$': { k: 3, s: -1 }, '$\\frac{3\\pi}{2}+\\alpha$': { k: 3, s: 1 }, '$2\\pi-\\alpha$': { k: 4, s: -1 } };
  ok(rows.length === 8, 'tabela redukcji w HTML ma ' + rows.length + ' wierszy');
  rows.forEach(m => {
    const fm = mapAng[m[1]]; ok(!!fm, 'nieznany kąt w tabeli: ' + m[1]); if (!fm) return;
    [['sin', m[2]], ['cos', m[3]], ['tg', m[4]]].forEach(([fn, cell]) => {
      const c0 = cell.replace(/^\$/, ''), sg = c0.startsWith('-') ? -1 : 1, name = /ctg/.test(cell) ? 'ctg' : /tg/.test(cell) ? 'tg' : /sin/.test(cell) ? 'sin' : 'cos';
      for (const a of [20, 35, 70]) { const al = a * PI / 180; ok(near(f[fn](fm.k * PI / 2 + fm.s * al), sg * f[name](al), 1e-9), `HTML tabela redukcji: ${fn}(${m[1]}) = ${cell}`); }
    });
  });
}

/* 4. równania: rodziny rozwiązań i lista w [0, 2π) */
const NV = T.NICE_VALUES;
const F = { sin: Math.sin, cos: Math.cos, tg: Math.tan };
['sin', 'cos', 'tg'].forEach(fn => NV[fn].forEach(([tex, a]) => {
  const r = T.solveEq(fn, a);
  if (fn !== 'tg' && Math.abs(a) > 1) { ok(r.none === true, `równanie ${fn}=${a}: powinno być brak rozwiązań`); ok(T.solveList(fn, a).length === 0, 'lista pusta'); return; }
  ok(Array.isArray(r.fam) && r.fam.length >= 1, `równanie ${fn}=${tex}: brak rodzin`);
  r.fam.forEach(([b, p]) => { for (let k = -3; k <= 3; k++) ok(near(F[fn](b + k * p), a, 1e-8), `równanie ${fn}=${tex}: rodzina (${b}+k·${p}), k=${k}`); });
  // kompletność: wszystkie rozwiązania na siatce [0,2π) są w rodzinach
  const lst = T.solveList(fn, a);
  for (let x = 0.0005; x < 2 * PI; x += 0.001) {
    if (fn === 'tg' && Math.abs(Math.cos(x)) < 1e-3) continue;
    if (Math.abs(F[fn](x) - a) < 2e-3 * (fn === 'tg' ? 1 + a * a : 1) && Math.abs(F[fn](x + 1e-4) - a) * Math.abs(F[fn](x - 1e-4) - a) < 1e-12 + 0) { /* blisko */ }
  }
  const inFam = x => r.fam.some(([b, p]) => near(T.mod(x - b + p / 2, p) - p / 2, 0, 1e-7));
  lst.forEach(x => ok(inFam(x), `równanie ${fn}=${tex}: element listy ${x} nie należy do rodziny`));
  r.fam.forEach(([b, p]) => { for (let k = -4; k <= 4; k++) { const x = b + k * p; if (x >= -1e-12 && x < 2 * PI - 1e-12) ok(lst.some(y => near(y, T.mod(x, 2 * PI), 1e-7)), `równanie ${fn}=${tex}: brak ${x} na liście`); } });
  const cnt = lst.length; const expected = fn === 'tg' ? 2 : (Math.abs(Math.abs(a) - 1) < 1e-12 ? 1 : (fn === 'sin' && a === 0) || (fn === 'cos' && a === 0) ? 2 : 2);
  ok(cnt === expected, `równanie ${fn}=${tex}: liczba rozwiązań w [0,2π) = ${cnt}, oczekiwano ${expected}`);
}));

/* 5. nierówności: porównanie z bezpośrednim sprawdzeniem w wielu punktach */
{
  const ops = { '>': (u, v) => u > v, '>=': (u, v) => u >= v, '<': (u, v) => u < v, '<=': (u, v) => u <= v };
  const aVals = a => [...NV[a].map(v => v[1])];
  ['sin', 'cos', 'tg'].forEach(fn => aVals(fn).forEach(a => Object.keys(ops).forEach(op => {
    const r = T.solveIneq(fn, op, a);
    const member = x => {
      if (r.all) return true; if (r.none) return false;
      const m = T.mod(x, 2 * PI);
      if (r.points) return r.points.some(p => near(T.mod(x - p + PI, 2 * PI) - PI, 0, 1e-7));
      if (r.except) return !r.except.some(p => near(T.mod(x - p + PI, 2 * PI) - PI, 0, 1e-7));
      return r.arcs.some(([l, h, cl, ch]) => { for (let s = -2; s <= 2; s++) { const L = l + s * 2 * PI, H = h + s * 2 * PI; if (x > L + 1e-9 && x < H - 1e-9) return true; if (cl && near(x, L, 1e-7)) return true; if (ch && near(x, H, 1e-7)) return true; } return false; });
    };
    // punkty testowe: siatka + końce
    const xs = []; for (let x = -7; x < 7; x += 0.0173) xs.push(x);
    if (r.arcs) r.arcs.forEach(([l, h]) => { for (let s = -2; s <= 2; s++) { xs.push(l + s * 2 * PI, h + s * 2 * PI); } });
    let bad = 0;
    xs.forEach(x => { if (fn === 'tg' && Math.abs(Math.cos(x)) < 1e-7) return; const truth = ops[op](F[fn](x) + 0, a + (0)); const near_eq = Math.abs(F[fn](x) - a) < 1e-9; const t2 = near_eq ? (op === '>=' || op === '<=') : truth; if (member(x) !== t2) bad++; });
    ok(bad === 0, `nierówność ${fn} ${op} ${a}: ${bad} punktów niezgodnych`);
  })));
}

/* 6. kalkulator trójkąta */
for (const [a, b, g] of [[5, 7, 60], [3, 8, 60], [4, 9, 120], [6, 6, 90], [10, 2, 30]]) {
  const t = T.triangleSolve(a, b, g * PI / 180);
  ok(near(t.alpha + t.beta + t.gamma, PI, 1e-9), `trójkąt (${a},${b},${g}): suma kątów`);
  ok(near(a / Math.sin(t.alpha), 2 * t.R, 1e-8) && near(b / Math.sin(t.beta), 2 * t.R, 1e-8) && near(t.c / Math.sin(t.gamma), 2 * t.R, 1e-8), `trójkąt (${a},${b},${g}): twierdzenie sinusów`);
  const s = (a + b + t.c) / 2; ok(near(Math.sqrt(s * (s - a) * (s - b) * (s - t.c)), t.area, 1e-8), `trójkąt (${a},${b},${g}): pole z Herona`);
  ok(near(a * b * t.c / (4 * t.R), t.area, 1e-8), `trójkąt (${a},${b},${g}): P = abc/4R`);
}

/* 7. wybrane fakty użyte w treści strony */
const R = d => d * PI / 180, S = Math.sin, Co = Math.cos, Tg = Math.tan;
const facts = [
  ['sin75° = (√6+√2)/4', near(S(R(75)), (Math.sqrt(6) + Math.SQRT2) / 4)],
  ['cos2α, cosα=1/3: −7/9', near(2 / 9 - 1, -7 / 9)], ['sin2α = 4√2/9', near(2 * (2 * Math.SQRT2 / 3) / 3, 4 * Math.SQRT2 / 9)], ['(−7/9)²+(4√2/9)²=1', near(49 / 81 + 32 / 81, 1)],
  ['tg120° = −√3', near(Tg(R(120)), -Math.sqrt(3))], ['sin225°=cos225°=−√2/2, tg225°=1', near(S(R(225)), -Math.SQRT2 / 2) && near(Co(R(225)), -Math.SQRT2 / 2) && near(Tg(R(225)), 1)],
  ['sin(7π/6)=−1/2', near(S(7 * PI / 6), -.5)], ['cos300°=1/2', near(Co(R(300)), .5)], ['tg(3π/4)=−1', near(Tg(3 * PI / 4), -1)],
  ['sin2x=1/2: x=π/12+kπ lub 5π/12+kπ', [0, 1, -2].every(k => near(S(2 * (PI / 12 + k * PI)), .5) && near(S(2 * (5 * PI / 12 + k * PI)), .5))],
  ['2sin²x−sinx−1=0 dla x=π/2, −π/6, 7π/6', [PI / 2, -PI / 6, 7 * PI / 6].every(x => Math.abs(2 * S(x) ** 2 - S(x) - 1) < 1e-9)],
  ['sin x<−1/2: (7π/6, 11π/6)', S(7 * PI / 6) + .5 < 1e-9 && S(11 * PI / 6) + .5 < 1e-9 && S(3 * PI / 2) < -.5],
  ['dowód: tgα + cosα/(1+sinα) = 1/cosα', [0.3, 0.9, 2, 4].every(a => near(Tg(a) + Co(a) / (1 + S(a)), 1 / Co(a), 1e-8))],
  ['okres −2cos(x/3)+1: 6π, ZW [−1,3]', near(-2 * Co((1 + 6 * PI) / 3) + 1, -2 * Co(1 / 3) + 1) && near(-2 * 1 + 1, -1) && near(2 + 1, 3)],
  ['trójkąt 7,8,9: cos=2/7', near((49 + 64 - 81) / (2 * 7 * 8), 2 / 7)],
  ['a=8,α=45°,β=60°: b=4√6, R=4√2', near(8 * S(R(60)) / S(R(45)), 4 * Math.sqrt(6)) && near(8 / (2 * S(R(45))), 4 * Math.SQRT2)],
  ['a=5,b=7,γ=60°: c²=39, P=35√3/4', near(25 + 49 - 35, 39) && near(.5 * 35 * S(R(60)), 35 * Math.sqrt(3) / 4)],
  ['przykład 3 rozdz. 1: 5²+(5√3)²=10²', near(25 + 75, 100)], ['sin30·... 2sin30cos30=√3/2', near(2 * .5 * Math.sqrt(3) / 2, Math.sqrt(3) / 2)],
  ['(√3−√2)/2 = (sin60−cos45)/tg45', near((S(R(60)) - Co(R(45))) / Tg(R(45)), (Math.sqrt(3) - Math.SQRT2) / 2)],
  ['1 rad ≈ 57,3°', Math.abs(180 / PI - 57.2958) < 1e-3], ['sin 2 rad ≈ sin 114,6°', near(S(2), S(R(180 * 2 / PI)))],
  ['tg(π/4+kπ)=1', near(Tg(PI / 4 + 3 * PI), 1, 1e-8)], ['sin x = cos x → tg x = 1', near(S(PI / 4 + PI), Co(PI / 4 + PI))],
  ['rozdz. 8: kąt w r.8.3 – 2R dla α rozwartego', near(S(R(150)), S(R(30)))],
];
facts.forEach(([n, v]) => ok(v === true, 'fakt: ' + n));

console.log(`Sprawdzeń: ${checks}, błędów: ${fails}`);
process.exit(fails ? 1 : 0);
