/* Colours, fonts and shared Tailwind styles for every page.
   Tailwind (assets/js/vendor/tailwind.js) reads this and builds the styles in the browser. */
(function () {
  'use strict';
  const root = document.documentElement;
  // Keep the page hidden for a moment so it never flashes without styles.
  root.style.visibility = 'hidden';
  const show = () => { root.style.visibility = ''; };
  const watcher = new MutationObserver(() => {
    const ready = Array.from(document.querySelectorAll('style:not([type])')).some((s) => s.textContent.includes('.btn'));
    if (ready) { watcher.disconnect(); show(); }
  });
  watcher.observe(root, { childList: true, subtree: true, characterData: true });
  setTimeout(show, 3000);

  // Light or dark: the visitor's saved choice, otherwise the device setting.
  const KEY = 'bc-theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const SUN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M20 15.5A8.5 8.5 0 0 1 8.500 4 8.5 8.5 0 1 0 20 15.5z"/></svg>';
  let dark = saved() ? saved() === 'dark' : system.matches;

  function paint() {
    root.classList.toggle('dark', dark);
    const label = dark ? 'Light mode' : 'Dark mode';
    document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
      const icon = dark ? SUN : MOON;
      b.setAttribute('aria-label', 'Switch to ' + label.toLowerCase());
      b.title = label;
      b.innerHTML = b.dataset.themeToggle === 'icon' ? icon : icon + '<span class="ml-2">' + label + '</span>';
    });
  }
  paint();
  document.addEventListener('DOMContentLoaded', paint);
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-theme-toggle]')) return;
    dark = !dark;
    try { localStorage.setItem(KEY, dark ? 'dark' : 'light'); } catch { /* choice lasts for this page only */ }
    paint();
  });
  system.addEventListener('change', (e) => { if (!saved()) { dark = e.matches; paint(); } });
  window.addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { dark = e.newValue === 'dark'; paint(); } });

  const style = document.createElement('style');
  style.type = 'text/tailwindcss';
  style.textContent = `
  @theme {
    --color-night: #0B1B45;  /* brand dark blue: headers, sidebar, hero */
    --color-ink: #0B1B45;    /* text */
    --color-surface: #FFFFFF; /* cards and inputs */
    --color-royal: #2146C7;  /* links and focus */
    --color-gold: #FFC226;   /* champion gold, main buttons */
    --color-chalk: #F2F4FA;  /* page background */
    --color-win: #0F7A52;
    --color-loss: #BC2F3A;
    --font-display: "Barlow Condensed", Barlow, system-ui, sans-serif;
    --font-sans: Barlow, system-ui, sans-serif;
  }

  /* Dark mode swaps these colours. */
  :root { color-scheme: light; }
  :root.dark {
    color-scheme: dark;
    --color-ink: #E9EDFA;
    --color-surface: #121C3D;
    --color-chalk: #080E22;
    --color-royal: #9DB4FF;
    --color-win: #4FD39B;
    --color-loss: #FF8A91;
  }
  :root.dark .btn-night { background-color: #2F55D4; color: #fff; }
  :root.dark .btn-night:hover { background-color: #2146C7; }
  :root.dark .btn-win { background-color: #0F7A52; color: #fff; }
  :root.dark .btn-loss, :root.dark .toast-error { background-color: #BC2F3A; color: #fff; }
  :root.dark .toast-ok { background-color: #0F7A52; }
  :root.dark .badge-pending { color: #FFD66B; }
  :root.dark .on-dark.rounded-xl { box-shadow: inset 0 0 0 1px rgb(255 255 255 / .14); }

  @layer base {
    html { scroll-behavior: smooth; -webkit-text-size-adjust: 100%; }
    body { @apply bg-chalk font-sans text-ink antialiased; overflow-wrap: break-word; }
    h1, h2, h3 { @apply font-display font-bold; }
    :focus-visible { outline: 3px solid var(--color-royal); outline-offset: 2px; }
    .on-dark :focus-visible { outline-color: #FFC226; }
    [hidden] { display: none !important; }
    button:not(:disabled), summary, select { cursor: pointer; }
  }

  @layer components {
    .wrap { @apply mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8; }
    .btn { @apply inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-center text-base font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60; }
    .btn-gold { @apply bg-gold text-night hover:bg-[#ffd05c]; }
    .btn-night { @apply bg-night text-white hover:bg-royal; }
    .btn-line { @apply border border-ink/25 bg-surface text-ink hover:border-ink; }
    .btn-ghost { @apply border border-white/35 text-white hover:bg-white/10; }
    .btn-win { @apply bg-win text-white hover:brightness-110; }
    .btn-loss { @apply bg-loss text-white hover:brightness-110; }
    .btn-sm { @apply min-h-[38px] whitespace-nowrap px-3 py-1.5 text-sm; }
    .field { @apply block w-full min-w-0 rounded-lg border border-ink/25 bg-surface px-3 py-2.5 text-base text-ink placeholder:text-ink/40 focus:border-royal; }
    .label { @apply mb-1 block text-sm font-semibold; }
    .panel { @apply min-w-0 rounded-xl border border-ink/10 bg-surface p-4 sm:p-6; }
    .empty { @apply rounded-xl border-2 border-dashed border-ink/15 px-4 py-10 text-center text-ink/65; }
    .badge { @apply inline-block shrink-0 rounded px-2 py-0.5 text-sm font-semibold capitalize; }
    .badge-won, .badge-approved, .badge-active { @apply bg-win/10 text-win; }
    .badge-lost, .badge-rejected { @apply bg-loss/10 text-loss; }
    .badge-pending { @apply bg-gold/25 text-[#6b4b00]; }
    .badge-void, .badge-cancelled, .badge-free { @apply bg-ink/10 text-ink/70; }
    .side-link { @apply flex items-center rounded-lg px-3 py-2.5 font-semibold text-white/75 hover:bg-white/10 hover:text-white; }
    .side-link[aria-current="page"] { @apply bg-gold text-night; }
    .tab-link { @apply flex min-h-[56px] min-w-0 flex-1 items-center justify-center px-0.5 text-center text-xs sm:text-[13px] font-semibold text-white/70; }
    .tab-link[aria-current="page"], .tab-link[data-current] { @apply bg-gold text-night; }
    .chip { @apply min-h-[38px] shrink-0 rounded-full border border-ink/20 bg-surface px-4 py-1.5 text-sm font-semibold; }
    .chip[aria-pressed="true"] { @apply border-ink bg-ink text-surface; }
    /* Betting-slip tear line */
    .tear { position: relative; border-top: 2px dashed color-mix(in srgb, var(--color-ink) 25%, transparent); }
    .tear::before, .tear::after { content: ""; position: absolute; top: -13px; width: 24px; height: 24px; border-radius: 50%; background: var(--notch, #0B1B45); }
    .tear::before { left: -12px; }
    .tear::after { right: -12px; }
    /* Pitch markings behind the hero */
    .pitch { background-color: #0B1B45; background-image:
      radial-gradient(circle at 78% 50%, transparent 0 148px, rgb(255 255 255 / .07) 149px 151px, transparent 152px),
      linear-gradient(90deg, transparent calc(78% - 1px), rgb(255 255 255 / .07) calc(78% - 1px) calc(78% + 1px), transparent calc(78% + 1px)); }
  }

  @media (prefers-reduced-motion: reduce) {
    html { scroll-behavior: auto; }
    * { transition: none !important; animation: none !important; }
  }
  `;
  document.head.appendChild(style);
})();
