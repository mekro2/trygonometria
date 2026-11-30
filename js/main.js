/* Start strony: renderowanie matematyki, widżety, nawigacja, filtr poziomu, wideo, postęp. */
(function () {
  'use strict';
  const T = window.T, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];

  function init() {
    // 1. Matematyka w statycznej treści
    T.renderIn(document.body);

    // 2. Widżety (inicjalizacja przy zbliżaniu się do widoku)
    const mount = el => {
      if (el.dataset.ready) return; el.dataset.ready = '1';
      const fn = T.widgets[el.dataset.widget];
      if (fn) { try { fn(el); } catch (e) { console.error('Widget', el.dataset.widget, e); el.textContent = 'Nie udało się uruchomić ćwiczenia.'; } }
    };
    $$('[data-widget]').forEach(mount);   // wszystkie od razu: brak przeskoków układu przy przewijaniu
    // 3. Quizy, zadania, powtórka
    $$('[data-quiz]').forEach(T.quiz); $$('[data-tasks]').forEach(T.tasks);
    T.flashcards($('#flash')); T.sheet($('#sheet')); T.finalTest($('#finaltest'));

    // 7. Postęp (quizy)
    const nav = $('#sidenav');
    const links = $$('a[href^="#"]', nav);
    function progress() {
      links.forEach(a => { const ch = a.dataset.ch; if (!ch) return; const r = T.store.get('quiz.' + ch, null); a.classList.toggle('done', !!(r && r.tot && r.ok / r.tot >= 0.6)); });
    }
    document.addEventListener('tryg-progress', progress);

    // 4. Filtr poziomu
    const body = document.body;
    const setFilter = f => {
      body.dataset.filter = f; T.store.set('filter', f);
      $$('.level-switch button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lv === f)));
      document.dispatchEvent(new CustomEvent('tryg-filter'));
      window.dispatchEvent(new Event('resize'));
      progress();
    };
    $$('.level-switch button').forEach(b => b.addEventListener('click', () => setFilter(b.dataset.lv)));
    const saved = T.store.get('filter', 'all'); if (['all', 'p', 'r'].includes(saved)) setFilter(saved);
    progress();

    // 5. Menu mobilne
    const menuBtn = $('#menuBtn');
    const closeNav = () => { body.classList.remove('nav-open'); menuBtn.setAttribute('aria-expanded', 'false'); };
    menuBtn.addEventListener('click', () => { const o = body.classList.toggle('nav-open'); menuBtn.setAttribute('aria-expanded', String(o)); });
    $('#scrim').addEventListener('click', closeNav);
    $$('a', nav).forEach(a => a.addEventListener('click', closeNav));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeNav(); });

    // 6. Podświetlenie aktualnego rozdziału
    const secs = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
    function spy() {
      const y = window.scrollY + window.innerHeight * 0.3; let cur = secs[0];
      secs.forEach(s => { if (s.offsetParent !== null && s.getBoundingClientRect().top + window.scrollY <= y) cur = s; });
      links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + (cur && cur.id)));
    }
    const top = $('#toTop'), bar = $('#progressTop');
    function onScroll() {
      spy(); const h = document.documentElement; const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
      bar.style.width = (100 * p).toFixed(1) + '%'; top.classList.toggle('show', h.scrollTop > 800);
    }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    // 8. Wideo: prędkość, jedno naraz
    const vids = $$('video');
    $$('.speed').forEach(box => {
      const v = box.closest('.video-card').querySelector('video'); const rates = [0.5, 0.75, 1];
      rates.forEach(r => { const b = T.h('button', { type: 'button', text: String(r).replace('.', ',') + '×', 'aria-pressed': String(r === 1) });
        b.addEventListener('click', () => { v.playbackRate = r; [...box.children].forEach(x => x.setAttribute('aria-pressed', String(x === b))); }); box.appendChild(b); });
    });
    vids.forEach(v => v.addEventListener('play', () => vids.forEach(o => { if (o !== v) o.pause(); })));
    vids.forEach(v => v.addEventListener('error', () => { const f = v.closest('.video-card').querySelector('.vf'); if (f) f.insertAdjacentHTML('afterbegin', '<b style="color:var(--sin)">Nie udało się wczytać filmu. Sprawdź, czy plik jest w folderze video/ i uruchom stronę przez lokalny serwer.</b><br>'); }, true));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
