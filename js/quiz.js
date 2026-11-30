/* Quizy, zadania krok po kroku, fiszki, ściągawka, test końcowy. */
(function () {
  'use strict';
  const T = window.T, D = window.TRYG_DATA;
  const LVL = { p: ['PODSTAWA', 'lvl-p'], r: ['ROZSZERZENIE', 'lvl-r'], x: ['UZUPEŁNIENIE', 'lvl-x'] };
  const badge = l => T.h('span', { class: 'lvl ' + LVL[l][1], text: LVL[l][0], title: l === 'x' ? 'Poza wymaganiami CKE dla matury, ale pomocne w nauce' : '' });
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  T.levelOk = function (l) { const f = document.body.dataset.filter; return f === 'all' || (f === 'p' && l === 'p') || (f === 'r' && l !== 'p'); };

  T.store = {
    get(k, d) { try { const v = localStorage.getItem('tryg.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('tryg.' + k, JSON.stringify(v)); } catch (e) { /* tryb prywatny */ } },
  };

  /* ---------- jedno pytanie ---------- */
  function questionEl(item, idx, onAnswer) {
    const order = shuffle(item.o.map((_, i) => i));
    const box = T.h('div', { class: 'q', 'data-level': item.lvl });
    const qt = T.h('div', { class: 'qt' }, [T.h('span', { html: '<b>' + (idx + 1) + '.</b> ' + item.q }), badge(item.lvl)]);
    const opts = T.h('div', { class: 'opts', role: 'group' });
    const why = T.h('div', { class: 'why', style: 'display:none' });
    let done = false;
    order.forEach(oi => {
      const b = T.h('button', { type: 'button', class: 'opt', html: item.o[oi] });
      b.addEventListener('click', () => {
        if (done) return; done = true;
        const ok = oi === item.a;
        [...opts.children].forEach((x, k) => { x.disabled = true; if (order[k] === item.a) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        why.style.display = ''; why.innerHTML = (ok ? '<b>Dobrze!</b> ' : '<b>Jeszcze nie.</b> ') + item.why; T.renderIn(why);
        onAnswer(ok);
      });
      opts.appendChild(b);
    });
    box.append(qt, opts, why);
    T.renderIn(box);
    return box;
  }

  /* ---------- quiz rozdziału ---------- */
  T.quiz = function (host) {
    const ch = host.dataset.chapter, items = D.quizzes[ch] || [];
    function build() {
      host.innerHTML = '';
      let ans = 0, ok = 0;
      const foot = T.h('div', { class: 'quiz-foot' }), score = T.h('span', { class: 'score' });
      const redo = T.h('button', { class: 'btn small', type: 'button', text: 'Rozwiąż od nowa', onclick: build });
      const visible = () => items.filter(i => T.levelOk(i.lvl)).length;
      const upd = () => {
        const tot = visible();
        score.textContent = 'Odpowiedzi: ' + ans + ' z ' + tot + ', poprawne: ' + ok;
        if (ans >= tot) { T.store.set('quiz.' + ch, { ok, tot }); document.dispatchEvent(new CustomEvent('tryg-progress')); }
      };
      items.forEach((it, i) => host.appendChild(questionEl(it, i, good => { ans++; if (good) ok++; upd(); })));
      foot.append(score, redo); host.appendChild(foot); upd();
    }
    build();
  };

  /* ---------- zadania ---------- */
  T.tasks = function (host) {
    const ch = host.dataset.chapter, items = D.tasks[ch] || [];
    items.forEach((it, i) => {
      const box = T.h('div', { class: 'task', 'data-level': it.lvl });
      const head = T.h('div', { class: 'th' }, [T.h('b', { text: 'Zadanie ' + ch + '.' + (i + 1) }), T.h('span', { class: 'stars', title: 'poziom trudności', text: '★'.repeat(it.stars) + '☆'.repeat(3 - it.stars) }), badge(it.lvl)]);
      const tx = T.h('div', { class: 'tx', html: it.q });
      const rev = T.h('div', { class: 'reveal', 'aria-live': 'polite' });
      let h = 0, s = 0, finished = false;
      const bHint = T.h('button', { class: 'btn small', type: 'button', text: it.hints.length > 1 ? 'Podpowiedź (1/' + it.hints.length + ')' : 'Podpowiedź' });
      const bStep = T.h('button', { class: 'btn small', type: 'button', text: 'Rozwiązanie krok po kroku (1/' + it.steps.length + ')' });
      const bAns = T.h('button', { class: 'btn small', type: 'button', text: 'Sama odpowiedź' });
      const add = (cls, html, label) => { const d = T.h('div', { class: cls, html: (label ? '<b>' + label + '</b> ' : '') + html }); rev.appendChild(d); T.renderIn(d); };
      const showAns = () => { if (finished) return; finished = true; add('final', it.ans, 'Odpowiedź:'); [bHint, bStep, bAns].forEach(b => b.disabled = true); };
      bHint.addEventListener('click', () => { add('hint', it.hints[h], 'Podpowiedź:'); h++; if (h >= it.hints.length) bHint.disabled = true; else bHint.textContent = 'Kolejna podpowiedź (' + (h + 1) + '/' + it.hints.length + ')'; });
      bStep.addEventListener('click', () => { add('step', it.steps[s], 'Krok ' + (s + 1) + '.'); s++; if (s >= it.steps.length) showAns(); else bStep.textContent = 'Następny krok (' + (s + 1) + '/' + it.steps.length + ')'; });
      bAns.addEventListener('click', showAns);
      box.append(head, tx, T.h('div', { class: 'acts' }, [bHint, bStep, bAns]), rev);
      host.appendChild(box); T.renderIn(tx);
    });
  };

  /* ---------- fiszki ---------- */
  T.flashcards = function (host) {
    let deck = [], pos = 0, shown = false, known = 0;
    const face = T.h('div', { class: 'face', role: 'button', tabindex: '0', 'aria-label': 'Karta. Kliknij, aby odwrócić' });
    const info = T.h('div', { class: 'wnote' });
    const bKnow = T.h('button', { class: 'btn small', type: 'button', text: 'Znam' });
    const bAgain = T.h('button', { class: 'btn small', type: 'button', text: 'Powtórz później' });
    const bShuf = T.h('button', { class: 'btn small', type: 'button', text: 'Przetasuj talię' });
    function makeDeck() { deck = shuffle(D.flash.filter(c => T.levelOk(c.lvl))); pos = 0; known = 0; draw(); }
    function draw() {
      if (pos >= deck.length) { face.innerHTML = '<div><b>Koniec talii!</b><br>Znasz ' + known + ' z ' + deck.length + ' kart.</div>'; info.textContent = ''; return; }
      const c = deck[pos]; shown = false; face.classList.remove('back');
      face.innerHTML = '<div><span class="lvl ' + LVL[c.lvl][1] + '">' + LVL[c.lvl][0] + '</span><p style="margin:10px 0 0">' + c.q + '</p><p class="wnote">(kliknij, aby zobaczyć odpowiedź)</p></div>';
      T.renderIn(face); info.textContent = 'Karta ' + (pos + 1) + ' z ' + deck.length;
    }
    function flip() { if (pos >= deck.length) return; const c = deck[pos]; shown = !shown; face.classList.toggle('back', shown);
      face.innerHTML = shown ? '<div>' + c.a + '</div>' : '<div><span class="lvl ' + LVL[c.lvl][1] + '">' + LVL[c.lvl][0] + '</span><p style="margin:10px 0 0">' + c.q + '</p></div>'; T.renderIn(face); }
    face.addEventListener('click', flip); face.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
    bKnow.addEventListener('click', () => { if (pos < deck.length) { known++; pos++; draw(); } });
    bAgain.addEventListener('click', () => { if (pos < deck.length) { deck.push(deck[pos]); pos++; draw(); } });
    bShuf.addEventListener('click', makeDeck);
    host.append(T.h('div', { class: 'flash' }, [face]), T.h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center' }, [bKnow, bAgain, bShuf, info]));
    document.addEventListener('tryg-filter', makeDeck);
    makeDeck();
  };

  /* ---------- ściągawka ---------- */
  T.sheet = function (host) {
    const grid = T.h('div', { class: 'sheet-grid' });
    D.sheet.forEach(it => {
      const d = T.h('div', { class: 'item', 'data-level': it.lvl }, [badge(it.lvl)]);
      if (it.t) d.appendChild(T.h('h4', { text: it.t }));
      const f = T.h('div'); T.math(f, it.f, true); d.appendChild(f); grid.appendChild(d);
    });
    host.appendChild(grid);
  };

  /* ---------- test końcowy ---------- */
  T.finalTest = function (host) {
    const out = T.h('div'); const res = T.h('div', { class: 'out-text', style: 'display:none' });
    const btn = T.h('button', { class: 'btn primary', type: 'button', text: 'Losuj 10 pytań z całego kursu' });
    function start() {
      let pool = [];
      Object.keys(D.quizzes).forEach(ch => D.quizzes[ch].forEach(q => { if (T.levelOk(q.lvl)) pool.push({ q, ch }); }));
      const pick = shuffle(pool).slice(0, 10); out.innerHTML = ''; res.style.display = 'none';
      let ok = 0, ans = 0; const bad = {};
      pick.forEach((p, i) => out.appendChild(questionEl(p.q, i, good => {
        ans++; if (good) ok++; else bad[p.ch] = 1;
        if (ans === pick.length) {
          res.style.display = ''; const names = Object.keys(bad).map(c => 'rozdział ' + c);
          res.innerHTML = '<b>Wynik: ' + ok + ' / ' + pick.length + '</b> (' + Math.round(100 * ok / pick.length) + '%). ' + (names.length ? 'Warto powtórzyć: ' + Object.keys(bad).map(c => '<a href="#rozdzial-' + c + '">rozdział ' + c + '</a>').join(', ') + '.' : 'Bez błędów!');
          T.store.set('final', { ok, tot: pick.length }); document.dispatchEvent(new CustomEvent('tryg-progress'));
        }
      })));
      out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    btn.addEventListener('click', start);
    host.append(btn, out, res);
  };
})();
