<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../lib/api';
import { messageFor } from '../lib/errors';
import { afterSignIn, totpFlag } from '../lib/session';
import { useGoogleAuth } from '../lib/googleAuth';
import GoogleIcon from './GoogleIcon.vue';
import TotpCodeForm from './TotpCodeForm.vue';

const email = ref('');
const password = ref('');
const challenge = ref('');
const challengeAt = ref(0); // set when the account has two-factor (TOTP) enabled
const loading = ref(false);
const error = ref('');
const flash = ref('');
const { google, googleLoading, googleError } = useGoogleAuth();

onMounted(() => {
  flash.value = sessionStorage.getItem('vaspro:flash') || '';
  sessionStorage.removeItem('vaspro:flash');
});

async function run(fn) {
  loading.value = true;
  error.value = '';
  try { await fn(); } catch (e) { error.value = e?.userMessage ?? messageFor(e); } finally { loading.value = false; }
}

const signIn = () => run(async () => {
  const res = await api('/v1/auth/sessions', { method: 'POST', body: { email: email.value, password: password.value } });
  if (res.challenge) { challenge.value = res.challenge; challengeAt.value = Date.now(); return; } // ask for the authenticator code next
  await afterSignIn();
});

// A wrong code can be retried; once the challenge (about 5 minutes) has expired the user starts sign-in again.
const CHALLENGE_LIFE = 5 * 60 * 1000 - 5000;
const verifyCode = (code) => run(async () => {
  try {
    await api(`/v1/auth/totp-challenges/${challenge.value}/verification`, { method: 'POST', body: { code } });
  } catch (e) {
    if (e?.code === 'AUTH-4011' && Date.now() - challengeAt.value > CHALLENGE_LIFE) {
      challenge.value = ''; password.value = '';
      throw Object.assign(new Error('timeout'), { userMessage: 'Your sign-in timed out. Please sign in again.' });
    }
    throw e;
  }
  totpFlag.set();
  await afterSignIn();
});
</script>

<template>
  <template v-if="!challenge">
    <h1>Welcome Back!</h1>
    <p class="sub">Join thousands of businesses on Vaspro</p>
    <p v-if="flash" class="flash" role="status">{{ flash }}</p>
    <button class="btn google" type="button" :disabled="googleLoading || loading" @click="google"><GoogleIcon />{{ googleLoading ? 'Connecting…' : 'Continue with Google' }}</button>
    <p v-if="googleError" class="err" role="alert">{{ googleError }}</p>
    <p class="or">or</p>
    <form @submit.prevent="signIn">
      <label for="email">Email address</label>
      <input id="email" v-model.trim="email" type="email" placeholder="Your email address" autocomplete="email" required />
      <label for="password">Password</label>
      <input id="password" v-model="password" type="password" placeholder="Your password" autocomplete="current-password" required />
      <p class="small right"><a href="/set-password?mode=reset">Forgot password?</a></p>
      <p v-if="error" class="err" role="alert">{{ error }}</p>
      <button class="btn" style="margin-top: 23px" :disabled="loading">{{ loading ? 'Signing in…' : 'Login' }}</button>
    </form>
    <p class="small center">Don't have an account? <a href="/signup">Sign up</a></p>
  </template>

  <template v-else>
    <h1>Two-factor check</h1>
    <p class="sub">Enter the 6-digit code from your authenticator app, or a recovery code.</p>
    <TotpCodeForm :loading="loading" :error="error" @submit="verifyCode" />
    <p class="small center"><a href="/login">Start over</a></p>
  </template>
</template>
