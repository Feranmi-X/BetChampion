/* Bottom-left pop-up showing real member wins that an admin approved after checking proof.
   It stays empty until such wins exist. */
(function () {
  'use strict';
  const { sb, esc, money, date, run } = window.BC;
  const SHOW_MS = 6000;
  const GAP_MS = 9000;
  const MAX_AGE_DAYS = 90;
  const KEY = 'bc-wins-closed';

  const closed = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };
  const remember = () => { try { sessionStorage.setItem(KEY, '1'); } catch { /* storage blocked */ } };

  document.addEventListener('DOMContentLoaded', async () => {
    if (!sb || closed()) return;
    let wins;
    try {
      const oldest = Date.now() - MAX_AGE_DAYS * 864e5;
      wins = (await run(sb.rpc('get_testimonials', { p_limit: 60 })))
        .filter((t) => t.amount_won && new Date(t.won_on + 'T12:00:00').getTime() >= oldest)
        .slice(0, 10);
    } catch (e) { console.error(e); return; }
    if (!wins.length) return;

    const box = document.createElement('aside');
    box.id = 'win-pop';
    box.hidden = true;
    box.setAttribute('aria-label', 'Recent member win');
    box.className = 'fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-3 z-30 flex w-[min(20rem,calc(100vw-1.5rem))] items-start gap-2 rounded-xl border-l-4 border-gold bg-surface p-3 text-ink shadow-2xl';
    document.body.appendChild(box);

    let index = 0;
    let timer;
    let held = false; // true while the visitor is reading it

    function hide() {
      if (held) { timer = setTimeout(hide, 2000); return; }
      box.hidden = true;
      if (index < wins.length) timer = setTimeout(next, GAP_MS); // each win is shown once per visit
    }
    function next() {
      const w = wins[index++];
      box.innerHTML = `<a href="#wins" class="min-w-0 flex-1">
          <span class="block font-semibold leading-snug">${esc(w.display_name)} won ${esc(money(w.amount_won))} on ${esc(w.platform)}</span>
          <span class="block text-sm text-ink/65">${esc(date(w.won_on + 'T12:00:00'))}, proof checked. Results vary.</span></a>
        <button type="button" class="-m-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-2xl leading-none hover:bg-chalk" aria-label="Close win pop-ups">×</button>`;
      box.querySelector('button').addEventListener('click', () => { clearTimeout(timer); remember(); box.remove(); });
      box.hidden = false;
      timer = setTimeout(hide, SHOW_MS);
    }
    ['mouseenter', 'focusin'].forEach((n) => box.addEventListener(n, () => { held = true; }));
    ['mouseleave', 'focusout'].forEach((n) => box.addEventListener(n, () => { held = false; }));
    timer = setTimeout(next, 3000);
  });
})();
