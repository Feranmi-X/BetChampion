/* Shared helpers used by every page. */
(function () {
  'use strict';
  const cfg = window.BC_CONFIG || {};
  const configured = /^https?:\/\//.test(cfg.SUPABASE_URL || '') &&
    !/YOUR-/.test(cfg.SUPABASE_URL + cfg.SUPABASE_KEY);

  // Read auth messages from the URL before the Supabase client cleans it.
  const hashParams = new URLSearchParams(location.hash.slice(1));
  const urlError = hashParams.get('error_description') || new URLSearchParams(location.search).get('error_description');

  const sb = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY) : null;

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));

  // Escape everything that comes from the database before putting it in HTML.
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const money = (n) => '$' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
  const date = (v) => v ? new Date(v).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const dateTime = (v) => v ? new Date(v).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
  const badge = (status, text) => `<span class="badge badge-${esc(status)}">${esc(text || status)}</span>`;
  const empty = (text) => `<div class="empty">${esc(text)}</div>`;

  // Remember who referred this visitor until they sign up.
  const refParam = new URLSearchParams(location.search).get('ref');
  let referral = /^[a-z0-9]{6,20}$/i.test(refParam || '') ? refParam : '';
  try {
    if (referral) localStorage.setItem('bc-ref', referral);
    else referral = localStorage.getItem('bc-ref') || '';
  } catch { /* storage blocked: the link still works on this page */ }

  // Used only if the plans table cannot be read yet.
  const DEFAULT_PLANS = [
    { id: 'weekly', name: 'Weekly VIP', price_usd: 100, duration_days: 7, features: ['All VIP tips for 7 days', 'Booking codes and analysis', 'Full results history'] },
    { id: 'monthly', name: 'Monthly VIP', price_usd: 200, duration_days: 30, features: ['All VIP tips for 30 days', 'Booking codes and analysis', 'Full results history'] },
    { id: 'lifetime', name: 'Lifetime VIP', price_usd: 1000, duration_days: null, features: ['All VIP tips with no expiry', 'Booking codes and analysis', 'One payment, no renewals'] },
  ];

  // Sportsbooks and prediction markets offered in the forms and win-rate table.
  const PLATFORMS = ['FanDuel', 'DraftKings', 'BetMGM', 'Caesars', 'Fanatics', 'bet365', 'BetRivers', 'Hard Rock Bet', 'theScore Bet', 'Underdog', 'PrizePicks', 'Polymarket', 'Kalshi'];
  const platformOptions = (first) => `<option value="">${esc(first)}</option>` + PLATFORMS.map((p) => `<option>${esc(p)}</option>`).join('');

  const period = (p) => p.duration_days == null ? 'one-time payment' : `for ${p.duration_days} days`;

  function friendly(error) {
    const msg = (error && error.message) || String(error);
    if (/failed to fetch|networkerror|load failed/i.test(msg)) return 'Cannot reach the server. Check your connection and try again.';
    if (/invalid login credentials/i.test(msg)) return 'That email and password do not match.';
    if (/email not confirmed/i.test(msg)) return 'Confirm your email first. Check your inbox for the link.';
    return msg;
  }

  // Run a Supabase request and throw on error.
  async function run(query) {
    const res = await query;
    if (res.error) throw res.error;
    return res.data;
  }

  function toast(message, type = 'ok') {
    let box = $('#toasts');
    if (!box) {
      box = document.createElement('div');
      box.id = 'toasts';
      box.className = 'pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-4';
      box.setAttribute('aria-live', 'polite');
      document.body.appendChild(box);
    }
    const t = document.createElement('div');
    t.className = `pointer-events-auto w-full max-w-md rounded-lg px-4 py-3 font-semibold text-white shadow-lg ${type === 'error' ? 'toast-error bg-loss' : 'toast-ok bg-win'}`;
    t.textContent = message;
    box.appendChild(t);
    setTimeout(() => t.remove(), type === 'error' ? 7000 : 4000);
  }

  // Disable a button while an action runs, so it cannot be sent twice.
  async function busy(button, task) {
    if (button && button.disabled) return;
    const label = button && button.innerHTML;
    if (button) { button.disabled = true; button.textContent = 'Please wait…'; }
    try { return await task(); }
    catch (e) { console.error(e); toast(friendly(e), 'error'); }
    finally { if (button) { button.disabled = false; button.innerHTML = label; } }
  }

  // Confirmation box. Resolves true/false, or the typed note when withNote is set.
  function ask({ title, text, ok = 'Confirm', danger = false, withNote = false, noteLabel = 'Note to member (optional)' }) {
    return new Promise((resolve) => {
      const d = document.createElement('dialog');
      d.className = 'm-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-ink/20 bg-surface p-0 text-ink backdrop:bg-night/70';
      d.innerHTML = `<form method="dialog" class="space-y-4 p-5">
        <h2 class="text-2xl">${esc(title)}</h2><p>${esc(text)}</p>
        ${withNote ? `<label class="block"><span class="label">${esc(noteLabel)}</span><input class="field" name="note" maxlength="300" autocomplete="off"></label>` : ''}
        <div class="flex flex-wrap justify-end gap-2">
          <button value="no" class="btn btn-line">Go back</button>
          <button value="yes" class="btn ${danger ? 'btn-loss' : 'btn-night'}">${esc(ok)}</button>
        </div></form>`;
      document.body.appendChild(d);
      d.addEventListener('close', () => {
        const yes = d.returnValue === 'yes';
        const note = withNote ? d.querySelector('[name=note]').value.trim() : '';
        d.remove();
        resolve(withNote ? (yes ? { note } : false) : yes);
      });
      d.showModal();
    });
  }

  async function getPlans() {
    if (!sb) return DEFAULT_PLANS;
    try {
      const rows = await run(sb.from('plans').select('*').eq('active', true).order('sort'));
      return rows.length ? rows : DEFAULT_PLANS;
    } catch (e) { console.error(e); return DEFAULT_PLANS; }
  }

  // Only allow redirects to our own member pages.
  function safeNext(value) {
    return /^(dashboard|admin)\.html([?#][\w=&#-]*)?$/.test(value || '') ? value : 'dashboard.html';
  }

  async function requireUser() {
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    if (!data.session) {
      const page = location.pathname.split('/').pop() || 'dashboard.html';
      const next = page.replace(/\.html$/, '') + '.html' + location.search + location.hash;
      location.replace('login.html?next=' + encodeURIComponent(next));
      return null;
    }
    return data.session.user;
  }

  async function signOut() {
    window.BC.signingOut = true; // stops the dashboard from also redirecting
    if (sb) await sb.auth.signOut({ scope: 'local' });
    location.href = 'index.html';
  }

  function setupBanner() {
    if (configured) return;
    const b = document.createElement('div');
    b.className = 'relative z-50 bg-gold px-4 py-2 text-center text-sm font-semibold text-night';
    b.textContent = 'Setup needed: add your Supabase URL and key in assets/js/config.js to turn on accounts and data.';
    document.body.prepend(b);
  }

  function resultRow(t) {
    return `<li class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
      <div class="min-w-0 flex-1 basis-52">
        <p class="font-semibold">${esc(t.home_team)} vs ${esc(t.away_team)}</p>
        <p class="text-sm text-ink/65">${esc(t.sport)}${t.league ? ', ' + esc(t.league) : ''}, ${esc(date(t.kickoff))}</p>
      </div>
      <p class="min-w-0 basis-32 font-semibold">${esc(t.pick)}</p>
      <div class="flex items-center gap-3">
        <span class="font-display text-2xl font-bold tabular-nums">${Number(t.odds).toFixed(2)}</span>
        ${badge(t.status)}
      </div></li>`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupBanner();
    $$('[data-year]').forEach((e) => { e.textContent = new Date().getFullYear(); });
    $$('[data-support]').forEach((e) => { e.href = 'mailto:' + cfg.SUPPORT_EMAIL; });
    $$('[data-signout]').forEach((b) => b.addEventListener('click', () => busy(b, signOut)));
  });

  window.BC = { referral, PLATFORMS, platformOptions, sb, cfg, configured, urlError, $, $$, esc, money, date, dateTime, badge, empty, period, friendly, run, toast, busy, ask, getPlans, safeNext, requireUser, signOut, resultRow };
})();
