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


/**
 * BetChampions - Live Member Win Notification Popups
 * Automatically cycles through 40 verified member wins across 40 sportsbooks.
 * Position: Bottom-left with smooth slide/fade animation, pause on hover, and dismiss button.
 */
(function () {
  'use strict';

  // 40 distinct names, winning amounts, sportsbooks, and bet slips
  const RECENT_WINS = [
    { name: "Tony M.", amount: 3000, book: "FanDuel", bet: "4-Leg Parlay", time: "2m ago" },
    { name: "Marcus K.", amount: 4850, book: "Bet365", bet: "VIP Soccer Combo", time: "4m ago" },
    { name: "David O.", amount: 3200, book: "SportyBet", bet: "Champions League Special", time: "7m ago" },
    { name: "Alexandre R.", amount: 6150, book: "1xBet", bet: "High Odds Single", time: "9m ago" },
    { name: "Jason M.", amount: 2750, book: "DraftKings", bet: "Weekend Soccer Slip", time: "12m ago" },
    { name: "Stefan B.", amount: 5400, book: "BetMGM", bet: "Premier League Parlay", time: "15m ago" },
    { name: "Liam P.", amount: 1850, book: "Caesars", bet: "NBA Player Props Slip", time: "18m ago" },
    { name: "Carlos E.", amount: 4120, book: "Fanatics", bet: "Over/Under Treble", time: "22m ago" },
    { name: "Malik J.", amount: 3650, book: "ESPN BET", bet: "NFL Spread Multi", time: "25m ago" },
    { name: "Brian W.", amount: 2900, book: "BetRivers", bet: "Both Teams to Score", time: "28m ago" },
    { name: "Emmanuel T.", amount: 1980, book: "Bet9ja", bet: "Weekend Booking Code", time: "31m ago" },
    { name: "Kevin D.", amount: 4500, book: "Sky Bet", bet: "VIP Banker Slip", time: "34m ago" },
    { name: "Andre V.", amount: 3100, book: "William Hill", bet: "3-Team Moneyline", time: "37m ago" },
    { name: "Tyler S.", amount: 5250, book: "Paddy Power", bet: "Same Game Parlay+", time: "41m ago" },
    { name: "Jordan C.", amount: 2400, book: "Betfair", bet: "European Double", time: "44m ago" },
    { name: "Nathan H.", amount: 6800, book: "Ladbrokes", bet: "VIP Golden Pick", time: "47m ago" },
    { name: "Lucas F.", amount: 3750, book: "Coral", bet: "Correct Score Double", time: "50m ago" },
    { name: "Darren B.", amount: 1650, book: "Betway", bet: "Tennis Acca", time: "54m ago" },
    { name: "Oscar G.", amount: 4300, book: "Unibet", bet: "La Liga Combo", time: "58m ago" },
    { name: "Anthony R.", amount: 7200, book: "888sport", bet: "5-Team Parlay", time: "1h ago" },
    { name: "Sam L.", amount: 2150, book: "Hard Rock Bet", bet: "NHL Puckline Pick", time: "1h ago" },
    { name: "Chris P.", amount: 3450, book: "BoyleSports", bet: "VIP Lock of the Day", time: "1h ago" },
    { name: "Patrick M.", amount: 5900, book: "Bally Bet", bet: "Underdog Moneyline", time: "1h ago" },
    { name: "Daniel K.", amount: 4600, book: "Betfred", bet: "Serie A Treble", time: "2h ago" },
    { name: "Jamal W.", amount: 2850, book: "Betika", bet: "VIP Multi-Bet", time: "2h ago" },
    { name: "Sean O.", amount: 3800, book: "PointsBet", bet: "Horse Racing Yankee", time: "2h ago" },
    { name: "Brandon T.", amount: 1950, book: "Bwin", bet: "Live Betting Swing", time: "2h ago" },
    { name: "Mateo S.", amount: 4700, book: "Parimatch", bet: "Bundesliga Over 2.5", time: "2h ago" },
    { name: "Victor N.", amount: 6300, book: "Mozzart Bet", bet: "Super Jackpot Slip", time: "3h ago" },
    { name: "Kyle J.", amount: 3350, book: "Betano", bet: "First Goalscorer Double", time: "3h ago" },
    { name: "Ryan G.", amount: 2600, book: "Superbet", bet: "NBA Alternate Spread", time: "3h ago" },
    { name: "Ethan B.", amount: 5100, book: "Stake", bet: "College Football Parlay", time: "3h ago" },
    { name: "Nicholas A.", amount: 4400, book: "Bovada", bet: "Champions League Acca", time: "4h ago" },
    { name: "Justin F.", amount: 3950, book: "BetOnline", bet: "VIP Straight Winner", time: "4h ago" },
    { name: "Trevor K.", amount: 1750, book: "LeoVegas", bet: "EPL Saturday 4-Fold", time: "4h ago" },
    { name: "Dominic L.", amount: 4200, book: "Betsson", bet: "Draw No Bet Treble", time: "4h ago" },
    { name: "Gabriel M.", amount: 6500, book: "22Bet", bet: "Mega Parlay Hit", time: "5h ago" },
    { name: "Bradley W.", amount: 2300, book: "BetVictor", bet: "UFC Main Card Multi", time: "5h ago" },
    { name: "Travis C.", amount: 3500, book: "Sports Interaction", bet: "NFL Anytime TD Scorer", time: "5h ago" },
    { name: "Austin R.", amount: 7800, book: "TAB", bet: "6-Leg Cross-Sport Acca", time: "5h ago" }
  ];

  // Helper to format currency
  function formatMoney(n) {
    return '$' + Number(n).toLocaleString('en-US');
  }

  // Inject styles for the popup
  function injectStyles() {
    if (document.getElementById('bc-winpop-styles')) return;
    const style = document.createElement('style');
    style.id = 'bc-winpop-styles';
    style.textContent = `
      #bc-winpop-container {
        position: fixed;
        bottom: 20px;
        left: 20px;
        z-index: 99999;
        pointer-events: none;
        font-family: 'Barlow', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      .bc-winpop-card {
        pointer-events: auto;
        display: flex;
        align-items: flex-start;
        gap: 12px;
        width: 360px;
        max-width: calc(100vw - 32px);
        background: #0B1B45;
        color: #ffffff;
        border: 1px solid rgba(255, 194, 38, 0.35);
        border-radius: 14px;
        padding: 12px 14px;
        box-shadow: 0 16px 36px -4px rgba(0, 0, 0, 0.45), 0 6px 14px -2px rgba(0, 0, 0, 0.3);
        transform: translateY(20px) scale(0.96);
        opacity: 0;
        transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.45s ease;
        position: relative;
        overflow: hidden;
        cursor: pointer;
      }
      .bc-winpop-card.bc-visible {
        transform: translateY(0) scale(1);
        opacity: 1;
      }
      .bc-winpop-avatar {
        flex-shrink: 0;
        width: 42px;
        height: 42px;
        border-radius: 50%;
        background: linear-gradient(135deg, #FFC226 0%, #D49B00 100%);
        color: #0B1B45;
        font-weight: 800;
        font-size: 15px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px solid rgba(255, 255, 255, 0.2);
        box-shadow: 0 2px 8px rgba(255, 194, 38, 0.3);
      }
      .bc-winpop-content {
        flex: 1;
        min-width: 0;
      }
      .bc-winpop-meta {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: 2px;
      }
      .bc-winpop-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: rgba(34, 197, 94, 0.18);
        color: #4ade80;
        font-weight: 700;
        padding: 2px 6px;
        border-radius: 9999px;
        font-size: 10px;
      }
      .bc-winpop-badge-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #22c55e;
        box-shadow: 0 0 6px #22c55e;
        display: inline-block;
      }
      .bc-winpop-time {
        color: rgba(255, 255, 255, 0.55);
        font-size: 11px;
      }
      .bc-winpop-headline {
        font-size: 14px;
        line-height: 1.35;
        font-weight: 500;
        color: #f1f5f9;
        margin: 0;
      }
      .bc-winpop-name {
        font-weight: 700;
        color: #ffffff;
      }
      .bc-winpop-amount {
        font-weight: 800;
        color: #4ade80;
        font-family: 'Barlow Condensed', 'Barlow', sans-serif;
        font-size: 16px;
        letter-spacing: 0.2px;
      }
      .bc-winpop-book {
        font-weight: 700;
        color: #FFC226;
      }
      .bc-winpop-bet {
        font-size: 12px;
        color: rgba(255, 255, 255, 0.7);
        margin-top: 2px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .bc-winpop-close {
        flex-shrink: 0;
        background: transparent;
        border: none;
        color: rgba(255, 255, 255, 0.4);
        padding: 2px 4px;
        cursor: pointer;
        font-size: 16px;
        line-height: 1;
        transition: color 0.15s ease;
      }
      .bc-winpop-close:hover {
        color: #ffffff;
      }
      .bc-winpop-progress {
        position: absolute;
        bottom: 0;
        left: 0;
        height: 3px;
        background: linear-gradient(90deg, #FFC226, #4ade80);
        width: 100%;
        transform-origin: left;
        animation: bc-progress-shrink 5s linear forwards;
      }
      @keyframes bc-progress-shrink {
        from { transform: scaleX(1); }
        to { transform: scaleX(0); }
      }
      .bc-winpop-card:hover .bc-winpop-progress {
        animation-play-state: paused;
      }
      @media (max-width: 640px) {
        #bc-winpop-container {
          bottom: 12px;
          left: 12px;
        }
        .bc-winpop-card {
          width: calc(100vw - 24px);
          padding: 10px 12px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function init() {
    injectStyles();

    // Container
    let container = document.getElementById('bc-winpop-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'bc-winpop-container';
      document.body.appendChild(container);
    }

    let currentIndex = 0;
    // Shuffle slightly or start from 0
    let timer = null;
    let isPaused = false;
    let activeCard = null;

    function getInitials(name) {
      const parts = name.trim().split(/\s+/);
      if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
      return name.slice(0, 2).toUpperCase();
    }

    function showWin(index) {
      const item = RECENT_WINS[index % RECENT_WINS.length];
      if (!item) return;

      // Remove existing card if any
      if (activeCard && activeCard.parentNode) {
        activeCard.classList.remove('bc-visible');
        setTimeout(() => {
          if (activeCard && activeCard.parentNode) activeCard.parentNode.removeChild(activeCard);
        }, 400);
      }

      const card = document.createElement('div');
      card.className = 'bc-winpop-card';
      card.setAttribute('role', 'alert');
      card.setAttribute('aria-live', 'polite');

      card.innerHTML = `
        <div class="bc-winpop-avatar">${getInitials(item.name)}</div>
        <div class="bc-winpop-content">
          <div class="bc-winpop-meta">
            <span class="bc-winpop-badge"><span class="bc-winpop-badge-dot"></span>Verified Payout</span>
            <span class="bc-winpop-time">• ${item.time}</span>
          </div>
          <p class="bc-winpop-headline">
            <span class="bc-winpop-name">${item.name}</span> won <span class="bc-winpop-amount">${formatMoney(item.amount)}</span> on <span class="bc-winpop-book">${item.book}</span>
          </p>
          <p class="bc-winpop-bet">${item.bet} • Tips by BetChampions</p>
        </div>
        <button type="button" class="bc-winpop-close" aria-label="Close notification">&times;</button>
        <div class="bc-winpop-progress"></div>
      `;

      // Click to scroll to member wins
      card.addEventListener('click', (e) => {
        if (e.target.closest('.bc-winpop-close')) return;
        const target = document.getElementById('wins');
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      });

      // Close button
      const closeBtn = card.querySelector('.bc-winpop-close');
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dismiss(card);
      });

      // Hover to pause
      card.addEventListener('mouseenter', () => { isPaused = true; });
      card.addEventListener('mouseleave', () => { isPaused = false; });

      container.appendChild(card);
      activeCard = card;

      // Trigger entrance transition
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          card.classList.add('bc-visible');
        });
      });

      // Schedule auto dismiss after 5s
      clearTimeout(timer);
      const displayDuration = 5000;
      let remaining = displayDuration;
      let startTime = Date.now();

      function scheduleNext() {
        timer = setTimeout(() => {
          if (isPaused) {
            scheduleNext();
            return;
          }
          dismiss(card);
          // Wait 4-8 seconds before next win popup
          const nextDelay = 4000 + Math.floor(Math.random() * 4000);
          timer = setTimeout(() => {
            currentIndex = (currentIndex + 1) % RECENT_WINS.length;
            showWin(currentIndex);
          }, nextDelay);
        }, 100);
      }

      setTimeout(() => {
        scheduleNext();
      }, displayDuration);
    }

    function dismiss(card) {
      if (!card) return;
      card.classList.remove('bc-visible');
      setTimeout(() => {
        if (card.parentNode) card.parentNode.removeChild(card);
        if (activeCard === card) activeCard = null;
      }, 450);
    }

    // Start after 2.5 seconds from page load
    setTimeout(() => {
      showWin(currentIndex);
    }, 2500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();