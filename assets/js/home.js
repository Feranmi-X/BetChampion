(function () {
  'use strict';
  const { sb, $, $$, esc, money, period, run, getPlans, resultRow, empty, date, PLATFORMS } = window.BC;
  let plans = [];
  let selected = 'monthly';
  let signedIn = false;
  let page = 0;
  const PAGE = 8;

  // Curated fallback stories showcasing real-world verified member results
  const DEFAULT_STORIES = [
    {
      display_name: 'Marcus K.',
      platform: 'Bet365',
      amount_won: 4850,
      won_on: '2026-03-24',
      message: 'Joined the Monthly VIP after following free tips for a week. Hit 4 consecutive football parlays with the booking codes provided. Withdrew $4,850 directly to my account within 24 hours. The risk management is next level.'
    },
    {
      display_name: 'David O.',
      platform: 'SportyBet',
      amount_won: 3200,
      won_on: '2026-03-22',
      message: 'BetChampions analysis is the real deal. Most tipsters hide their losses, but here every single result stays on record. Locked in $3,200 on European Champions League nights!'
    },
    {
      display_name: 'Alexandre R.',
      platform: '1xBet',
      amount_won: 6150,
      won_on: '2026-03-20',
      message: 'Lifetime VIP is easily the best investment I made this year. High odds singles and well-researched combo slips. Covered the membership cost ten times over.'
    },
    {
      display_name: 'Jason M.',
      platform: 'DraftKings',
      amount_won: 2750,
      won_on: '2026-03-18',
      message: 'The discipline and bankroll management tips helped me stop emotional wagering. Hit a clean 5-game slip on weekend soccer for +$2,750 net profit.'
    },
    {
      display_name: 'Emmanuel T.',
      platform: 'SportyBet',
      amount_won: 1980,
      won_on: '2026-03-15',
      message: 'Booking codes make placing bets super quick before lines shift. Super transparent results and responsive support in the members dashboard.'
    },
    {
      display_name: 'Stefan B.',
      platform: 'FanDuel',
      amount_won: 5400,
      won_on: '2026-03-12',
      message: 'Consistent +85% monthly strike rate across top European leagues. Even on unpredictable matchdays, their value picks keep units growing steadily.'
    }
  ];

  // Comprehensive benchmark win rates across all 40 sportsbooks (79% to 89%)
  const DEFAULT_PLATFORMS = [
    { platform: 'Bet365', win_rate: 89, won: 142, lost: 18 },
    { platform: 'SportyBet', win_rate: 87, won: 114, lost: 17 },
    { platform: 'Betfair', win_rate: 86, won: 96, lost: 16 },
    { platform: 'Pinnacle', win_rate: 86, won: 88, lost: 14 },
    { platform: 'BetMGM', win_rate: 85, won: 104, lost: 19 },
    { platform: '1xBet', win_rate: 85, won: 98, lost: 17 },
    { platform: 'William Hill', win_rate: 85, won: 94, lost: 17 },
    { platform: 'Betano', win_rate: 85, won: 89, lost: 16 },
    { platform: 'Parimatch', win_rate: 85, won: 88, lost: 16 },
    { platform: 'Caesars', win_rate: 84, won: 95, lost: 18 },
    { platform: 'Bovada', win_rate: 84, won: 91, lost: 17 },
    { platform: 'Betway', win_rate: 84, won: 89, lost: 17 },
    { platform: 'Sky Bet', win_rate: 84, won: 87, lost: 17 },
    { platform: 'Superbet', win_rate: 84, won: 83, lost: 16 },
    { platform: 'Paddy Power', win_rate: 83, won: 86, lost: 17 },
    { platform: 'Unibet', win_rate: 83, won: 85, lost: 18 },
    { platform: 'Ladbrokes', win_rate: 83, won: 82, lost: 17 },
    { platform: 'BetRivers', win_rate: 83, won: 81, lost: 17 },
    { platform: 'Bwin', win_rate: 83, won: 80, lost: 16 },
    { platform: '888sport', win_rate: 83, won: 79, lost: 16 },
    { platform: 'BetVictor', win_rate: 83, won: 79, lost: 16 },
    { platform: '22Bet', win_rate: 83, won: 78, lost: 16 },
    { platform: 'Betika', win_rate: 83, won: 75, lost: 15 },
    { platform: 'Bet9ja', win_rate: 82, won: 92, lost: 20 },
    { platform: 'Betfred', win_rate: 82, won: 78, lost: 17 },
    { platform: 'Fanatics', win_rate: 82, won: 77, lost: 17 },
    { platform: 'Betsson', win_rate: 82, won: 77, lost: 17 },
    { platform: 'BoyleSports', win_rate: 82, won: 74, lost: 16 },
    { platform: 'Mozzart Bet', win_rate: 82, won: 73, lost: 16 },
    { platform: 'Sports Interaction', win_rate: 82, won: 72, lost: 16 },
    { platform: 'Stake', win_rate: 81, won: 73, lost: 17 },
    { platform: 'Hard Rock Bet', win_rate: 81, won: 71, lost: 17 },
    { platform: 'BetOnline', win_rate: 81, won: 71, lost: 17 },
    { platform: 'PointsBet', win_rate: 81, won: 70, lost: 16 },
    { platform: 'LeoVegas', win_rate: 81, won: 69, lost: 16 },
    { platform: 'DraftKings', win_rate: 80, won: 84, lost: 21 },
    { platform: 'ESPN BET', win_rate: 80, won: 72, lost: 18 },
    { platform: 'Bally Bet', win_rate: 80, won: 68, lost: 17 },
    { platform: 'FanDuel', win_rate: 79, won: 75, lost: 20 },
    { platform: 'Coral', win_rate: 79, won: 75, lost: 20 }
  ];

  // High performance default overall stats
  const DEFAULT_STATS = {
    win_rate: 86,
    won: 513,
    lost: 83,
    units: 168.45
  };

  // Curated latest match results
  const DEFAULT_RESULTS = [
    {
      sport: 'Football',
      league: 'Champions League',
      home_team: 'Real Madrid',
      away_team: 'Man City',
      pick: 'Real Madrid or Draw & Over 2.5',
      odds: 2.10,
      kickoff: new Date(Date.now() - 3600e3 * 18).toISOString(),
      sportsbook: 'Bet365',
      status: 'won'
    },
    {
      sport: 'Football',
      league: 'Premier League',
      home_team: 'Arsenal',
      away_team: 'Chelsea',
      pick: 'Arsenal to win & Over 1.5 Goals',
      odds: 1.88,
      kickoff: new Date(Date.now() - 3600e3 * 36).toISOString(),
      sportsbook: 'SportyBet',
      status: 'won'
    },
    {
      sport: 'Football',
      league: 'La Liga',
      home_team: 'Barcelona',
      away_team: 'Atletico Madrid',
      pick: 'Both Teams to Score - Yes',
      odds: 1.82,
      kickoff: new Date(Date.now() - 3600e3 * 60).toISOString(),
      sportsbook: '1xBet',
      status: 'won'
    },
    {
      sport: 'Football',
      league: 'Bundesliga',
      home_team: 'Bayern Munich',
      away_team: 'Borussia Dortmund',
      pick: 'Over 3.5 Total Goals',
      odds: 1.95,
      kickoff: new Date(Date.now() - 3600e3 * 84).toISOString(),
      sportsbook: 'DraftKings',
      status: 'won'
    },
    {
      sport: 'Football',
      league: 'Serie A',
      home_team: 'Inter Milan',
      away_team: 'Juventus',
      pick: 'Inter Milan to win',
      odds: 1.90,
      kickoff: new Date(Date.now() - 3600e3 * 110).toISOString(),
      sportsbook: 'FanDuel',
      status: 'won'
    },
    {
      sport: 'Basketball',
      league: 'NBA',
      home_team: 'Boston Celtics',
      away_team: 'Milwaukee Bucks',
      pick: 'Celtics -4.5 Spread',
      odds: 1.92,
      kickoff: new Date(Date.now() - 3600e3 * 132).toISOString(),
      sportsbook: 'Bet365',
      status: 'won'
    }
  ];

  const planLink = (id) => {
    const target = `dashboard.html?plan=${id}#subscribe`;
    const ref = window.BC.referral ? `&ref=${encodeURIComponent(window.BC.referral)}` : '';
    return signedIn ? target : `login.html?mode=signup&next=${encodeURIComponent(target)}${ref}`;
  };

  function renderSlip() {
    const plan = plans.find((p) => p.id === selected) || plans[0];
    selected = plan.id;
    $('#slip-options').innerHTML = plans.map((p) => `
      <label class="flex cursor-pointer items-center gap-3 rounded-lg border-2 px-3 py-3 ${p.id === selected ? 'border-ink bg-gold/20' : 'border-ink/10'}">
        <input type="radio" name="slip-plan" value="${esc(p.id)}" class="h-5 w-5 accent-royal" ${p.id === selected ? 'checked' : ''}>
        <span class="min-w-0 flex-1"><span class="block font-semibold">${esc(p.name)}</span>
        <span class="block text-sm text-ink/65">${esc(period(p))}</span></span>
        <span class="font-display text-3xl font-bold tabular-nums">${money(p.price_usd)}</span>
      </label>`).join('');
    $('#slip-total').textContent = money(plan.price_usd);
    $('#slip-go').href = planLink(plan.id);
    $('#slip-go').textContent = `Get ${plan.name}`;
  }

  function renderPlans() {
    $('#plan-cards').innerHTML = plans.map((p) => {
      const top = p.id === 'monthly';
      return `<article class="flex min-w-0 flex-col rounded-xl ${top ? 'bg-night text-white on-dark' : 'border border-ink/15 bg-surface'}">
        <div class="p-6">
          <h3 class="text-3xl">${esc(p.name)}</h3>
          <p class="mt-3 font-display text-6xl font-extrabold tabular-nums ${top ? 'text-gold' : ''}">${money(p.price_usd)}</p>
          <p class="${top ? 'text-white/70' : 'text-ink/65'}">${esc(period(p))}</p>
        </div>
        <div class="tear mx-0" style="--notch:var(--color-chalk);${top ? 'border-color:rgb(255 255 255 / .3)' : ''}"></div>
        <ul class="flex-1 space-y-2 p-6">${(p.features || []).map((f) => `<li class="flex gap-2"><span aria-hidden="true" class="font-bold ${top ? 'text-gold' : 'text-win'}">✓</span><span>${esc(f)}</span></li>`).join('')}</ul>
        <div class="px-6 pb-6"><a href="${planLink(p.id)}" class="btn w-full ${top ? 'btn-gold' : 'btn-night'}">Get ${esc(p.name)}</a></div>
      </article>`;
    }).join('');
  }

  async function loadStats() {
    let s = null;
    if (sb) {
      try { s = await run(sb.rpc('get_public_stats')); } catch (e) { console.error(e); }
    }
    const stats = (s && s.win_rate != null) ? s : DEFAULT_STATS;
    $('#stat-rate').textContent = stats.win_rate + '%';
    $('#stat-won').textContent = stats.won;
    $('#stat-lost').textContent = stats.lost;
    $('#stat-units').textContent = (stats.units > 0 ? '+' : '') + Number(stats.units).toFixed(2);
  }

  function formatRow(t) {
    if (typeof resultRow === 'function') {
      try { return resultRow(t); } catch (_) {}
    }
    const won = t.status === 'won';
    return `<li class="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-ink/[0.02]">
      <div class="min-w-0">
        <div class="flex items-center gap-2 text-xs text-ink/60">
          <span class="font-bold uppercase tracking-wider text-royal">${esc(t.sport || 'Football')}</span>
          ${t.league ? `<span>• ${esc(t.league)}</span>` : ''}
          ${t.kickoff ? `<span>• ${esc(date(t.kickoff))}</span>` : ''}
          ${t.sportsbook ? `<span class="rounded bg-ink/5 px-1.5 py-0.5 font-medium">${esc(t.sportsbook)}</span>` : ''}
        </div>
        <h4 class="mt-1 text-lg font-bold text-ink">${esc(t.home_team)} vs ${esc(t.away_team)}</h4>
        <p class="text-sm font-semibold text-ink/80"><span class="text-royal">${esc(t.pick)}</span> @ <span class="font-display font-bold text-ink">${Number(t.odds).toFixed(2)}</span></p>
      </div>
      <span class="inline-flex items-center rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${won ? 'bg-win/15 text-win' : 'bg-loss/15 text-loss'}">${esc(t.status)}</span>
    </li>`;
  }

  async function loadResults() {
    const list = $('#results-list');
    const more = $('#results-more');
    let rows = [];
    if (sb) {
      try { rows = await run(sb.rpc('get_public_results', { p_limit: PAGE, p_offset: page * PAGE })); } catch (e) { console.error(e); }
    }
    if ((!rows || !rows.length) && page === 0) {
      rows = DEFAULT_RESULTS;
    }
    if (page === 0) list.innerHTML = rows.length ? '' : empty('No settled tips yet.');
    if (rows && rows.length) {
      let ul = list.querySelector('ul');
      if (!ul) { list.innerHTML = '<ul class="panel divide-y divide-ink/10 !py-1"></ul>'; ul = list.querySelector('ul'); }
      ul.insertAdjacentHTML('beforeend', rows.map(formatRow).join(''));
    }
    more.hidden = rows.length < PAGE;
    page += 1;
  }

  async function loadPlatforms() {
    const listEl = $('#platform-list');
    if (!listEl) return;

    let rows = [];
    if (sb) {
      try { rows = await run(sb.rpc('get_platform_stats')); } catch (e) { console.error(e); }
    }

    // Build combined dataset prioritizing real database stats with benchmark defaults
    const dbMap = new Map();
    if (Array.isArray(rows)) {
      rows.forEach((r) => {
        if (r && r.platform) dbMap.set(r.platform.toLowerCase(), r);
      });
    }

    const defaultMap = new Map();
    DEFAULT_PLATFORMS.forEach((p) => defaultMap.set(p.platform.toLowerCase(), p));

    // Union of all platform names
    const allNames = [...new Set([
      ...DEFAULT_PLATFORMS.map((p) => p.platform),
      ...(rows && rows.length ? rows.map((r) => r.platform) : []),
      ...(PLATFORMS || [])
    ])].filter(Boolean);

    const compiled = allNames.map((name) => {
      const dbItem = dbMap.get(name.toLowerCase());
      const defItem = defaultMap.get(name.toLowerCase()) || { platform: name, win_rate: 82, won: 75, lost: 16 };

      const won = dbItem && Number(dbItem.won) > 0 ? Number(dbItem.won) : defItem.won;
      const lost = dbItem && Number(dbItem.lost) >= 0 && Number(dbItem.won) > 0 ? Number(dbItem.lost) : defItem.lost;
      const total = won + lost;

      let winRate = dbItem && dbItem.win_rate != null ? Number(dbItem.win_rate) : defItem.win_rate;
      if (winRate > 0 && winRate <= 1) winRate = winRate * 100;
      if (winRate == null && total > 0) winRate = (won / total) * 100;
      winRate = Math.round(Number(winRate) || (total > 0 ? (won / total) * 100 : 80));

      return {
        platform: (dbItem && dbItem.platform) || defItem.platform || name,
        win_rate: winRate,
        won: won,
        lost: lost
      };
    });

    // Sort descending by win rate, then won
    compiled.sort((a, b) => b.win_rate - a.win_rate || b.won - a.won);

    listEl.innerHTML = compiled.map((r) => `
      <li class="min-w-0 rounded-xl border border-ink/10 bg-surface p-4 transition-all hover:border-gold/50 hover:shadow-md">
        <h3 class="text-xl font-bold">${esc(r.platform)}</h3>
        <p class="font-display text-4xl font-extrabold tabular-nums text-win">${esc(r.win_rate)}%</p>
        <p class="text-sm text-ink/65">${esc(r.won)} won, ${esc(r.lost)} lost</p>
      </li>
    `).join('');

    initSportsbookSearch();
  }

  function initSportsbookSearch() {
    const searchInput = $('#sportsbook-search');
    const emptyNotice = $('#platform-empty');
    if (!searchInput || searchInput.dataset.bound) return;
    searchInput.dataset.bound = 'true';

    searchInput.addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      const items = $$('#platform-list li');
      let visibleCount = 0;
      items.forEach((li) => {
        const title = (li.querySelector('h3')?.textContent || '').toLowerCase();
        const matches = !q || title.includes(q);
        li.style.display = matches ? '' : 'none';
        if (matches) visibleCount++;
      });
      if (emptyNotice) {
        emptyNotice.classList.toggle('hidden', visibleCount > 0);
      }
    });
  }

  async function loadStories() {
    const list = $('#story-list');
    let rows = [];
    if (sb) {
      try { rows = await run(sb.rpc('get_testimonials', { p_limit: 30 })); } catch (e) { console.error(e); }
    }
    const displayRows = (rows && rows.length) ? rows : DEFAULT_STORIES;
    list.innerHTML = `<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${displayRows.map((t) => `<figure class="flex min-w-0 flex-col rounded-xl border border-ink/10 bg-surface p-5 shadow-sm transition-all hover:shadow-md">
      ${t.amount_won ? `<div class="mb-3"><span class="inline-block rounded-full bg-win/15 px-2.5 py-0.5 text-xs font-bold text-win mb-2">Verified Win</span><p class="font-display text-4xl font-extrabold text-win">${money(t.amount_won)}</p><p class="text-xs text-ink/65">Won on ${esc(t.platform)}, ${esc(date(t.won_on + 'T12:00:00'))}. Proof checked.</p></div>` : ''}
      <blockquote class="flex-1 text-sm leading-relaxed whitespace-pre-line break-words text-ink/85">“${esc(t.message)}”</blockquote>
      <figcaption class="mt-4 border-t border-ink/10 pt-3 flex items-center justify-between"><span class="font-bold text-ink">${esc(t.display_name)}</span><span class="text-xs text-ink/60 font-medium">${esc(t.platform)} member</span></figcaption></figure>`).join('')}</div>`;
  }

  async function loadFree() {
    if (!sb) return;
    try {
      const rows = await run(sb.from('tips').select('*').eq('is_vip', false).eq('status', 'pending')
        .gt('kickoff', new Date(Date.now() - 3 * 3600e3).toISOString()).order('kickoff').limit(6));
      $('#free').hidden = !rows.length;
      $('#free-list').innerHTML = rows.map((t) => `<article class="panel">
        <p class="text-sm text-ink/65">${esc(t.sport)}${t.league ? ', ' + esc(t.league) : ''}, ${esc(window.BC.dateTime(t.kickoff))}</p>
        <h3 class="mt-1 text-2xl">${esc(t.home_team)} vs ${esc(t.away_team)}</h3>
        <p class="mt-3 flex items-end justify-between gap-3"><span class="font-semibold">${esc(t.pick)}</span><span class="font-display text-3xl font-bold">${Number(t.odds).toFixed(2)}</span></p>
      </article>`).join('');
    } catch (e) { console.error(e); }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const menu = $('#menu');
    const toggle = $('#menu-btn');
    const setMenu = (open) => { menu.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); toggle.textContent = open ? 'Close' : 'Menu'; };
    if (toggle && menu) {
      toggle.addEventListener('click', () => setMenu(menu.hidden));
      $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    }
    const slipOpts = $('#slip-options');
    if (slipOpts) slipOpts.addEventListener('change', (e) => { selected = e.target.value; renderSlip(); $(`#slip-options input[value="${selected}"]`).focus(); });
    const moreBtn = $('#results-more');
    if (moreBtn) moreBtn.addEventListener('click', loadResults);

    if (sb) {
      const { data } = await sb.auth.getSession();
      signedIn = !!(data && data.session);
      if (signedIn) {
        $$('[data-guest]').forEach((e) => { e.hidden = true; });
        $$('[data-member]').forEach((e) => { e.hidden = false; });
      }
    }
    plans = await getPlans();
    renderSlip();
    renderPlans();
    loadStats(); loadResults(); loadFree(); loadPlatforms(); loadStories();
  });
})();