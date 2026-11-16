'use strict';
(() => {
  const form = document.getElementById('reset-form');
  const password = document.getElementById('password');
  const confirmation = document.getElementById('confirmation');
  const save = document.getElementById('save');
  const status = document.getElementById('status');
  // Supabase implicit recovery flow passes bearer credentials in a fragment;
  // URL fragments are never sent to the web server. Remove them immediately
  // so they cannot be copied into screenshots, browser history or referrers.
  const params = new URLSearchParams(window.location.hash.slice(1));
  let recoveryToken = params.get('type') === 'recovery' ? params.get('access_token') : null;
  window.history.replaceState(null, '', window.location.pathname);
  if (!recoveryToken) {
    status.textContent = 'This recovery link is invalid, expired, or already used. Request a new link from the ActivityMap sign-in screen.';
    return;
  }
  form.hidden = false;
  status.textContent = 'Enter your new password.';
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const nextPassword = password.value;
    if (nextPassword.length < 8 || nextPassword.length > 128) {
      status.textContent = 'Password must be between 8 and 128 characters.';
      return;
    }
    if (nextPassword !== confirmation.value) {
      status.textContent = 'The passwords do not match.';
      return;
    }
    save.disabled = true;
    status.textContent = 'Updating password…';
    try {
      const response = await fetch('/api/v1/auth/reset/complete', {
        method: 'POST',
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_token: recoveryToken, password: nextPassword })
      });
      if (!response.ok) {
        status.textContent = response.status === 401
          ? 'This recovery link expired. Request a new one in ActivityMap.'
          : 'Unable to update password. Please try again later.';
        return;
      }
      recoveryToken = null;
      password.value = '';
      confirmation.value = '';
      form.hidden = true;
      status.textContent = 'Password updated! Return to ActivityMap, then sign in using your new password.';
    } catch {
      status.textContent = 'Network error. Check your connection and try again.';
    } finally {
      save.disabled = false;
    }
  });
})();
