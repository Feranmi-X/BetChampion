(function () {
  'use strict';

  const BC = window.BC || {};
  const sb = BC.sb;
  const $ = BC.$ || ((sel) => document.querySelector(sel));
  const run = BC.run || (async (promise) => {
    const res = await promise;
    if (res.error) throw res.error;
    return res.data;
  });
  const busy = BC.busy || (async (el, fn) => {
    if (el) el.disabled = true;
    try { return await fn(); }
    finally { if (el) el.disabled = false; }
  });
  const friendly = BC.friendly || ((err) => (err && (err.message || err.error_description)) || String(err));

  const form = $('#form-admin');
  const messageBox = $('#auth-message');

  function showMessage(msg, isError = true) {
    if (!messageBox) return;
    messageBox.textContent = msg;
    messageBox.hidden = false;
    messageBox.className = isError
      ? 'mb-4 rounded-lg bg-red-500/20 text-red-100 p-3 font-semibold'
      : 'mb-4 rounded-lg bg-gold/20 p-3 font-semibold';
  }

  function clearMessage() {
    if (!messageBox) return;
    messageBox.hidden = true;
    messageBox.textContent = '';
  }

  // Password visibility toggle for [data-reveal]
  document.querySelectorAll('[data-reveal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-reveal');
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      btn.textContent = isPassword ? 'Hide' : 'Show';
    });
  });

  // Handle URL flags (e.g. redirected from admin dashboard when access is denied)
  const params = new URLSearchParams(window.location.search);
  if (params.get('denied') === '1') {
    showMessage('Access denied: your account does not have administrator privileges.', true);
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (!sb) {
      showMessage('Supabase configuration missing in assets/js/config.js', true);
      return;
    }

    // Check if an existing session is already an admin
    try {
      const { data: sess } = await sb.auth.getSession();
      if (sess && sess.session) {
        const isAdmin = await run(sb.rpc('is_admin'));
        if (isAdmin) {
          location.replace('admin.html');
          return;
        }
      }
    } catch (_) {
      // Ignore background check failure and let user sign in manually
    }

    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearMessage();

      const email = form.email.value.trim();
      const password = form.password.value;
      const submitBtn = form.querySelector('button[type="submit"]');

      await busy(submitBtn, async () => {
        try {
          const { data, error } = await sb.auth.signInWithPassword({ email, password });
          if (error) throw error;
          if (!data || !data.user) throw new Error('Sign in failed. Please check your credentials.');

          // Verify admin role via RPC
          const isAdmin = await run(sb.rpc('is_admin'));
          if (!isAdmin) {
            await sb.auth.signOut();
            throw new Error('Access denied: this account does not have administrator privileges.');
          }

          // Admin confirmed, redirect to dashboard
          location.replace('admin.html');
        } catch (err) {
          console.error('Admin login error:', err);
          showMessage(friendly(err), true);
        }
      });
    });
  });
})();