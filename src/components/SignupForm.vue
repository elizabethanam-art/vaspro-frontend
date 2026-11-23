<script setup>
import { reactive, ref } from 'vue';
import { api } from '../lib/api';
import { messageFor } from '../lib/errors';
import { pending } from '../lib/session';
import { useGoogleAuth } from '../lib/googleAuth';
import GoogleIcon from './GoogleIcon.vue';

// Only countries with a country pack on the server work today (Kenya). Others are shown but disabled.
const countries = [{ code: 'KE', name: 'Kenya', ok: true }, { code: 'NG', name: 'Nigeria' }, { code: 'GH', name: 'Ghana' }, { code: 'ZA', name: 'South Africa' }, { code: 'UG', name: 'Uganda' }, { code: 'TZ', name: 'Tanzania' }];
const form = reactive({ name: '', country: 'KE', email: '', company: '', terms: false, privacy: false });
const loading = ref(false);
const error = ref('');
const { google, googleLoading, googleError } = useGoogleAuth();

async function submit() {
  loading.value = true;
  error.value = '';
  try {
    // Always 202. A 6-digit code is emailed. Country and company are used later, when the account is created.
    await api('/v1/auth/signups', { method: 'POST', body: { email: form.email, full_name: form.name } });
    pending.clear();
    pending.set({ email: form.email, full_name: form.name, country: form.country, company: form.company });
    location.href = '/verify';
  } catch (e) {
    error.value = messageFor(e);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <h1>Create Your Account</h1>
  <p class="sub">Join thousands of businesses on Vaspro</p>
  <form @submit.prevent="submit">
    <label for="name">Name</label>
    <input id="name" v-model.trim="form.name" type="text" placeholder="Full name" autocomplete="name" required />
    <label for="country">Country</label>
    <select id="country" v-model="form.country" required>
      <option v-for="c in countries" :key="c.code" :value="c.code" :disabled="!c.ok">{{ c.name }}{{ c.ok ? '' : ' (coming soon)' }}</option>
    </select>
    <label for="email">Email</label>
    <input id="email" v-model.trim="form.email" type="email" placeholder="Your email address" autocomplete="email" required />
    <label for="company">Company</label>
    <input id="company" v-model.trim="form.company" type="text" placeholder="Company name" autocomplete="organization" />
    <p class="small right">Already have an account? <a href="/login">Login</a></p>
    <label class="check"><input v-model="form.terms" type="checkbox" required /> <a href="/terms">Terms &amp; Conditions</a></label>
    <label class="check"><input v-model="form.privacy" type="checkbox" required /> <a href="/privacy">Privacy Policy</a></label>
    <p v-if="error" class="err" role="alert">{{ error }}</p>
    <button class="btn submit" :disabled="loading">{{ loading ? 'Creating…' : 'Create Account' }}</button>
  </form>
  <p class="or">OR</p>
  <button class="btn google" type="button" :disabled="googleLoading || loading" @click="google"><GoogleIcon />{{ googleLoading ? 'Connecting…' : 'Sign up with Google' }}</button>
  <p v-if="googleError" class="err" role="alert">{{ googleError }}</p>
</template>
