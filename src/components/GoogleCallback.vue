<script setup>
// Google sends the browser back here with ?code&state (set IDENTITY_GOOGLE_REDIRECT_URL to this page, and register it in Google Cloud).
//  sign-in mode: POST /v1/auth/google/sessions -> second factor (TOTP / passkey) or first-time enrolment -> session
//  link mode (from Settings): POST /v1/auth/google/link
import { ref, onMounted } from 'vue';
import { api } from '../lib/api';
import { ApiError, messageFor } from '../lib/errors';
import { afterSignIn, totpFlag } from '../lib/session';
import { useGoogleAuth } from '../lib/googleAuth';
import { passkeysSupported, getAssertion, createAttestation, passkeyMessage } from '../lib/webauthn';
import TotpCodeForm from './TotpCodeForm.vue';
import QrEnroll from './QrEnroll.vue';

const CHALLENGE_LIFE = 5 * 60 * 1000 - 5000; // the TOTP challenge lasts about 5 minutes

const view = ref('working'); // working | error | second | choose | enroll-totp
const linking = ref(false);
const error = ref('');
const fatal = ref(false);   // the flow can't continue here -> show "Try again"
const loading = ref(false);
const challenge = ref('');
const challengeAt = ref(0);
const factors = ref([]);
const enrollToken = ref('');
const enrollUrl = ref('');
const recovery = ref([]);
const canPasskey = passkeysSupported();
const { google, googleLoading } = useGoogleAuth();

function fail(msg) { error.value = msg; fatal.value = true; view.value = 'error'; }

onMounted(async () => {
  const q = new URLSearchParams(location.search);
  const expected = sessionStorage.getItem('vaspro:google_state');
  linking.value = sessionStorage.getItem('vaspro:google_mode') === 'link';
  sessionStorage.removeItem('vaspro:google_state'); // a state is single-use, delete it whether or not it matches
  sessionStorage.removeItem('vaspro:google_mode');
  history.replaceState(null, '', location.pathname); // don't leave the code in the address bar
  if (q.get('error') || !q.get('code')) return fail('Google sign-in was cancelled.');
  if (!expected || q.get('state') !== expected) return fail('Google sign-in could not be verified. Please start again.'); // blocks login CSRF
  const body = { code: q.get('code'), state: q.get('state') };
  try {
    if (linking.value) {
      await api('/v1/auth/google/link', { method: 'POST', body, authRequired: true });
      sessionStorage.setItem('vaspro:flash', 'Google account linked.');
      location.href = '/app/settings';
      return;
    }
    const res = await api('/v1/auth/google/sessions', { method: 'POST', body });
    if (res.enrollment_token) { enrollToken.value = res.enrollment_token; view.value = 'choose'; return; } // 15 minutes to finish
    challenge.value = res.challenge;
    challengeAt.value = Date.now();
    factors.value = res.second_factors?.length ? res.second_factors : ['totp'];
    view.value = 'second';
  } catch (e) { fail(messageFor(e)); }
});

async function guard(fn) {
  loading.value = true; error.value = '';
  try { await fn(); }
  catch (e) {
    const expired = e instanceof ApiError && e.code === 'AUTH-4011' && view.value === 'second' && Date.now() - challengeAt.value > CHALLENGE_LIFE;
    if (expired) fail('Your sign-in timed out. Please try again.');
    else error.value = passkeyMessage(e) ?? messageFor(e);
  } finally { loading.value = false; }
}

// A sign-in call returns a session, or a `challenge` when the account also has TOTP -> ask for that code.
async function finish(res) {
  if (res?.challenge) { challenge.value = res.challenge; challengeAt.value = Date.now(); factors.value = ['totp']; view.value = 'second'; return; }
  await afterSignIn();
}

