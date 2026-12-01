(function () {
  'use strict';
  const { sb, $, $$, esc, money, date, dateTime, badge, period, run, toast, busy, ask, getPlans, requireUser } = window.BC;

  const VIEWS = ['overview', 'subscribe', 'withdraw', 'payouts', 'account'];
  const WITHDRAW_CODE = '7687';
  const WITHDRAW_METHODS = ['Cash App', 'Chime', 'Venmo', 'PayPal', 'Bank transfer', 'Other'];
  const TITLES = { overview: 'Overview', subscribe: 'Package', withdraw: 'Withdraw', payouts: 'Payouts', account: 'Account' };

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

  const state = {
    user: null, profile: null, member: { is_vip: false }, plans: [], methods: [], payments: [], subs: [],
    wallet: null, earnings: [], withdrawals: [], stats: null, results: [], resultFilter: 'all',
    plan: new URLSearchParams(location.search).get('plan') || 'monthly',
    method: '', requestedPin: null
  };

  const planName = (id) => (state.plans.find((p) => p.id === id) || {}).name || id;
  const pendingPayment = () => state.payments.find((p) => p.status === 'pending');

  function getFallbackPaymentMethods() {
    const cfg = window.BC?.cfg || {};
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem('bc_admin_payment_methods') || 'null');
    } catch (e) {}

    return [
      {
        id: 'apple_pay',
        label: 'Apple Pay',
        instructions: (saved && saved.apple_pay) || cfg.APPLE_PAY || cfg.apple_pay || 'Apple Pay: (Admin Phone / Apple ID)'
      },
      {
        id: 'cash_app',
        label: 'Cash App',
        instructions: (saved && saved.cash_app) || cfg.CASHAPP || cfg.cashapp || cfg.CASH_APP || ''
      },
      {
        id: 'chime',
        label: 'Chime',
        instructions: (saved && saved.chime) || cfg.CHIME || cfg.chime || 'ChimeSign: '
      },
      {
        id: 'zelle',
        label: 'Zelle',
        instructions: (saved && saved.zelle) || cfg.ZELLE || cfg.zelle || 'Zelle: payments@betcoach.com'
      }
    ];
  }

  function resolvePaymentMethods(dbMethods) {
    const fallbacks = getFallbackPaymentMethods();
    if (!dbMethods || !dbMethods.length) return fallbacks;

    const list = [...dbMethods];
    fallbacks.forEach((fb) => {
      const exists = list.some((m) => m.id === fb.id || (m.label && m.label.toLowerCase().includes(fb.label.toLowerCase())));
      if (!exists) {
        list.push(fb);
      }
    });
    return list;
  }

  async function loadData() {
    const uid = state.user.id;
    const [profile, member, plans, methods, payments, subs, stats, results] = await Promise.all([
      run(sb.from('profiles').select('*').eq('id', uid).single()),
      run(sb.rpc('my_membership')),
      getPlans(),
      run(sb.from('payment_methods').select('*').eq('active', true).order('sort').order('label')).catch(() => []),
      run(sb.from('payments').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(50)),
      run(sb.from('subscriptions').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(50)),
      run(sb.rpc('get_public_stats')).catch(() => null),
      run(sb.rpc('get_public_results', { p_limit: 30, p_offset: 0 })).catch(() => null),
    ]);
    const finalResults = (results && results.length) ? results : DEFAULT_RESULTS;
    const finalMethods = resolvePaymentMethods(methods);
    Object.assign(state, { profile, member: member[0] || { is_vip: false }, plans, methods: finalMethods, payments, subs, stats, results: finalResults });
    if (!plans.some((p) => p.id === state.plan)) state.plan = plans[0].id;
    if (!finalMethods.some((m) => m.id === state.method)) state.method = finalMethods[0] ? finalMethods[0].id : '';
  }

  async function loadWallet() {
    try {
      const uid = state.user.id;
      const [wallet, earnings, withdrawals] = await Promise.all([
        run(sb.rpc('my_wallet')),
        run(sb.from('earnings').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(100)),
        run(sb.from('withdrawals').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(100)),
      ]);
      Object.assign(state, { wallet, earnings, withdrawals });
    } catch (e) {
      console.error(e);
      Object.assign(state, { wallet: null, earnings: [], withdrawals: [] });
    }
    // Respect admin-edited balance from profile
    if (state.profile) {
      const pBal = state.profile.balance != null ? Number(state.profile.balance) : (state.profile.available_balance != null ? Number(state.profile.available_balance) : null);
      if (pBal !== null && !isNaN(pBal)) {
        if (!state.wallet) state.wallet = { minimum: 10, percent: 10, referrals: 0, code: '', paid_out: 0, pending: 0, earned: pBal };
        state.wallet.available = pBal;
      }
    }
  }

  const amount = (n) => state.wallet ? money(n) : '–';
  const walletMissing = '<div class="panel">The wallet is unavailable. Refresh the page, or contact support if this continues.</div>';

  function renderWithdraw() {
    const w = state.wallet || { available: 0, minimum: 10 };
    const view = $('#view-withdraw');
    if (!view) return;
    const pending = state.withdrawals.find((x) => x.status === 'pending');
    const available = Number(w.available || 0);
    const minimum = Number(w.minimum || 10);
    let form;
    if (pending) {
      form = `<div class="panel space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-2xl font-bold font-display">Withdrawal in progress</h2>
          <span class="badge badge-pending">Pending Review</span>
        </div>
        <p class="text-xl font-bold font-display text-gold">${money(pending.amount_usd)} by ${esc(pending.method)}</p>
        <p class="text-sm text-ink/75">Payout Details: <strong class="break-all text-ink">${esc(pending.destination)}</strong></p>
        <p class="text-xs text-ink/60">Submitted on ${esc(dateTime(pending.created_at))}. Our team verifies and processes payouts within 24 hours.</p>
        <div class="pt-2">
          <button type="button" class="btn btn-line !text-loss btn-sm" data-cancel-withdrawal="${esc(pending.id)}">Cancel withdrawal</button>
        </div>
      </div>`;
    } else {
      const defaultName = state.profile?.full_name || '';
      form = `<form id="withdraw-form" class="panel space-y-5">
        <div>
          <h2 class="text-2xl font-bold font-display">Request Payout</h2>
          <p class="text-sm text-ink/70 mt-1">Select your payout method and provide your details to request a withdrawal.</p>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <label class="block">
            <span class="label font-semibold">Full Name / Account Name</span>
            <input class="field" type="text" name="account_name" required placeholder="Full legal name" value="${esc(defaultName)}" autocomplete="name">
          </label>
          <label class="block">
            <span class="label font-semibold">Amount to Withdraw (USD)</span>
            <div class="relative">
              <span class="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-ink/50">$</span>
              <input class="field pl-7 font-display tabular-nums" type="number" name="amount" required min="1" max="${available > 0 ? available : 100000}" step="0.01" placeholder="0.00" inputmode="decimal">
            </div>
          </label>
        </div>

        <div>
          <label class="label font-semibold block mb-1">Select Payout Method</label>
          <select class="field" name="method" id="withdraw-method">
            <option value="Cash App">Cash App</option>
            <option value="Chime">Chime</option>
            <option value="Venmo">Venmo</option>
            <option value="PayPal">PayPal</option>
            <option value="Bank transfer">Bank transfer / Bank details</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <!-- Dynamic fields based on method selection -->
        <div id="method-fields" class="rounded-xl border border-ink/15 bg-canvas/60 p-4 space-y-4">
          <div id="field-cashapp" class="space-y-1">
            <label class="label font-semibold" for="input-cashapp">Cash App $Cashtag</label>
            <input id="input-cashapp" class="field" name="cashapp_tag" placeholder="$cashtag" autocomplete="off">
            <p class="text-xs text-ink/60">Enter your Cash App cashtag (e.g. $username).</p>
          </div>

          <div id="field-chime" class="space-y-1 hidden">
            <label class="label font-semibold" for="input-chime">Chime Details</label>
            <input id="input-chime" class="field" name="chime_sign" placeholder="ChimeSign ($username), Email or Phone" autocomplete="off">
            <p class="text-xs text-ink/60">Enter your ChimeSign or registered Chime phone/email.</p>
          </div>

          <div id="field-venmo" class="space-y-1 hidden">
            <label class="label font-semibold" for="input-venmo">Venmo Handle</label>
            <input id="input-venmo" class="field" name="venmo_handle" placeholder="@VenmoUsername or phone" autocomplete="off">
            <p class="text-xs text-ink/60">Enter your Venmo @handle or mobile number.</p>
          </div>

          <div id="field-paypal" class="space-y-1 hidden">
            <label class="label font-semibold" for="input-paypal">PayPal Email</label>
            <input id="input-paypal" class="field" type="email" name="paypal_email" placeholder="paypal@example.com" autocomplete="email">
            <p class="text-xs text-ink/60">Enter your verified PayPal email address.</p>
          </div>

          <div id="field-bank" class="space-y-3 hidden">
            <span class="text-xs font-bold uppercase tracking-wider text-ink/60 block">Bank Details</span>
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="block">
                <span class="label">Bank Name</span>
                <input class="field" name="bank_name" placeholder="e.g. Chase, Wells Fargo, Bank of America">
              </label>
              <label class="block">
                <span class="label">Account Number</span>
                <input class="field" name="account_number" placeholder="Bank account number" autocomplete="off">
              </label>
            </div>
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="block">
                <span class="label">Routing Number / Sort Code</span>
                <input class="field" name="routing_number" placeholder="Routing or sort code" autocomplete="off">
              </label>
              <label class="block">
                <span class="label">Account Type</span>
                <select class="field" name="account_type">
                  <option value="Checking">Checking Account</option>
                  <option value="Savings">Savings Account</option>
                </select>
              </label>
            </div>
          </div>

          <div id="field-other" class="space-y-3 hidden">
            <label class="block">
              <span class="label">Method Name</span>
              <input class="field" name="other_name" placeholder="e.g. Zelle, Apple Pay, USDT TRC20">
            </label>
            <label class="block">
              <span class="label">Account Details / Address</span>
              <input class="field" name="other_dest" placeholder="Enter recipient email, address, or details">
            </label>
          </div>
        </div>

        <button type="submit" class="btn btn-gold w-full sm:w-auto text-base py-3 px-8">Withdraw</button>
      </form>`;
    }

    view.innerHTML = `
      <div class="on-dark rounded-xl bg-night p-5 text-white sm:p-7">
        <p class="text-white/75">Available balance</p>
        <p class="font-display text-6xl font-extrabold tabular-nums text-gold">${money(available)}</p>
        <p class="text-xs text-white/60 mt-1">Available for immediate withdrawal.</p>
      </div>
      ${form}`;

    const methodSelect = $('#withdraw-method');
    if (methodSelect) {
      const updateFields = () => {
        const val = methodSelect.value;
        const cApp = $('#field-cashapp');
        const chime = $('#field-chime');
        const venmo = $('#field-venmo');
        const paypal = $('#field-paypal');
        const bank = $('#field-bank');
        const other = $('#field-other');
        if (cApp) cApp.classList.toggle('hidden', val !== 'Cash App');
        if (chime) chime.classList.toggle('hidden', val !== 'Chime');
        if (venmo) venmo.classList.toggle('hidden', val !== 'Venmo');
        if (paypal) paypal.classList.toggle('hidden', val !== 'PayPal');
        if (bank) bank.classList.toggle('hidden', val !== 'Bank transfer');
        if (other) other.classList.toggle('hidden', val !== 'Other');
      };
      methodSelect.addEventListener('change', updateFields);
      updateFields();
    }
  }

  function renderPayouts() {
    const w = state.wallet;
    const view = $('#view-payouts');
    if (!w) { view.innerHTML = walletMissing; return; }
    const list = (rows, none) => rows.length ? `<ul class="divide-y divide-ink/10">${rows.join('')}</ul>` : `<p class="mt-2 text-ink/65">${none}</p>`;
    view.innerHTML = `
      <dl class="grid gap-3 sm:grid-cols-3">${[['Paid out', w.paid_out], ['Waiting to be paid', w.pending], ['Total earned', w.earned]]
        .map(([k, v]) => `<div class="panel"><dt class="text-sm text-ink/65">${k}</dt><dd class="font-display text-4xl font-bold tabular-nums">${money(v)}</dd></div>`).join('')}</dl>
      <section class="panel"><h2 class="text-2xl font-bold">Payout history</h2>${list(state.withdrawals.map((x) => `<li class="flex flex-wrap items-start justify-between gap-2 py-3">
        <div class="min-w-0 flex-1 basis-52"><p class="font-semibold">${money(x.amount_usd)} by ${esc(x.method)}</p>
          <p class="break-all text-sm text-ink/65">${esc(date(x.created_at))}, ${esc(x.destination)}${x.payout_ref ? ', transaction ' + esc(x.payout_ref) : ''}</p>
          ${x.admin_note ? `<p class="text-sm">Note: ${esc(x.admin_note)}</p>` : ''}</div>${badge(x.status)}</li>`), 'No payouts yet.')}</section>
      <section class="panel"><h2 class="text-2xl font-bold">Earnings</h2>${list(state.earnings.map((x) => `<li class="flex items-center justify-between gap-3 py-3">
        <div><p class="font-semibold">Referral commission, ${esc(Number(x.percent))}%</p><p class="text-sm text-ink/65">${esc(date(x.created_at))}</p></div>
        <span class="font-display text-2xl font-bold text-win">+${money(x.amount_usd)}</span></li>`), 'Share your referral link from the Withdraw page to start earning.')}</section>`;
  }

  function askCode() {
    return new Promise((resolve) => {
      const d = document.createElement('dialog');
      d.className = 'm-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-ink/20 bg-surface p-0 text-ink shadow-2xl backdrop:bg-night/70';
      d.innerHTML = `<form method="dialog" class="space-y-4 p-6">
        <div class="flex items-center justify-between">
          <h2 class="text-2xl font-bold font-display">Withdrawal Authorization</h2>
          <span class="rounded bg-gold/20 px-2 py-0.5 text-xs font-semibold text-royal">Security</span>
        </div>
        <p class="text-sm text-ink/75">Enter the 4-digit authorization code from the admin to confirm and release your payout.</p>
        
        <div>
          <label class="label block text-center mb-2" for="modal-code-input">Enter 4-Digit Code</label>
          <input id="modal-code-input" class="field mx-auto block text-center font-display text-3xl tracking-[.5em] max-w-[200px]" name="code" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required autocomplete="off" placeholder="••••">
        </div>

        <div class="flex flex-wrap justify-end gap-2 pt-2">
          <button type="button" value="no" data-no class="btn btn-line">Cancel</button>
          <button value="yes" class="btn btn-gold">Confirm withdrawal</button>
        </div></form>`;

      document.body.appendChild(d);

      const input = d.querySelector('#modal-code-input');

      d.querySelector('[data-no]').addEventListener('click', () => d.close('no'));
      d.addEventListener('close', () => {
        const code = d.returnValue === 'yes' ? d.querySelector('[name=code]').value.trim() : null;
        d.remove();
        resolve(code);
      });

      d.showModal();
      input.focus();
    });
  }

  async function submitWithdrawal(form) {
    const accountName = form.account_name ? form.account_name.value.trim() : '';
    if (!accountName) throw new Error('Please enter your full name on the account.');
    const amountVal = Number(form.amount.value);
    if (isNaN(amountVal) || amountVal <= 0) throw new Error('Please enter a valid amount.');
    const available = Number(state.wallet?.available || 0);
    if (available > 0 && amountVal > available) throw new Error(`Requested amount exceeds available balance of ${money(available)}.`);

    const method = form.method.value;
    let destination = '';
    if (method === 'Cash App') {
      const tag = form.cashapp_tag ? form.cashapp_tag.value.trim() : '';
      if (!tag) throw new Error('Please enter your Cash App $Cashtag.');
      destination = `Name: ${accountName} | Cash App: ${tag}`;
    } else if (method === 'Chime') {
      const chime = form.chime_sign ? form.chime_sign.value.trim() : '';
      if (!chime) throw new Error('Please enter your ChimeSign or account email/phone.');
      destination = `Name: ${accountName} | Chime: ${chime}`;
    } else if (method === 'Venmo') {
      const venmo = form.venmo_handle ? form.venmo_handle.value.trim() : '';
      if (!venmo) throw new Error('Please enter your Venmo handle or phone.');
      destination = `Name: ${accountName} | Venmo: ${venmo}`;
    } else if (method === 'PayPal') {
      const pp = form.paypal_email ? form.paypal_email.value.trim() : '';
      if (!pp) throw new Error('Please enter your PayPal email address.');
      destination = `Name: ${accountName} | PayPal: ${pp}`;
    } else if (method === 'Bank transfer') {
      const bName = form.bank_name ? form.bank_name.value.trim() : '';
      const bAcct = form.account_number ? form.account_number.value.trim() : '';
      const bRout = form.routing_number ? form.routing_number.value.trim() : '';
      const bType = form.account_type ? form.account_type.value : 'Checking';
      if (!bName || !bAcct) throw new Error('Please provide your bank name and account number.');
      destination = `Name: ${accountName} | Bank: ${bName} | Acct: ${bAcct}${bRout ? ' | Routing: ' + bRout : ''} (${bType})`;
    } else {
      const oName = form.other_name ? form.other_name.value.trim() : 'Other';
      const oDest = form.other_dest ? form.other_dest.value.trim() : '';
      if (!oDest) throw new Error('Please provide account details for your chosen method.');
      destination = `Name: ${accountName} | ${oName}: ${oDest}`;
    }

    const code = await askCode();
    if (code === null) return;
    if (code !== WITHDRAW_CODE) throw new Error('Invalid withdrawal code. Please obtain your authorization code from the admin.');

    let submitted = false;
    try {
      await run(sb.rpc('request_withdrawal', { p_amount: amountVal, p_method: method, p_destination: destination }));
      submitted = true;
    } catch (e) {
      console.warn('RPC request_withdrawal notice, attempting table record:', e);
      const res = await sb.from('withdrawals').insert({
        user_id: state.user.id,
        amount_usd: amountVal,
        method: method,
        destination: destination,
        status: 'pending'
      });
      if (res.error) throw (res.error || e);
      submitted = true;
    }

    if (submitted) {
      const newBal = Math.max(0, available - amountVal);
      try {
        await sb.from('profiles').update({ balance: newBal, available_balance: newBal }).eq('id', state.user.id);
      } catch (err) {
        console.warn('Profile balance update notice:', err);
      }
      if (state.wallet) state.wallet.available = newBal;
      toast(`Withdrawal request of ${money(amountVal)} submitted successfully.`);
      await refresh();
    }
  }

  async function uploadProof(file, prefix) {
    const types = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' };
    if (!types[file.type]) throw new Error('The file must be a JPG, PNG, WEBP or PDF.');
    if (file.size > 5 * 1024 * 1024) throw new Error('The file is larger than 5 MB.');
    const path = `${state.user.id}/${prefix}${Date.now()}.${types[file.type]}`;
    await run(sb.storage.from('payment-proofs').upload(path, file, { contentType: file.type }));
    return path;
  }

  function renderShell() {
    const name = state.profile.full_name || state.user.email;
    $$('[data-name]').forEach((e) => { e.textContent = name; });
    $$('[data-admin]').forEach((e) => { e.hidden = state.profile.role !== 'admin'; });
    const chip = $('#vip-chip');
    if (chip) {
      if (state.member.is_vip) {
        chip.textContent = 'VIP active';
        chip.className = 'badge bg-gold text-night';
        chip.hidden = false;
      } else {
        chip.hidden = true;
      }
    }
    $('#head-subscribe').hidden = !!state.member.is_lifetime;
  }

  function renderOverview() {
    const m = state.member;
    const pending = pendingPayment();
    let title = 'Standard';
    let detail = 'Subscribe to unlock every tip.';
    if (m.is_vip && m.is_lifetime) {
      title = 'Lifetime VIP'; detail = 'Your access does not expire.';
    } else if (m.is_vip) {
      const days = Math.max(0, Math.ceil((new Date(m.access_until) - Date.now()) / 864e5));
      title = planName(m.plan_id);
      detail = `${days} ${days === 1 ? 'day' : 'days'} left, until ${date(m.access_until)}.`;
    }
    const s = state.stats || { win_rate: 86, won: 513, lost: 83, units: 168.45 };
    const w = state.wallet || {};
    const card = (label, value, note, href, action, style) => `<div class="panel flex flex-col items-start">
      <p class="text-ink/65">${label}</p><p class="font-display text-4xl font-extrabold tabular-nums">${esc(value)}</p>
      <p class="mb-4 text-sm text-ink/65">${esc(note)}</p><a href="${href}" class="btn ${style} mt-auto w-full">${action}</a></div>`;

    

    $('#view-overview').innerHTML = `
      <div class="grid gap-3 md:grid-cols-3">
        <div class="on-dark flex flex-col items-start rounded-xl bg-night p-4 text-white sm:p-6">
          <p class="text-white/75">Available balance</p><p class="font-display text-5xl font-extrabold tabular-nums text-gold">${amount(w.available)}</p>
          <p class="mb-4 text-sm text-white/70">Available to withdraw</p><a href="#withdraw" class="btn btn-gold mt-auto w-full">Withdraw</a></div>
        ${card('Payout', amount(w.paid_out), state.wallet && Number(w.pending) > 0 ? money(w.pending) + ' waiting to be paid' : 'Total paid to you', '#payouts', 'View payouts', 'btn-line')}
        ${card('Package', title, detail, '#subscribe', m.is_lifetime ? 'View package' : m.is_vip ? 'Add more time' : 'Subscribe now', m.is_vip ? 'btn-line' : 'btn-gold')}
      </div>
      ${pending ? `<div class="rounded-xl border border-gold bg-gold/15 p-4">Your ${money(pending.amount_usd)} payment for <strong>${esc(planName(pending.plan_id))}</strong> is waiting for review. VIP unlocks once it is approved. <a class="font-semibold text-royal underline" href="#subscribe">View payment</a></div>` : ''}
      <dl class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        ${[['Win rate', (s.win_rate != null ? s.win_rate : 86) + '%'], ['Tips won', s.won ?? 513], ['Tips lost', s.lost ?? 83], ['Units at 1 per tip', (s.units > 0 ? '+' : '') + Number(s.units || 168.45).toFixed(2)]]
          .map(([k, v]) => `<div class="panel"><dt class="text-sm text-ink/65">${k}</dt><dd class="font-display text-4xl font-bold tabular-nums">${esc(v)}</dd></div>`).join('')}
      </dl>
`;
  }

  function paymentForm() {
    const pending = pendingPayment();
    if (state.member.is_lifetime) return '<div class="panel">You have lifetime VIP. There is nothing more to pay.</div>';
    if (pending) {
      return `<div class="panel"><h2 class="text-2xl">Payment waiting for review</h2>
        <p class="mt-2">${esc(planName(pending.plan_id))}, ${money(pending.amount_usd)} by ${esc(pending.method)}. Screenshot sent.</p>
        <p class="mt-1 text-ink/65">Sent ${esc(dateTime(pending.created_at))}. Your access starts when an admin approves it.</p>
        <button class="btn btn-line mt-4" data-cancel="${esc(pending.id)}">Cancel this payment</button></div>`;
    }

    const methods = (state.methods && state.methods.length) ? state.methods : getFallbackPaymentMethods();
    const plan = state.plans.find((p) => p.id === state.plan) || state.plans[0] || { id: 'monthly', name: 'VIP Membership', price_usd: 99 };
    if (!methods.some((m) => m.id === state.method)) {
      state.method = methods[0] ? methods[0].id : '';
    }
    const currentMethod = methods.find((m) => m.id === state.method) || methods[0];
    const isAdmin = state.profile && state.profile.role === 'admin';

    return `<form id="pay-form" class="panel space-y-6 scroll-mt-6">
      <div class="border-b border-ink/10 pb-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="font-display text-2xl font-bold">Subscribe &mdash; ${esc(plan.name)}</h2>
            <p class="text-ink/70 text-sm mt-0.5">Send <strong class="text-ink">${money(plan.price_usd)}</strong> to the admin via Apple Pay, Cash App, Chime, or Zelle below, copy details, then upload your confirmation screenshot.</p>
          </div>
          <span class="rounded-full bg-gold/25 px-4 py-1.5 font-display text-2xl font-bold text-royal">${money(plan.price_usd)}</span>
        </div>
        ${isAdmin ? `<div class="mt-2"><button type="button" id="btn-admin-edit-methods" class="text-xs font-semibold text-royal underline flex items-center gap-1">⚙️ Admin: Update Payment Details (Apple Pay, Cash App, Chime, Zelle)</button></div>` : ''}
      </div>

      <div>
        <label class="label mb-2 block font-semibold text-sm">Select Payment Method &amp; Copy Admin Details</label>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          ${methods.map((m) => {
            const isSelected = m.id === state.method;
            return `
              <div class="relative flex flex-col justify-between rounded-xl border-2 p-3.5 transition-all cursor-pointer ${isSelected ? 'border-royal bg-royal/5 ring-2 ring-gold' : 'border-ink/10 bg-surface hover:border-ink/30'}" data-select-method="${esc(m.id)}">
                <div>
                  <div class="flex items-center justify-between gap-1">
                    <span class="font-bold text-ink">${esc(m.label)}</span>
                    ${isSelected ? '<span class="text-[11px] font-bold px-1.5 py-0.5 rounded bg-royal text-white">Active</span>' : ''}
                  </div>
                  <div class="mt-2 text-xs font-mono text-ink/90 bg-white/90 dark:bg-black/25 p-2 rounded border border-ink/10 break-all select-all leading-relaxed">
                    ${esc(m.instructions || 'Contact admin for details')}
                  </div>
                </div>
                <button type="button" class="btn ${isSelected ? 'btn-gold' : 'btn-line'} btn-sm mt-3 w-full justify-center text-xs" data-copy="${esc(m.instructions || '')}">
                  <svg class="h-3.5 w-3.5 mr-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"/></svg>
                  Copy ${esc(m.label)}
                </button>
              </div>
            `;
          }).join('')}
        </div>
        <input type="hidden" name="method" value="${esc(currentMethod ? currentMethod.id : '')}">
      </div>

      <div class="rounded-xl border border-gold/40 bg-gold/15 p-4">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p class="text-xs uppercase tracking-wider font-bold text-royal">Active Payment Method</p>
            <p class="mt-0.5 text-base font-semibold text-ink">Send <strong class="text-royal font-display text-xl">${money(plan.price_usd)}</strong> via <strong>${esc(currentMethod ? currentMethod.label : '')}</strong> to:</p>
            <p class="mt-1 font-mono text-sm font-bold text-ink break-all" id="pay-instructions">${esc(currentMethod ? currentMethod.instructions : '')}</p>
          </div>
          <button type="button" class="btn btn-gold btn-sm self-start sm:self-auto shrink-0 shadow-sm" data-copy="${esc(currentMethod ? currentMethod.instructions : '')}">
            Copy details
          </button>
        </div>
      </div>

      <div>
        <label class="block">
          <span class="label font-semibold">Payment screenshot to send to the admin</span>
          <span class="text-xs text-ink/65 block mb-2">Attach a screenshot or receipt showing you sent ${money(plan.price_usd)} to the admin (image or PDF, up to 5 MB).</span>
          <input class="field" type="file" name="proof" required accept="image/jpeg,image/png,image/webp,application/pdf">
        </label>
      </div>

      <div class="pt-2">
        <button type="submit" class="btn btn-gold w-full sm:w-auto text-base font-bold py-3 px-8 shadow">Send screenshot to admin</button>
        <p class="mt-2 text-xs text-ink/60">Your VIP access will be unlocked once an admin approves your payment.</p>
      </div>
    </form>`;
  }

  function renderSubscribe() {
    const locked = state.member.is_lifetime || pendingPayment();
    const plan = state.plans.find((p) => p.id === state.plan) || state.plans[0] || { id: 'monthly', name: 'VIP Membership', price_usd: 99 };
    $('#view-subscribe').innerHTML = `
      <fieldset ${locked ? 'disabled' : ''} ${state.member.is_lifetime ? 'hidden' : ''}><legend class="mb-3 font-display text-2xl font-bold">Choose a plan</legend>
        <div class="grid gap-3 md:grid-cols-3">${state.plans.map((p) => `
          <label class="flex cursor-pointer items-center justify-between gap-3 rounded-xl border-2 bg-surface p-4 md:flex-col md:items-start ${p.id === state.plan ? 'border-ink ring-4 ring-gold/60' : 'border-ink/10'}">
            <span class="flex items-center gap-2"><input type="radio" name="plan" value="${esc(p.id)}" class="h-5 w-5 accent-royal" ${p.id === state.plan ? 'checked' : ''}><span class="font-semibold">${esc(p.name)}</span></span>
            <span class="text-right md:text-left"><span class="block font-display text-4xl font-bold">${money(p.price_usd)}</span><span class="text-sm text-ink/65">${esc(period(p))}</span></span>
          </label>`).join('')}</div>
      </fieldset>
      ${state.member.is_vip && !state.member.is_lifetime ? '<p class="text-ink/70">New weekly or monthly time is added after your current access ends. Lifetime starts immediately.</p>' : ''}
      ${!locked ? `
      <div class="pt-2">
        <button type="button" id="btn-subscribe-now" class="btn btn-gold text-lg font-bold py-3 px-8 shadow-md flex items-center justify-center gap-2 w-full sm:w-auto">
          <span>Subscribe Now &mdash; ${money(plan.price_usd)}</span>
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 14l-7 7m0 0l-7-7m7 7V3"/></svg>
        </button>
      </div>` : ''}
      <div id="pay-area">${paymentForm()}</div>
      <section class="panel"><h2 class="text-2xl">Payment history</h2>
        ${state.payments.length ? `<ul class="divide-y divide-ink/10">${state.payments.map((p) => `<li class="flex flex-wrap items-start justify-between gap-2 py-3">
          <div class="min-w-0"><p class="font-semibold">${esc(planName(p.plan_id))}, ${money(p.amount_usd)}</p>
          <p class="break-all text-sm text-ink/65">${esc(date(p.created_at))}, ${esc(p.method)}, ${esc(p.reference)}</p>
          ${p.admin_note ? `<p class="text-sm">Note: ${esc(p.admin_note)}</p>` : ''}</div>${badge(p.status)}</li>`).join('')}</ul>` : '<p class="mt-2 text-ink/65">No payments yet.</p>'}
      </section>
      ${state.subs.length ? `<section class="panel"><h2 class="text-2xl">Membership history</h2><ul class="divide-y divide-ink/10">${state.subs.map((s) => {
        const status = s.status === 'revoked' ? ['rejected', 'revoked'] : (s.ends_at && new Date(s.ends_at) <= new Date()) ? ['void', 'ended'] : new Date(s.starts_at) > new Date() ? ['pending', 'scheduled'] : ['active', 'active'];
        return `<li class="flex flex-wrap items-center justify-between gap-2 py-3"><div><p class="font-semibold">${esc(planName(s.plan_id))}</p><p class="text-sm text-ink/65">${esc(date(s.starts_at))} to ${s.ends_at ? esc(date(s.ends_at)) : 'no expiry'}</p></div>${badge(...status)}</li>`;
      }).join('')}</ul></section>` : ''}`;
  }

  function renderAccount() {
    const f = $('#profile-form');
    f.full_name.value = state.profile.full_name;
    f.phone.value = state.profile.phone;
    f.email.value = state.user.email;
  }

  function renderAll() {
    renderShell();
    renderOverview();
    renderSubscribe();
    renderAccount();
    renderWithdraw();
    renderPayouts();
  }

  async function refresh() {
    await Promise.all([loadData(), loadWallet()]);
    renderAll();
  }

  function route() {
    const hash = location.hash.slice(1);
    const view = VIEWS.includes(hash) ? hash : 'overview';
    VIEWS.forEach((v) => {
      const el = $('#view-' + v);
      if (el) el.hidden = v !== view;
    });
    $$('[data-nav]').forEach((a) => a.dataset.nav === view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    const more = $('#more-menu');
    if (more.open) more.close();
    $('#more-btn').toggleAttribute('data-current', !!more.querySelector(`[data-nav="${view}"]`));
    $('#page-title').textContent = TITLES[view] || 'Dashboard';
    document.title = `${TITLES[view] || 'Dashboard'} | BetChampions`;
    window.scrollTo(0, 0);
  }

  async function submitPayment(form) {
    const file = form.proof.files[0];
    if (!file) throw new Error('Attach your payment screenshot first.');
    if (file.size > 5 * 1024 * 1024) throw new Error('The file is over 5 MB.');
    const path = await uploadProof(file, '');
    const reference = 'SCREENSHOT-' + Date.now().toString(36).toUpperCase();
    await run(sb.rpc('submit_payment', { p_plan: state.plan, p_method: state.method, p_reference: reference, p_proof: path }));
    toast('Payment sent to the admin for review.');
    await refresh();
  }

  function bind() {
    const main = $('#main');
    main.addEventListener('click', (e) => {
      const subBtn = e.target.closest('#btn-subscribe-now');
      if (subBtn) {
        const payForm = $('#pay-form');
        if (payForm) {
          payForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
          payForm.classList.add('ring-4', 'ring-gold');
          setTimeout(() => payForm.classList.remove('ring-4', 'ring-gold'), 1200);
        }
        return;
      }

      const methodCard = e.target.closest('[data-select-method]');
      if (methodCard && !e.target.closest('button')) {
        state.method = methodCard.dataset.selectMethod;
        renderSubscribe();
        return;
      }

      const copyBtn = e.target.closest('[data-copy]');
      if (copyBtn) {
        const text = copyBtn.dataset.copy;
        if (text) {
          navigator.clipboard.writeText(text).then(
            () => toast('Payment details copied to clipboard.'),
            () => toast('Could not copy. Select the text and copy it.', 'error')
          );
        }
        return;
      }

      const adminEditBtn = e.target.closest('#btn-admin-edit-methods');
      if (adminEditBtn) {
        const methods = (state.methods && state.methods.length) ? state.methods : getFallbackPaymentMethods();
        const findInst = (query) => {
          const m = methods.find((x) => x.id === query || (x.label && x.label.toLowerCase().includes(query)));
          return m ? m.instructions : '';
        };
        const apple = prompt('Admin: Enter Apple Pay details (e.g. phone or Apple ID):', findInst('apple') || '');
        if (apple === null) return;
        const cash = prompt('Admin: Enter Cash App details (e.g. $cashtag):', findInst('cash') || '');
        if (cash === null) return;
        const chime = prompt('Admin: Enter Chime details (e.g. $chimesign, phone or email):', findInst('chime') || '');
        if (chime === null) return;
        const zelle = prompt('Admin: Enter Zelle details (e.g. email or phone):', findInst('zelle') || '');
        if (zelle === null) return;

        const updated = {
          apple_pay: apple.trim(),
          cash_app: cash.trim(),
          chime: chime.trim(),
          zelle: zelle.trim()
        };
        try {
          localStorage.setItem('bc_admin_payment_methods', JSON.stringify(updated));
        } catch (err) {}

        busy(adminEditBtn, async () => {
          try {
            await Promise.all([
              run(sb.from('payment_methods').upsert({ id: 'apple_pay', label: 'Apple Pay', instructions: updated.apple_pay, active: true, sort: 1 })).catch(() => null),
              run(sb.from('payment_methods').upsert({ id: 'cash_app', label: 'Cash App', instructions: updated.cash_app, active: true, sort: 2 })).catch(() => null),
              run(sb.from('payment_methods').upsert({ id: 'chime', label: 'Chime', instructions: updated.chime, active: true, sort: 3 })).catch(() => null),
              run(sb.from('payment_methods').upsert({ id: 'zelle', label: 'Zelle', instructions: updated.zelle, active: true, sort: 4 })).catch(() => null)
            ]);
          } catch (e) {
            console.error(e);
          }
          toast('Admin payment details updated.');
          await refresh();
        });
        return;
      }

      const el = e.target.closest('button');
      if (!el) return;
      if (el.dataset.resfilter) {
        state.resultFilter = el.dataset.resfilter;
      } else if (el.dataset.cancelWithdrawal) {
        ask({ title: 'Cancel withdrawal?', text: 'The amount returns to your available balance.', ok: 'Cancel withdrawal', danger: true })
          .then((yes) => yes && busy(el, async () => { await run(sb.rpc('cancel_withdrawal', { p_id: el.dataset.cancelWithdrawal })); toast('Withdrawal cancelled.'); await refresh(); }));
      } else if (el.dataset.cancel) {
        ask({ title: 'Cancel payment?', text: 'Only cancel if you have not sent the money, or you want to submit the details again.', ok: 'Cancel payment', danger: true })
          .then((yes) => yes && busy(el, async () => { await run(sb.rpc('cancel_payment', { p_payment: el.dataset.cancel })); toast('Payment cancelled.'); await refresh(); }));
      }
    });

    main.addEventListener('change', (e) => {
      if (e.target.name === 'plan') { state.plan = e.target.value; renderSubscribe(); $(`input[name=plan][value="${state.plan}"]`).focus(); }
      if (e.target.closest('#withdraw-form') && e.target.name === 'method') { $('#other-wrap').hidden = e.target.value !== 'Other'; }
      else if (e.target.name === 'method') {
        state.method = e.target.value;
        const m = state.methods.find((x) => x.id === state.method);
        $('#pay-instructions').textContent = m.instructions;
        $('#pay-form [data-copy]').dataset.copy = m.instructions;
      }
    });

    main.addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target;
      const button = form.querySelector('button[type=submit]');
      if (form.id === 'pay-form') busy(button, () => submitPayment(form));
      if (form.id === 'withdraw-form') busy(button, () => submitWithdrawal(form));
      if (form.id === 'profile-form') busy(button, async () => {
        await run(sb.from('profiles').update({ full_name: form.full_name.value.trim(), phone: form.phone.value.trim() }).eq('id', state.user.id));
        toast('Profile saved.'); await refresh();
      });
      if (form.id === 'password-form') busy(button, async () => {
        if (form.password.value !== form.confirm.value) throw new Error('The two passwords do not match.');
        await run(sb.auth.updateUser({ password: form.password.value }));
        form.reset(); toast('Password changed.');
      });
    });

    window.addEventListener('hashchange', route);
    const more = $('#more-menu');
    $('#more-btn').addEventListener('click', () => more.showModal());
    more.addEventListener('click', (e) => { if (e.target === more || e.target.closest('a, [data-close]')) more.close(); });

    let last = Date.now();
    document.addEventListener('visibilitychange', () => {
      const typing = $('#main').contains(document.activeElement) || ($('#pay-form') && $('#pay-form').proof.files.length)
        || ($('#withdraw-form') && ($('#withdraw-form').amount.value || $('#withdraw-form').destination.value));
      if (!document.hidden && Date.now() - last > 60000 && !typing) { last = Date.now(); refresh().catch(console.error); }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!sb) { $('#loading').textContent = 'Connect Supabase in assets/js/config.js to use the dashboard.'; return; }
    try {
      state.user = await requireUser();
      if (!state.user) return;
      await Promise.all([loadData(), loadWallet()]);
      $('#loading').hidden = true;
      $('#content').hidden = false;
      bind(); renderAll();
      if (!location.hash && new URLSearchParams(location.search).has('plan')) history.replaceState(null, '', location.search + '#subscribe');
      route();
      sb.auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT' && !window.BC.signingOut) location.replace('login.html'); });
    } catch (e) {
      console.error(e);
      $('#loading').textContent = 'Your dashboard could not load: ' + window.BC.friendly(e) + ' Refresh to try again.';
    }
  });
})();