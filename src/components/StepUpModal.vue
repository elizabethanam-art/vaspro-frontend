<script setup>
// "Confirm it's you" dialog, opened by withStepUp() when the API answers AUTH-4012.
//   authenticator app:  POST /v1/auth/step-up/totp {code}
//   email code:         POST /v1/auth/step-up/email, then POST /v1/auth/step-up/email/confirmation {code}
import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import Icon from './DashIcon.vue';
import { api } from '../lib/api';
import { messageFor } from '../lib/errors';
import { totpFlag } from '../lib/session';
import { stepUp, settleStepUp } from '../lib/stepUp';

const mode = ref('email'); // 'totp' | 'email'
const code = ref('');
const busy = ref(false);
const error = ref('');
const info = ref('');

async function sendEmail() {
  busy.value = true; error.value = '';
  try { await api('/v1/auth/step-up/email', { method: 'POST' }); info.value = 'We emailed you a code.'; }
  catch (e) { error.value = messageFor(e); }
  finally { busy.value = false; }
}
watch(() => stepUp.open, (o) => {
  if (!o) return;
  code.value = ''; error.value = ''; info.value = '';
  mode.value = totpFlag.get() ? 'totp' : 'email'; // a user without TOTP steps up by email
  if (mode.value === 'email') sendEmail();
});
function switchMode() {
  mode.value = mode.value === 'totp' ? 'email' : 'totp';
  code.value = ''; error.value = ''; info.value = '';
  if (mode.value === 'email') sendEmail();
}
async function submit() {
  busy.value = true; error.value = '';
  try {
    if (mode.value === 'totp') await api('/v1/auth/step-up/totp', { method: 'POST', body: { code: code.value.trim() } });
    else await api('/v1/auth/step-up/email/confirmation', { method: 'POST', body: { code: code.value.trim() } });
    settleStepUp(true);
  } catch (e) { error.value = messageFor(e); }
  finally { busy.value = false; }
}
const onKey = (e) => { if (e.key === 'Escape' && stepUp.open) settleStepUp(false); };
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <Teleport to="body">
    <div v-if="stepUp.open" class="overlay" @mousedown.self="settleStepUp(false)">
      <form class="modal su" role="dialog" aria-modal="true" aria-labelledby="su-title" @submit.prevent="submit">
        <button class="x" type="button" aria-label="Close" @click="settleStepUp(false)"><Icon name="close" :size="26" /></button>
        <h2 id="su-title">Confirm it's you</h2>
        <p class="m-sub">{{ mode === 'totp' ? 'Enter the 6-digit code from your authenticator app to continue.' : 'Enter the code we emailed you to continue.' }}</p>
        <label class="lbl" for="su-code">{{ mode === 'totp' ? 'Authenticator code' : 'Email code' }}</label>
        <input id="su-code" v-model="code" class="su-in" type="text" inputmode="numeric" autocomplete="one-time-code" required />
        <p v-if="info && !error" class="su-info" role="status">{{ info }}</p>
        <p v-if="error" class="err" role="alert">{{ error }}</p>
        <p class="su-alt">
          <button type="button" class="linkbtn" @click="switchMode">{{ mode === 'totp' ? 'Email me a code instead' : 'Use my authenticator app instead' }}</button>
          <button v-if="mode === 'email'" type="button" class="linkbtn" :disabled="busy" @click="sendEmail">Resend code</button>
        </p>
        <div class="m-foot">
          <button type="button" class="cancel" @click="settleStepUp(false)">Cancel</button>
          <button type="submit" class="go" :disabled="busy || !code.trim()">{{ busy ? 'Checking…' : 'Confirm' }}</button>
        </div>
      </form>
    </div>
  </Teleport>
</template>
