(function () {
  'use strict';
  const { sb, $, $$, esc, money, date, dateTime, badge, empty, run, toast, busy, ask, getPlans, requireUser, platformOptions } = window.BC;
  const VIEWS = ['payments', 'tips', 'members', 'stories', 'payouts', 'methods'];
  const TITLES = { payments: 'Payments', tips: 'Manage tips', members: 'Members', stories: 'Testimonials', payouts: 'Payouts', methods: 'Payment methods' };
  const state = { plans: [], payments: [], tips: [], members: [], methods: [], stories: [], storyFilter: 'pending', payouts: [], payoutFilter: 'pending', payFilter: 'pending', tipFilter: 'pending', search: '' };
  const planName = (id) => (state.plans.find((p) => p.id === id) || {}).name || id;

  async function loadOverview() {
    const o = await run(sb.rpc('admin_overview'));
    $('#overview').innerHTML = [['Members', o.members], ['Active VIP', o.vip], ['Waiting for review', o.pending], ['Approved revenue', money(o.revenue)]]
      .map(([k, v]) => `<div class="panel"><dt class="text-sm text-ink/65">${k}</dt><dd class="font-display text-4xl font-bold tabular-nums">${esc(v)}</dd></div>`).join('');
  }

  const chips = (name, options, current) => options.map((o) => `<button type="button" class="chip capitalize" data-${name}="${o}" aria-pressed="${o === current}">${o}</button>`).join('');

  async function loadPayments() {
    let q = sb.from('payments').select('*, profiles(email, full_name)').order('created_at', { ascending: state.payFilter === 'pending' }).limit(100);
    if (state.payFilter !== 'all') q = q.eq('status', state.payFilter);
    state.payments = await run(q);
    $('#pay-filters').innerHTML = chips('payfilter', ['pending', 'approved', 'rejected', 'all'], state.payFilter);
    $('#pay-list').innerHTML = state.payments.length ? state.payments.map((p) => `<article class="panel">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0"><h3 class="text-2xl">${esc(planName(p.plan_id))}, ${money(p.amount_usd)}</h3>
          <p class="break-all">${esc(p.profiles?.full_name)} (${esc(p.profiles?.email)})</p></div>${badge(p.status)}</div>
      <dl class="mt-3 grid gap-2 text-sm sm:grid-cols-3">
        <div><dt class="text-ink/60">Method</dt><dd class="font-semibold">${esc(p.method)}</dd></div>
        <div><dt class="text-ink/60">Reference</dt><dd class="break-all font-semibold">${esc(p.reference)}</dd></div>
        <div><dt class="text-ink/60">Sent</dt><dd class="font-semibold">${esc(dateTime(p.created_at))}</dd></div>
      </dl>
      ${p.admin_note ? `<p class="mt-2 text-sm">Note: ${esc(p.admin_note)}</p>` : ''}
      <div class="mt-4 flex flex-wrap gap-2">
        ${p.proof_path ? `<button class="btn btn-line btn-sm" data-proof="${esc(p.proof_path)}">View receipt</button>` : '<span class="self-center text-sm text-ink/60">No receipt attached</span>'}
        ${p.status === 'pending' ? `<button class="btn btn-win btn-sm" data-review="approve" data-id="${esc(p.id)}">Approve</button>
          <button class="btn btn-loss btn-sm" data-review="reject" data-id="${esc(p.id)}">Reject</button>` : ''}
      </div></article>`).join('') : empty(state.payFilter === 'pending' ? 'No payments are waiting for review.' : 'No payments here.');
  }

  async function loadTips() {
    let q = sb.from('tips').select('*').order('kickoff', { ascending: state.tipFilter === 'pending' }).limit(100);
    q = state.tipFilter === 'pending' ? q.eq('status', 'pending') : q.neq('status', 'pending');
    state.tips = await run(q);
    $('#tip-filters').innerHTML = chips('tipfilter', ['pending', 'settled'], state.tipFilter);
    $('#tip-list').innerHTML = state.tips.length ? state.tips.map((t) => `<article class="panel">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="min-w-0"><h3 class="text-xl">${esc(t.home_team)} vs ${esc(t.away_team)}</h3>
          <p class="text-sm text-ink/65">${esc(t.sport)}${t.league ? ', ' + esc(t.league) : ''}, ${esc(dateTime(t.kickoff))}, ${t.is_vip ? 'VIP' : 'free'}${t.sportsbook ? ', ' + esc(t.sportsbook) : ''}</p>
          <p class="mt-1 font-semibold">${esc(t.pick)} at ${Number(t.odds).toFixed(2)}</p></div>${badge(t.status)}</div>
      <div class="mt-3 flex flex-wrap gap-2">
        ${t.status === 'pending'
          ? ['won', 'lost', 'void'].map((s) => `<button class="btn btn-sm ${s === 'won' ? 'btn-win' : s === 'lost' ? 'btn-loss' : 'btn-line'}" data-settle="${s}" data-id="${esc(t.id)}">Mark ${s}</button>`).join('')
          : `<button class="btn btn-line btn-sm" data-settle="pending" data-id="${esc(t.id)}">Reopen</button>`}
        <button class="btn btn-line btn-sm" data-edit="${esc(t.id)}">Edit</button>
        <button class="btn btn-line btn-sm !text-loss" data-delete="${esc(t.id)}">Delete</button>
      </div></article>`).join('') : empty(state.tipFilter === 'pending' ? 'No open tips. Add one with the form.' : 'No settled tips yet.');
  }

  async function loadStories() {
    let q = sb.from('testimonials').select('*, profiles(email, full_name)').order('created_at', { ascending: state.storyFilter === 'pending' }).limit(100);
    if (state.storyFilter !== 'all') q = q.eq('status', state.storyFilter);
    state.stories = await run(q);
    $('#story-filters').innerHTML = chips('storyfilter', ['pending', 'approved', 'rejected', 'all'], state.storyFilter);
    $('#story-list').innerHTML = state.stories.length ? state.stories.map((s) => `<article class="panel">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0"><h3 class="text-2xl">${esc(s.display_name)}, ${esc(s.platform)}</h3>
          <p class="break-all text-sm text-ink/65">${esc(s.profiles?.full_name)} (${esc(s.profiles?.email)})</p></div>${badge(s.status)}</div>
      <p class="mt-2 font-semibold">${s.amount_won ? `Claims ${money(s.amount_won)} won on ${esc(date(s.won_on + 'T12:00:00'))}` : 'No amount claimed'}</p>
      <p class="mt-2 whitespace-pre-line break-words">${esc(s.message)}</p>
      <div class="mt-4 flex flex-wrap gap-2">
        ${s.proof_path ? `<button class="btn btn-line btn-sm" data-proof="${esc(s.proof_path)}">View proof</button>` : ''}
        ${s.status === 'pending' ? `<button class="btn btn-win btn-sm" data-story="approve" data-id="${esc(s.id)}">Publish</button>
          <button class="btn btn-loss btn-sm" data-story="reject" data-id="${esc(s.id)}">Reject</button>` : ''}
        ${s.status === 'approved' ? `<button class="btn btn-line btn-sm !text-loss" data-story="reject" data-id="${esc(s.id)}">Unpublish</button>` : ''}
      </div></article>`).join('') : empty(state.storyFilter === 'pending' ? 'No testimonials are waiting for review.' : 'No testimonials here.');
  }

  async function loadPayouts() {
    let q = sb.from('withdrawals').select('*, profiles(email, full_name)').order('created_at', { ascending: state.payoutFilter === 'pending' }).limit(100);
    if (state.payoutFilter !== 'all') q = q.eq('status', state.payoutFilter);
    const [rows, settings] = await Promise.all([run(q), run(sb.from('referral_settings').select('*').single())]);
    state.payouts = rows;
    const f = $('#referral-form');
    if (!f.contains(document.activeElement)) { f.percent.value = settings.commission_percent; f.minimum.value = settings.min_withdrawal; }
    $('#payout-filters').innerHTML = chips('payoutfilter', ['pending', 'paid', 'rejected', 'all'], state.payoutFilter);
    $('#payout-list').innerHTML = rows.length ? rows.map((w) => `<article class="panel">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0"><h3 class="text-2xl">${money(w.amount_usd)} by ${esc(w.method)}</h3>
          <p class="break-all text-sm text-ink/65">${esc(w.profiles?.full_name)} (${esc(w.profiles?.email)}), ${esc(dateTime(w.created_at))}</p></div>${badge(w.status)}</div>
      <p class="mt-2">Send to <strong class="break-all">${esc(w.destination)}</strong></p>
      ${w.payout_ref ? `<p class="break-all text-sm">Transaction ${esc(w.payout_ref)}</p>` : ''}${w.admin_note ? `<p class="text-sm">Note: ${esc(w.admin_note)}</p>` : ''}
      ${w.status === 'pending' ? `<div class="mt-4 flex flex-wrap gap-2"><button class="btn btn-line btn-sm" data-copy="${esc(w.destination)}">Copy address</button>
        <button class="btn btn-win btn-sm" data-payout="paid" data-id="${esc(w.id)}">Mark paid</button>
        <button class="btn btn-loss btn-sm" data-payout="reject" data-id="${esc(w.id)}">Reject</button></div>` : ''}</article>`).join('')
      : empty(state.payoutFilter === 'pending' ? 'No withdrawals are waiting to be paid.' : 'No withdrawals here.');
  }

  function resetTipForm() {
    const f = $('#tip-form');
    f.reset(); f.id_.value = '';
    $('#tip-form-title').textContent = 'Add a tip';
    $('#tip-save').textContent = 'Publish tip';
    $('#tip-cancel').hidden = true;
  }

  function editTip(t) {
    const f = $('#tip-form');
    f.id_.value = t.id;
    ['sport', 'league', 'home_team', 'away_team', 'pick', 'odds', 'booking_code', 'analysis', 'sportsbook'].forEach((k) => { f.elements[k].value = t[k]; });
    const d = new Date(t.kickoff);
    f.kickoff.value = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    f.is_vip.checked = t.is_vip;
    $('#tip-form-title').textContent = 'Edit tip';
    $('#tip-save').textContent = 'Save changes';
    $('#tip-cancel').hidden = false;
    f.scrollIntoView({ block: 'start' });
    f.home_team.focus({ preventScroll: true });
  }

  async function saveTip(f) {
    const text = (k) => f.elements[k].value.trim();
    const row = {
      sport: text('sport'), league: text('league'), home_team: text('home_team'), away_team: text('away_team'),
      pick: text('pick'), odds: Number(f.odds.value), booking_code: text('booking_code'), analysis: text('analysis'),
      kickoff: new Date(f.kickoff.value).toISOString(), is_vip: f.is_vip.checked, sportsbook: f.sportsbook.value,
    };
    if (!row.sport || !row.home_team || !row.away_team || !row.pick) throw new Error('Fill in sport, both teams and the pick.');
    const id = f.id_.value;
    await run(id ? sb.from('tips').update(row).eq('id', id).select().single() : sb.from('tips').insert(row));
    toast(id ? 'Changes saved.' : 'Tip published.');
    resetTipForm(); await loadTips();
  }

  async function loadMembers() {
    let q = sb.from('profiles').select('*, subscriptions(*)', { count: 'exact' }).order('created_at', { ascending: false }).limit(50);
    // Remove characters that have a special meaning in PostgREST filters.
    const term = state.search.replace(/[,()%*\\"]/g, ' ').trim();
    if (term) q = q.or(`email.ilike.%${term}%,full_name.ilike.%${term}%`);
    const res = await q;
    if (res.error) throw res.error;
    state.members = res.data;
    $('#member-count').textContent = `Showing ${res.data.length} of ${res.count} ${res.count === 1 ? 'member' : 'members'}`;
    const now = Date.now();
    $('#member-list').innerHTML = res.data.length ? res.data.map((m) => {
      const live = (m.subscriptions || []).filter((s) => s.status === 'active' && (!s.ends_at || new Date(s.ends_at) > now));
      const lifetime = live.some((s) => !s.ends_at);
      const until = live.reduce((a, s) => Math.max(a, new Date(s.ends_at || 0).getTime()), 0);
      const label = lifetime ? 'Lifetime VIP' : live.length ? `VIP until ${date(until)}` : 'Free';
      return `<article class="panel">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="min-w-0"><h3 class="text-xl">${esc(m.full_name || 'No name')}</h3>
            <p class="break-all text-sm text-ink/70">${esc(m.email)}${m.phone ? ', ' + esc(m.phone) : ''}</p>
            <p class="text-sm text-ink/60">Joined ${esc(date(m.created_at))}${m.role === 'admin' ? ', admin' : ''}</p></div>
          ${badge(live.length ? 'active' : 'free', label)}</div>
        <div class="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ink/10 bg-canvas/70 p-3">
          <div>
            <span class="text-xs font-semibold uppercase tracking-wider text-ink/60 block">Available Balance</span>
            <span class="font-display text-2xl font-bold tabular-nums text-gold">$${Number(m.balance != null ? m.balance : (m.available_balance != null ? m.available_balance : 0)).toFixed(2)}</span>
          </div>
          <div class="flex items-center gap-2">
            <div class="relative">
              <span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-ink/50">$</span>
              <input type="number" step="0.01" min="0" class="field !w-32 !py-1 pl-6 text-sm tabular-nums" value="${Number(m.balance != null ? m.balance : (m.available_balance != null ? m.available_balance : 0)).toFixed(2)}" data-bal-input="${esc(m.id)}" aria-label="Available balance for ${esc(m.full_name || m.email)}">
            </div>
            <button type="button" class="btn btn-gold btn-sm" data-save-bal="${esc(m.id)}">Update balance</button>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          ${lifetime ? '' : `<select class="field !w-auto flex-1 sm:flex-none" aria-label="Plan to give ${esc(m.email)}">${state.plans.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select>
            <button class="btn btn-night btn-sm" data-grant="${esc(m.id)}">Give access</button>`}
          ${live.length ? `<button class="btn btn-line btn-sm !text-loss" data-revoke="${esc(m.id)}">Remove VIP</button>` : ''}
        </div></article>`;
    }).join('') : empty('No members match that search.');
  }

  async function loadMethods() {
    state.methods = await run(sb.from('payment_methods').select('*').order('sort').order('label'));
    $('#method-list').innerHTML = state.methods.length ? state.methods.map((m) => `<article class="panel">
      <div class="flex flex-wrap items-start justify-between gap-2"><h3 class="text-xl">${esc(m.label)}</h3>${badge(m.active ? 'active' : 'void', m.active ? 'shown' : 'hidden')}</div>
      <p class="mt-1 whitespace-pre-line break-words">${esc(m.instructions)}</p>
      <div class="mt-3 flex flex-wrap gap-2">
        <button class="btn btn-line btn-sm" data-medit="${esc(m.id)}">Edit</button>
        <button class="btn btn-line btn-sm" data-mtoggle="${esc(m.id)}">${m.active ? 'Hide' : 'Show'}</button>
        <button class="btn btn-line btn-sm !text-loss" data-mdelete="${esc(m.id)}">Delete</button>
      </div></article>`).join('') : empty('Add your first payment method so members can subscribe.');
  }

  function resetMethodForm() {
    const f = $('#method-form');
    f.reset(); f.id_.value = '';
    $('#method-save').textContent = 'Add method';
    $('#method-cancel').hidden = true;
  }

  const LOADERS = { payments: loadPayments, tips: loadTips, members: loadMembers, stories: loadStories, payouts: loadPayouts, methods: loadMethods };
  const current = () => VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'payments';

  function route() {
    const view = current();
    VIEWS.forEach((v) => { $('#view-' + v).hidden = v !== view; });
    $$('[data-nav]').forEach((a) => a.dataset.nav === view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    $('#page-title').textContent = TITLES[view];
    busy(null, async () => { await Promise.all([LOADERS[view](), loadOverview()]); });
    window.scrollTo(0, 0);
  }

  const reload = () => Promise.all([LOADERS[current()](), loadOverview()]);

  async function onClick(el) {
    const d = el.dataset;
    if (d.signout !== undefined) {
      if (await ask({ title: 'Sign out?', text: 'Are you sure you want to sign out of the admin panel?', ok: 'Sign out' })) {
        return busy(el, async () => {
          await sb.auth.signOut();
          location.replace('adminlogin.html');
        });
      }
    }
    if (d.payfilter) { state.payFilter = d.payfilter; return busy(el, loadPayments); }
    if (d.tipfilter) { state.tipFilter = d.tipfilter; return busy(el, loadTips); }
    if (d.proof) {
      const win = window.open('', '_blank');
      return busy(el, async () => {
        try {
          const file = await run(sb.storage.from('payment-proofs').createSignedUrl(d.proof, 120));
          if (win) { win.opener = null; win.location = file.signedUrl; } else location.href = file.signedUrl;
        } catch (e) { if (win) win.close(); throw e; }
      });
    }
    if (d.storyfilter) { state.storyFilter = d.storyfilter; return busy(el, loadStories); }
    if (d.story) {
      const approve = d.story === 'approve';
      const answer = await ask({
        title: approve ? 'Publish testimonial?' : 'Remove testimonial?',
        text: approve ? 'Confirm you checked it. It appears on the homepage, and recent wins with an amount also appear in the pop-up.' : 'It will not be shown on the website.',
        ok: approve ? 'Publish' : 'Remove', danger: !approve, withNote: true,
      });
      if (answer) return busy(el, async () => {
        await run(sb.rpc('review_testimonial', { p_id: d.id, p_approve: approve, p_note: answer.note }));
        toast(approve ? 'Testimonial published.' : 'Testimonial removed.'); await loadStories();
      });
    }
    if (d.payoutfilter) { state.payoutFilter = d.payoutfilter; return busy(el, loadPayouts); }
    if (d.copy !== undefined) return navigator.clipboard.writeText(d.copy).then(() => toast('Copied.'), () => toast('Could not copy. Select the text and copy it.', 'error'));
    if (d.payout) {
      const paid = d.payout === 'paid';
      const w = state.payouts.find((x) => x.id === d.id);
      const answer = await ask({
        title: paid ? 'Mark as paid?' : 'Reject withdrawal?',
        text: paid ? `Send ${money(w.amount_usd)} by ${w.method} to ${w.destination} first, then enter the transaction ID.` : 'The amount returns to the member’s balance.',
        ok: paid ? 'Mark paid' : 'Reject', danger: !paid, withNote: true, noteLabel: paid ? 'Transaction ID (required)' : 'Reason for the member (optional)',
      });
      if (answer) return busy(el, async () => {
        await run(sb.rpc('review_withdrawal', { p_id: d.id, p_paid: paid, p_reference: paid ? answer.note : '', p_note: paid ? '' : answer.note }));
        toast(paid ? 'Marked as paid.' : 'Withdrawal rejected.'); await loadPayouts();
      });
    }
    if (d.review) {
      const approve = d.review === 'approve';
      const p = state.payments.find((x) => x.id === d.id);
      const answer = await ask({
        title: approve ? 'Approve payment?' : 'Reject payment?',
        text: approve ? `Confirm you received ${money(p.amount_usd)} with reference ${p.reference}. VIP access starts right away.` : 'The member will see this payment as rejected.',
        ok: approve ? 'Approve' : 'Reject', danger: !approve, withNote: true,
      });
      if (answer) return busy(el, async () => {
        await run(sb.rpc('review_payment', { p_payment: d.id, p_approve: approve, p_note: answer.note }));
        toast(approve ? 'Payment approved.' : 'Payment rejected.'); await reload();
      });
    }
    if (d.settle) return busy(el, async () => {
      await run(sb.from('tips').update({ status: d.settle }).eq('id', d.id).select().single());
      toast(d.settle === 'pending' ? 'Tip reopened.' : `Tip marked ${d.settle}.`); await loadTips();
    });
    if (d.edit) return editTip(state.tips.find((t) => t.id === d.edit));
    if (d.delete) {
      if (await ask({ title: 'Delete tip?', text: 'This also removes it from the public results. It cannot be undone.', ok: 'Delete tip', danger: true }))
        return busy(el, async () => { await run(sb.from('tips').delete().eq('id', d.delete).select().single()); toast('Tip deleted.'); resetTipForm(); await loadTips(); });
    }
        if (d.saveBal) {
      const input = document.querySelector(`[data-bal-input="${d.saveBal}"]`);
      if (!input) return;
      const newBal = Number(input.value);
      if (isNaN(newBal) || newBal < 0) {
        toast('Please enter a valid balance amount (0 or higher).');
        return;
      }
      return busy(el, async () => {
        let updateErr = null;
        try {
          const res = await sb.from('profiles').update({ balance: newBal, available_balance: newBal }).eq('id', d.saveBal);
          if (res.error) {
            const res2 = await sb.from('profiles').update({ balance: newBal }).eq('id', d.saveBal);
            if (res2.error) updateErr = res2.error;
          }
        } catch (e) {
          updateErr = e;
        }
        if (updateErr) throw updateErr;
        toast(`Available balance updated to $${newBal.toFixed(2)}.`);
        await loadMembers();
      });
    }
    if (d.grant) {
      const plan = el.parentElement.querySelector('select').value;
      if (await ask({ title: 'Give VIP access?', text: `${planName(plan)} will be added to this member without a payment record.`, ok: 'Give access' }))
        return busy(el, async () => { await run(sb.rpc('admin_grant', { p_user: d.grant, p_plan: plan })); toast('Access added.'); await reload(); });
    }
    if (d.revoke) {
      if (await ask({ title: 'Remove VIP?', text: 'All current and scheduled VIP time for this member ends now.', ok: 'Remove VIP', danger: true }))
        return busy(el, async () => { await run(sb.rpc('admin_revoke', { p_user: d.revoke })); toast('VIP removed.'); await reload(); });
    }
    if (d.medit) {
      const m = state.methods.find((x) => x.id === d.medit);
      const f = $('#method-form');
      f.id_.value = m.id; f.label.value = m.label; f.instructions.value = m.instructions;
      $('#method-save').textContent = 'Save changes'; $('#method-cancel').hidden = false;
      f.scrollIntoView({ block: 'start' });
    }
    if (d.mtoggle) {
      const m = state.methods.find((x) => x.id === d.mtoggle);
      return busy(el, async () => { await run(sb.from('payment_methods').update({ active: !m.active }).eq('id', m.id)); await loadMethods(); });
    }
    if (d.mdelete) {
      if (await ask({ title: 'Delete payment method?', text: 'Past payments keep the method name.', ok: 'Delete method', danger: true }))
        return busy(el, async () => { await run(sb.from('payment_methods').delete().eq('id', d.mdelete)); toast('Method deleted.'); resetMethodForm(); await loadMethods(); });
    }
  }

  function bind() {
    $('#main').addEventListener('click', (e) => { const el = e.target.closest('button[type=button], button:not([type])'); if (el) onClick(el); });
    $('#tip-form').addEventListener('submit', (e) => { e.preventDefault(); busy($('#tip-save'), () => saveTip(e.target)); });
    $('#tip-cancel').addEventListener('click', resetTipForm);
    $('#method-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      busy($('#method-save'), async () => {
        const row = { label: f.label.value.trim(), instructions: f.instructions.value.trim() };
        const id = f.id_.value;
        await run(id ? sb.from('payment_methods').update(row).eq('id', id) : sb.from('payment_methods').insert(row));
        toast('Payment method saved.'); resetMethodForm(); await loadMethods();
      });
    });
    $('#method-cancel').addEventListener('click', resetMethodForm);
    $('#referral-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      busy(f.querySelector('button'), async () => {
        await run(sb.from('referral_settings').update({ commission_percent: Number(f.percent.value), min_withdrawal: Number(f.minimum.value) }).eq('id', true).select().single());
        toast('Referral settings saved.');
      });
    });
    $('#member-search').addEventListener('submit', (e) => {
      e.preventDefault(); state.search = e.target.q.value; busy(e.target.querySelector('button'), loadMembers);
    });
    window.addEventListener('hashchange', route);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!sb) { $('#loading').textContent = 'Connect Supabase in assets/js/config.js to use the admin panel.'; return; }
    try {
      // The database enforces admin rights; this check only decides what to show.
      const { data: sess } = await sb.auth.getSession();
      if (!sess.session) { location.replace('adminlogin.html'); return; }
      if (!(await run(sb.rpc('is_admin')))) { location.replace('adminlogin.html?denied=1'); return; }
      state.plans = await getPlans();
      $('#tip-form').sportsbook.innerHTML = platformOptions('Not tied to a sportsbook');
      $('#loading').hidden = true; $('#content').hidden = false;
      bind(); route();
    } catch (e) {
      console.error(e);
      $('#loading').textContent = 'The admin panel could not load: ' + window.BC.friendly(e);
    }
  });
})();