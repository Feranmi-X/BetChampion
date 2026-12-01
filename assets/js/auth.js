(function () {
  'use strict';
  const { sb, $, $$, busy, run, toast, safeNext, urlError } = window.BC;
  const params = new URLSearchParams(location.search);
  const next = safeNext(params.get('next'));

  const TEXT = {
    login: ['Sign in', 'Welcome back. Your tips are waiting in your dashboard.'],
    signup: ['Create your account', 'Free to join. Choose a VIP plan after you sign up.'],
    forgot: ['Reset your password', 'We will email you a link to set a new password.'],
  };

  function setMode(mode) {
    if (!TEXT[mode]) mode = 'login';
    $('#auth-title').textContent = TEXT[mode][0];
    $('#auth-sub').textContent = TEXT[mode][1];
    $$('form[data-mode]').forEach((f) => { f.hidden = f.dataset.mode !== mode; });
    $('#auth-message').hidden = true;
  }

  function say(text) { const m = $('#auth-message'); m.textContent = text; m.hidden = false; }
  const page = (file) => new URL(file, location.href).href;
  const submit = (id, handler) => $(id).addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!sb) return toast('Connect Supabase in assets/js/config.js first.', 'error');
    busy(form.querySelector('button[type=submit]'), () => handler(Object.fromEntries(new FormData(form)), form));
  });

  document.addEventListener('DOMContentLoaded', async () => {
    setMode(params.get('mode'));
    $$('[data-go]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.go)));
    $$('[data-reveal]').forEach((b) => b.addEventListener('click', () => {
      const input = document.getElementById(b.dataset.reveal);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.textContent = show ? 'Hide' : 'Show';
    }));

    submit('#form-login', async (v) => {
      await run(sb.auth.signInWithPassword({ email: v.email.trim(), password: v.password }));
      location.href = next;
    });

    submit('#form-signup', async (v, form) => {
      if (v.password !== v.confirm) throw new Error('The two passwords do not match.');
      const data = await run(sb.auth.signUp({
        email: v.email.trim(),
        password: v.password,
        options: {
          data: { full_name: v.full_name.trim(), phone: v.phone.trim(), ref: window.BC.referral },
          // No #section here: Supabase adds its own # data to this link.
          emailRedirectTo: page(next.split('#')[0]),
        },
      }));
      if (data.session) { location.href = next; return; }
      form.reset();
      setMode('login');
      say('Check your email and open the confirmation link to finish. If you already have an account, sign in or reset your password.');
    });

    submit('#form-forgot', async (v) => {
      await run(sb.auth.resetPasswordForEmail(v.email.trim(), { redirectTo: page('reset.html') }));
      setMode('login');
      say('If that email has an account, a reset link is on its way.');
    });

    if (urlError) say(urlError);
    if (sb) {
      const { data } = await sb.auth.getSession();
      if (data.session) location.replace(next);
    }
  });
})();
