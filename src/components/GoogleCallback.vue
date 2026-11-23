<script setup>
// Google sends the browser back here with ?code&state. The API never returns a session straight away:
// the account must pass a second factor (authenticator code), or enrol one first.
import { ref, onMounted } from 'vue';
import { api } from '../lib/api';
import { messageFor } from '../lib/errors';
import { afterSignIn } from '../lib/session';

const state = ref('working'); // working | totp | enroll | error
const error = ref('');
const code = ref('');
const loading = ref(false);
const challenge = ref('');
const enrollToken = ref('');
const qr = ref('');
const recovery = ref([]);

function fail(msg) { error.value = msg; state.value = 'error'; }

onMounted(async () => {
  const q = new URLSearchParams(location.search);
  const expected = sessionStorage.getItem('vaspro:google_state');
  sessionStorage.removeItem('vaspro:google_state');
  history.replaceState(null, '', location.pathname); // don't leave the code in the address bar
  if (q.get('error') || !q.get('code')) return fail('Google sign-in was cancelled.');
  if (!expected || q.get('state') !== expected) return fail('Google sign-in could not be verified. Please start again.');
  try {
    const res = await api('/v1/auth/google/sessions', { method: 'POST', body: { code: q.get('code'), state: q.get('state') } });
    if (res.enrollment_token) {
      enrollToken.value = res.enrollment_token;
      const t = await api('/v1/auth/google/enrollments/totp', { method: 'POST', body: { enrollment_token: res.enrollment_token } });
      recovery.value = t.recovery_codes ?? [];
      const QRCode = (await import('qrcode')).default;
      qr.value = await QRCode.toDataURL(t.url, { margin: 1, width: 200 });
      state.value = 'enroll';
    } else if (res.second_factors?.includes('totp')) {
      challenge.value = res.challenge;
      state.value = 'totp';
    } else {
      fail('This account uses a passkey as its second factor, which this app does not support yet.');
    }
  } catch (e) {
    fail(messageFor(e));
  }
});

async function submit() {
  loading.value = true;
  error.value = '';
  try {
    if (state.value === 'enroll') {
      await api('/v1/auth/google/enrollments/totp/confirmation', { method: 'POST', body: { enrollment_token: enrollToken.value, code: code.value.trim() } });
    } else {
      await api(`/v1/auth/totp-challenges/${challenge.value}/verification`, { method: 'POST', body: { code: code.value.trim() } });
    }
    await afterSignIn();
  } catch (e) {
    error.value = messageFor(e);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <template v-if="state === 'working'">
    <h1>Signing you in…</h1>
    <p class="sub">One moment while we check with Google.</p>
  </template>

  <template v-else-if="state === 'error'">
    <h1>Couldn't sign you in</h1>
    <p class="err" role="alert">{{ error }}</p>
    <p class="small"><a href="/login">Back to login</a></p>
  </template>

  <template v-else>
    <h1>{{ state === 'enroll' ? 'Set up two-factor' : 'Two-factor check' }}</h1>
    <p class="sub" v-if="state === 'enroll'">Scan this with an authenticator app, save the recovery codes, then enter the 6-digit code.</p>
    <p class="sub" v-else>Enter the 6-digit code from your authenticator app, or a recovery code.</p>
    <template v-if="state === 'enroll'">
      <img v-if="qr" class="qr" :src="qr" width="200" height="200" alt="QR code for your authenticator app" />
      <div class="codes"><span v-for="c in recovery" :key="c">{{ c }}</span></div>
      <p class="hint">Recovery codes are shown only once. Store them somewhere safe.</p>
    </template>
    <form @submit.prevent="submit">
      <label for="code">Code</label>
      <input id="code" v-model="code" type="text" inputmode="numeric" autocomplete="one-time-code" required />
      <p v-if="error" class="err" role="alert">{{ error }}</p>
      <button class="btn" style="margin-top: 23px" :disabled="loading">{{ loading ? 'Verifying…' : 'Continue' }}</button>
    </form>
  </template>
</template>