// --- second factor for an existing account
const verifyTotp = (code) => guard(async () => {
  await api(`/v1/auth/totp-challenges/${challenge.value}/verification`, { method: 'POST', body: { code } });
  totpFlag.set();
  await afterSignIn();
});
const usePasskey = () => guard(async () => {
  const res = await api('/v1/auth/google/passkey-challenges', { method: 'POST', body: { challenge: challenge.value } });
  const credential = await getAssertion(res.options ?? res);
  await finish(await api('/v1/auth/google/passkey-challenges/verification', { method: 'POST', body: { challenge: challenge.value, session: res.session, credential } }));
});

// --- first second factor for a new Google user
const startTotp = () => guard(async () => {
  const t = await api('/v1/auth/google/enrollments/totp', { method: 'POST', body: { enrollment_token: enrollToken.value } });
  enrollUrl.value = t.url; recovery.value = t.recovery_codes ?? [];
  view.value = 'enroll-totp';
});
const confirmTotp = (code) => guard(async () => {
  const r = await api('/v1/auth/google/enrollments/totp/confirmation', { method: 'POST', body: { enrollment_token: enrollToken.value, code } });
  totpFlag.set();
  await finish(r);
});
const enrollPasskey = () => guard(async () => {
  const res = await api('/v1/auth/google/enrollments/passkey', { method: 'POST', body: { enrollment_token: enrollToken.value } });
  const credential = await createAttestation(res.options ?? res);
  await finish(await api('/v1/auth/google/enrollments/passkey/confirmation', { method: 'POST', body: { enrollment_token: enrollToken.value, session: res.session, credential } }));
});
</script>

<template>
  <template v-if="view === 'working'">
    <h1>{{ linking ? 'Linking Google…' : 'Signing you in…' }}</h1>
    <p class="sub">One moment while we check with Google.</p>
  </template>

  <template v-else-if="view === 'error'">
    <h1>{{ linking ? "Couldn't link Google" : "Couldn't sign you in" }}</h1>
    <p class="err" role="alert">{{ error }}</p>
    <template v-if="linking"><p class="small"><a href="/app/settings">Back to settings</a></p></template>
    <template v-else>
      <button class="btn" style="margin-top: 23px" type="button" :disabled="googleLoading" @click="google">{{ googleLoading ? 'Connecting…' : 'Try again' }}</button>
      <p class="small"><a href="/login">Back to login</a></p>
    </template>
  </template>

  <template v-else-if="view === 'second'">
    <h1>Two-factor check</h1>
    <p class="sub">{{ factors.includes('totp') ? 'Enter the 6-digit code from your authenticator app, or a recovery code.' : 'Use your passkey to finish signing in.' }}</p>
    <TotpCodeForm v-if="factors.includes('totp')" :loading="loading" :error="error" @submit="verifyTotp" />
    <template v-if="factors.includes('passkey')">
      <button v-if="canPasskey" class="btn ghost" style="margin-top: 14px" type="button" :disabled="loading" @click="usePasskey">{{ loading ? 'Waiting for passkey…' : 'Use a passkey' }}</button>
      <p v-else class="hint">Passkeys aren't supported in this browser.</p>
      <p v-if="error && !factors.includes('totp')" class="err" role="alert">{{ error }}</p>
    </template>
    <p class="small"><a href="/login">Start over</a></p>
  </template>

  <template v-else-if="view === 'choose'">
    <h1>Set up two-factor</h1>
    <p class="sub">Add a second step to keep your account safe. Choose how you'd like to confirm it's you.</p>
    <button class="btn" type="button" :disabled="loading" @click="startTotp">Use an authenticator app</button>
    <button v-if="canPasskey" class="btn ghost" style="margin-top: 14px" type="button" :disabled="loading" @click="enrollPasskey">{{ loading ? 'Waiting for passkey…' : 'Use a passkey' }}</button>
    <p v-if="error" class="err" role="alert">{{ error }}</p>
  </template>

  <template v-else>
    <h1>Set up two-factor</h1>
    <p class="sub">Scan this with an authenticator app, save the recovery codes, then enter the 6-digit code.</p>
    <QrEnroll :url="enrollUrl" :recovery-codes="recovery" :loading="loading" :error="error" @confirm="confirmTotp" />
  </template>
</template>
