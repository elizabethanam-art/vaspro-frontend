<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { api } from '../lib/api';
import { messageFor } from '../lib/errors';
import { pending } from '../lib/session';

const LENGTH = 6; // the emailed code is 6 digits
const digits = ref(Array(LENGTH).fill(''));
const boxes = ref([]);
const email = ref('');
const loading = ref(false);
const error = ref('');
const info = ref('');
const cooldown = ref(30);
let timer;

const code = computed(() => digits.value.join(''));

onMounted(() => {
  email.value = pending.get().email || '';
  if (!email.value) { location.href = '/signup'; return; }
  boxes.value[0]?.focus();
  timer = setInterval(() => { if (cooldown.value > 0) cooldown.value--; }, 1000);
});
onUnmounted(() => clearInterval(timer));

function onInput(i, e) {
  digits.value[i] = e.target.value.replace(/\D/g, '').slice(-1);
  e.target.value = digits.value[i];
  if (digits.value[i]) boxes.value[i + 1]?.focus();
}
function onKey(i, e) {
  if (e.key === 'Backspace' && !digits.value[i]) boxes.value[i - 1]?.focus();
}
function onPaste(e) {
  e.preventDefault();
  const text = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, LENGTH);
  text.split('').forEach((d, i) => (digits.value[i] = d));
  boxes.value[Math.min(text.length, LENGTH - 1)]?.focus();
}

async function submit() {
  loading.value = true;
  error.value = '';
  try {
    await api('/v1/auth/email-verifications', { method: 'POST', body: { email: email.value, code: code.value } });
    location.href = '/set-password'; // next: choose a password
  } catch (e) {
    error.value = messageFor(e);
    digits.value = Array(LENGTH).fill('');
    boxes.value[0]?.focus();
  } finally {
    loading.value = false;
  }
}

async function resend() {
  try {
    const p = pending.get();
    await api('/v1/auth/signups', { method: 'POST', body: { email: p.email, full_name: p.full_name || p.email } });
    cooldown.value = 30;
    error.value = '';
    info.value = 'A new code is on its way.';
  } catch (e) {
    error.value = messageFor(e);
  }
}
</script>

<template>
  <h1>Verify your email</h1>
  <p class="sub">We've sent a 6-digit code to <strong>{{ email }}</strong>. Codes last 15 minutes.</p>
  <form @submit.prevent="submit">
    <div class="otp" @paste="onPaste">
      <input
        v-for="(d, i) in digits" :key="i" :ref="(el) => (boxes[i] = el)"
        :value="d" inputmode="numeric" autocomplete="one-time-code" maxlength="1"
        :aria-label="`Digit ${i + 1}`"
        @input="onInput(i, $event)" @keydown="onKey(i, $event)"
      />
    </div>
    <p v-if="error" class="err" role="alert">{{ error }}</p>
    <p v-if="info" class="hint" role="status">{{ info }}</p>
    <button class="btn" :disabled="loading || code.length < LENGTH">{{ loading ? 'Verifying…' : 'Verify' }}</button>
  </form>
  <p class="small">
    <button v-if="cooldown === 0" type="button" style="background: none; border: 0; color: var(--green); cursor: pointer; font: inherit" @click="resend">Resend code</button>
    <span v-else>Resend code in {{ cooldown }}s</span>
  </p>
</template>
