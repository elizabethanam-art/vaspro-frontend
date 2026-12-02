<script setup>
// 6-digit authenticator code, or a recovery code ("use a recovery code" link). Used after password and Google sign-in.
import { ref } from 'vue';
defineProps({ loading: Boolean, error: { type: String, default: '' }, submitLabel: { type: String, default: 'Continue' } });
const emit = defineEmits(['submit']);
const code = ref('');
const recovery = ref(false);
const flip = () => { recovery.value = !recovery.value; code.value = ''; };
defineExpose({ clear: () => { code.value = ''; } });
</script>

<template>
  <form @submit.prevent="emit('submit', code.trim())">
    <label for="tf-code">{{ recovery ? 'Recovery code' : '6-digit code' }}</label>
    <input id="tf-code" v-model="code" type="text" :inputmode="recovery ? 'text' : 'numeric'" autocomplete="one-time-code" autocapitalize="off" spellcheck="false" required />
    <p v-if="error" class="err" role="alert">{{ error }}</p>
    <button class="btn" style="margin-top: 23px" :disabled="loading || !code.trim()">{{ loading ? 'Verifying…' : submitLabel }}</button>
    <p class="small center"><button type="button" class="linkbtn" @click="flip">{{ recovery ? 'Use authenticator code' : 'Use a recovery code' }}</button></p>
  </form>
  <slot />
</template>
