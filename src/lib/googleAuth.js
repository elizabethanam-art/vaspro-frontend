// Sign in with Google = redirect flow (the API's design):
//  1. POST /v1/auth/google/authorizations -> { authorization_url, state }
//  2. keep `state`, send the browser to Google
//  3. Google returns to /auth/google/callback?code&state -> GoogleCallback.vue finishes it
import { ref } from 'vue';
import { api } from './api';
import { ApiError, messageFor } from './errors';

export function useGoogleAuth() {
  const googleLoading = ref(false);
  const googleError = ref('');

  async function google() {
    googleLoading.value = true;
    googleError.value = '';
    try {
      const { authorization_url, state } = await api('/v1/auth/google/authorizations', { method: 'POST' });
      sessionStorage.setItem('vaspro:google_state', state);
      sessionStorage.setItem('vaspro:google_mode', 'signin');
      location.href = authorization_url;
    } catch (e) {
      googleError.value = e instanceof ApiError && e.code === 'VAL-4003' ? 'Google sign-in is not set up on the server yet.' : messageFor(e);
      googleLoading.value = false;
    }
  }
  return { google, googleLoading, googleError };
}
