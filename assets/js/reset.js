(function () {
  'use strict';
  const { sb, $, busy, run, toast, urlError } = window.BC;
  document.addEventListener('DOMContentLoaded', async () => {
    const form = $('#form-reset');
    const note = $('#reset-note');
    const session = sb ? (await sb.auth.getSession()).data.session : null;
    if (!session) {
      note.textContent = urlError || 'Open this page from the reset link in your email. Links expire, so request a new one if needed.';
      note.hidden = false;
      $('#reset-again').hidden = false;
      return;
    }
    form.hidden = false;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      busy(form.querySelector('button'), async () => {
        if (form.password.value !== form.confirm.value) throw new Error('The two passwords do not match.');
        await run(sb.auth.updateUser({ password: form.password.value }));
        toast('Password saved.');
        setTimeout(() => { location.href = 'dashboard.html'; }, 1200);
      });
    });
  });
})();
