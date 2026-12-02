<script setup>
// Settings -> Security: Authenticator app (TOTP) and Linked accounts (Google).
// Both need a recent step-up; withStepUp() opens the "Confirm it's you" dialog when the API asks for it (AUTH-4012).
import { ref, computed, onMounted } from 'vue';
import { api } from '../../lib/api';
import { ApiError, messageFor } from '../../lib/errors';
import { withStepUp } from '../../lib/stepUp';
import { totpFlag } from '../../lib/session';
import QrEnroll from '../../components/QrEnroll.vue';

const flash = ref('');

// ---- Authenticator app
const totp = ref('idle'); // idle | enrolling | on
const enrollUrl = ref('');
const recovery = ref([]);
const totpBusy = ref(false);
const totpError = ref('');

async function startTotp() {
  totpBusy.value = true; totpError.value = '';
  try {
    const r = await withStepUp((key) => api('/v1/auth/totp-enrollments', { method: 'POST', authRequired: true, key }));
    enrollUrl.value = r.url; recovery.value = r.recovery_codes ?? [];
    totp.value = 'enrolling';
  } catch (e) { totpError.value = messageFor(e); }
  finally { totpBusy.value = false; }
}
async function confirmTotp(code) {
  totpBusy.value = true; totpError.value = '';
  try {
    await api('/v1/auth/totp-enrollments/confirmation', { method: 'POST', body: { code }, authRequired: true });
    totpFlag.set();
    totp.value = 'on';
  } catch (e) { totpError.value = messageFor(e); }
  finally { totpBusy.value = false; }
}

// ---- Linked accounts (Google)
const link = ref(undefined); // undefined = loading, null = not linked, object = linked
const linkBusy = ref(false);
const linkError = ref('');
const confirmUnlink = ref(false);
const linked = computed(() => !!link.value);
const linkedEmail = computed(() => link.value?.email ?? '');

async function loadLink() {
  try {
    const d = await api('/v1/auth/google/link', { authRequired: true });
    const isLinked = !!(d && (d.provider === 'google' || d.email || d.linked_at)); // fields per the API docs
    link.value = isLinked ? d : null;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) link.value = null; // nothing linked
    else { link.value = null; linkError.value = messageFor(e); }
  }
}
async function startLink() {
  linkBusy.value = true; linkError.value = '';
  try {
    const { authorization_url, state } = await withStepUp((key) => api('/v1/auth/google/link-authorizations', { method: 'POST', authRequired: true, key }));
    sessionStorage.setItem('vaspro:google_state', state);
    sessionStorage.setItem('vaspro:google_mode', 'link'); // the callback page finishes it with POST /v1/auth/google/link
    location.href = authorization_url;
  } catch (e) { linkError.value = messageFor(e); linkBusy.value = false; }
}
async function unlink() {
  linkBusy.value = true; linkError.value = '';
  try {
    await withStepUp((key) => api('/v1/auth/google/link', { method: 'DELETE', authRequired: true, key }));
    link.value = null; confirmUnlink.value = false; flash.value = 'Google account unlinked.';
  } catch (e) { linkError.value = messageFor(e); confirmUnlink.value = false; } // AUTH-4022: Google is the only way in
  finally { linkBusy.value = false; }
}

onMounted(() => {
  flash.value = sessionStorage.getItem('vaspro:flash') || '';
  sessionStorage.removeItem('vaspro:flash');
  totp.value = totpFlag.get() ? 'on' : 'idle';
  loadLink();
});
</script>

<template>
  <h1 class="page">Settings</h1>
  <p class="sub left">Keep your account secure.</p>
  <p v-if="flash" class="flash left" role="status">{{ flash }}</p>

  <section class="sec" aria-labelledby="set-totp">
    <h2 id="set-totp">Authenticator app</h2>
    <template v-if="totp === 'on'">
      <p class="sec-p">Your authenticator app is on. Every sign-in asks for a code from it.</p>
    </template>
    <template v-else-if="totp === 'enrolling'">
      <p class="sec-p">Scan the QR code with an authenticator app, save your recovery codes, then enter the 6-digit code.</p>
      <div class="sec-enroll"><QrEnroll :url="enrollUrl" :recovery-codes="recovery" :loading="totpBusy" :error="totpError" @confirm="confirmTotp" /></div>
    </template>
    <template v-else>
      <p class="sec-p">Add a second step to sign-in with a 6-digit code from an authenticator app. You'll be asked to confirm it's you first.</p>
      <button type="button" class="pbtn" :disabled="totpBusy" @click="startTotp">{{ totpBusy ? 'Starting…' : 'Turn on authenticator app' }}</button>
      <p v-if="totpError" class="err left" role="alert">{{ totpError }}</p>
    </template>
  </section>

  <section class="sec" aria-labelledby="set-linked">
    <h2 id="set-linked">Linked accounts</h2>
    <div class="sec-row">
      <div>
        <p class="sec-name">Google</p>
        <p class="sec-p">
          <template v-if="link === undefined">Checking…</template>
          <template v-else-if="linked">Linked<template v-if="linkedEmail"> · {{ linkedEmail }}</template>. You can sign in with Google.</template>
          <template v-else>Not linked. Link it to sign in with one click.</template>
        </p>
      </div>
      <template v-if="link !== undefined">
        <button v-if="!linked" type="button" class="pbtn" :disabled="linkBusy" @click="startLink">{{ linkBusy ? 'Connecting…' : 'Link Google' }}</button>
        <button v-else-if="!confirmUnlink" type="button" class="pbtn ghost" @click="confirmUnlink = true">Unlink</button>
        <span v-else class="sec-confirm">
          Unlink Google?
          <button type="button" class="pbtn danger" :disabled="linkBusy" @click="unlink">{{ linkBusy ? 'Unlinking…' : 'Yes, unlink' }}</button>
          <button type="button" class="pbtn ghost" @click="confirmUnlink = false">Cancel</button>
        </span>
      </template>
    </div>
    <p v-if="linkError" class="err left" role="alert">{{ linkError }}</p>
  </section>
</template>
