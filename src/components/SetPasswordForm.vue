<script setup>
// Two uses, same API calls:
//  - after sign-up: choose your first password (code is emailed automatically)
//  - "Forgot password?" (/set-password?mode=reset): ask for the email first
import { ref, onMounted } from 'vue';
import { api } from '../lib/api';
import { messageFor } from '../lib/errors';
import { pending, afterSignIn } from '../lib/session';

const mode = ref('signup');
const step = ref('email'); // 'email' | 'confirm'
const email = ref('');
const code = ref('');
const password = ref('');
const confirm = ref('');
const loading = ref(false);
const error = ref('');
const info = ref('');

async function run(fn) {
  loading.value = true;
  error.value = '';
  try { await fn(); } catch (e) { error.value = messageFor(e); } finally { loading.value = false; }
}

const sendCode = () => run(async () => {
  await api('/v1/auth/password-resets', { method: 'POST', body: { email: email.value } }); // always 202
  sessionStorage.setItem('vaspro:resetSent', '1');
  step.value = 'confirm';
  info.value = 'We emailed you a code.';
});

onMounted(async () => {
  mode.value = new URLSearchParams(location.search).get('mode') === 'reset' ? 'reset' : 'signup';
  if (mode.value === 'signup') {
    email.value = pending.get().email || '';
    if (!email.value) { location.href = '/signup'; return; }
    step.value = 'confirm';
    if (!sessionStorage.getItem('vaspro:resetSent')) await sendCode();
  }
});

const confirmReset = () => run(async () => {
  if (password.value !== confirm.value) throw new Error('mismatch');
  await api('/v1/auth/password-reset-confirmations', { method: 'POST', body: { email: email.value, code: code.value.trim(), new_password: password.value } });
  sessionStorage.removeItem('vaspro:resetSent');
  const res = await api('/v1/auth/sessions', { method: 'POST', body: { email: email.value, password: password.value } });
  if (res.challenge) { // account has two-factor: finish on the login page
    sessionStorage.setItem('vaspro:flash', 'Password updated. Please sign in.');
    location.href = '/login';
    return;
  }
  await afterSignIn();
}).catch(() => {});

function submitConfirm() {
  if (password.value !== confirm.value) { error.value = 'Passwords do not match.'; return; }
  confirmReset();
}
</script>

<template>
  <template v-if="step === 'email'">
    <h1>Reset your password</h1>
    <p class="sub">Enter your email and we'll send you a code.</p>
    <form @submit.prevent="sendCode">
      <label for="email">Email address</label>
      <input id="email" v-model.trim="email" type="email" autocomplete="email" required />
      <p v-if="error" class="err" role="alert">{{ error }}</p>
      <button class="btn" style="margin-top: 23px" :disabled="loading">{{ loading ? 'Sending…' : 'Send code' }}</button>
    </form>
    <p class="small center"><a href="/login">Back to login</a></p>
  </template>

  <template v-else>
    <h1>{{ mode === 'signup' ? 'Create your password' : 'Set a new password' }}</h1>
    <p class="sub">Enter the 6-digit code we emailed to <strong>{{ email }}</strong>, then choose a password.</p>
    <p v-if="info" class="hint" role="status">{{ info }}</p>
    <form @submit.prevent="submitConfirm">
      <label for="code">Code</label>
      <input id="code" v-model="code" type="text" inputmode="numeric" autocomplete="one-time-code" required />
      <label for="pw">New password</label>
      <input id="pw" v-model="password" type="password" autocomplete="new-password" required />
      <label for="pw2">Confirm password</label>
      <input id="pw2" v-model="confirm" type="password" autocomplete="new-password" required />
      <p v-if="error" class="err" role="alert">{{ error }}</p>
      <button class="btn" style="margin-top: 23px" :disabled="loading">{{ loading ? 'Saving…' : 'Continue' }}</button>
    </form>
    <p class="small"><button type="button" style="background: none; border: 0; color: var(--green); cursor: pointer; font: inherit" @click="sendCode">Send a new code</button></p>
  </template>
</template>
