<script setup>
// Shows the otpauth QR + the one-time recovery codes, then asks for a first code to confirm.
// Shared by the Google first-time flow and Settings -> Authenticator app.
import { ref, watch, onMounted } from 'vue';
const props = defineProps({ url: { type: String, required: true }, recoveryCodes: { type: Array, default: () => [] }, loading: Boolean, error: { type: String, default: '' } });
const emit = defineEmits(['confirm']);
const qr = ref('');
const saved = ref(false);
const code = ref('');
async function draw() { const QRCode = (await import('qrcode')).default; qr.value = await QRCode.toDataURL(props.url, { margin: 1, width: 200 }); }
onMounted(draw);
watch(() => props.url, draw);
</script>

<template>
  <img v-if="qr" class="qr" :src="qr" width="200" height="200" alt="QR code for your authenticator app" />
  <div class="codes" aria-label="Recovery codes"><span v-for="c in recoveryCodes" :key="c">{{ c }}</span></div>
  <p class="hint">Recovery codes are shown only once. Store them somewhere safe.</p>
  <button v-if="!saved" type="button" class="btn ghost" @click="saved = true">I've saved these</button>
  <form v-else @submit.prevent="emit('confirm', code.trim())">
    <label for="qr-code">6-digit code from your app</label>
    <input id="qr-code" v-model="code" type="text" inputmode="numeric" autocomplete="one-time-code" required />
    <p v-if="error" class="err" role="alert">{{ error }}</p>
    <button class="btn" style="margin-top: 23px" :disabled="loading || !code.trim()">{{ loading ? 'Confirming…' : 'Confirm' }}</button>
  </form>
</template>
