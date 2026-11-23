<script setup>
import { onMounted, ref } from 'vue';
import { services, tenant, loadAccount, setService } from '../../lib/account';
import { messageFor } from '../../lib/errors';

const error = ref('');
const busy = ref('');
onMounted(() => loadAccount().catch((e) => { error.value = messageFor(e); }));

async function toggle(s) {
  busy.value = s.code; error.value = '';
  try { await setService(s.code, !s.selected); } catch (e) { error.value = messageFor(e); } finally { busy.value = ''; }
}
const state = (s) => (!s.selected ? '' : s.locked ? 'Locked until your account is verified' : s.status ?? 'selected');
</script>

<template>
  <h1 class="page">Channels &amp; services</h1>
  <p class="sub left">Pick what your account uses. Services above your tier stay locked until verification reaches them.</p>
  <p v-if="error" class="err left" role="alert">{{ error }}</p>
  <p v-else-if="!tenant" class="sub left">Loading…</p>
  <ul v-else class="svc">
    <li v-for="s in services" :key="s.code">
      <div><strong>{{ s.name }}</strong><small>Needs {{ s.min_tier }} tier<template v-if="state(s)"> · {{ state(s) }}</template></small></div>
      <button class="btn" :class="{ ghost: s.selected }" :disabled="busy === s.code" @click="toggle(s)">{{ s.selected ? 'Remove' : 'Select' }}</button>
    </li>
  </ul>
</template>
