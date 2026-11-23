<script setup>
// "Add Channel" dialog (Figma): pick WhatsApp or Telegram and add it, or choose "Explore other channels" -> Next.
import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import Icon from './DashIcon.vue';
import { services, setService } from '../lib/account';
import { messageFor } from '../lib/errors';

const props = defineProps({ open: Boolean });
const emit = defineEmits(['close', 'added', 'explore']);

const channels = [
  { key: 'whatsapp', name: 'Whatsapp', icon: 'whatsapp', trial: true },
  { key: 'telegram', name: 'Telegram', icon: 'telegram', trial: true },
];
const EXPLORE = 'explore';
const picked = ref('');
const busy = ref(false);
const error = ref('');

watch(() => props.open, (o) => { if (o) { picked.value = ''; error.value = ''; } });
const toggle = (k) => { picked.value = picked.value === k ? '' : k; error.value = ''; };

// The catalogue (GET .../services) decides what exists for this account's country.
const find = (key) => services.value.find((s) => `${s.code} ${s.name}`.toLowerCase().includes(key));

async function confirm() {
  if (!picked.value) return;
  if (picked.value === EXPLORE) { emit('explore'); return; }
  const svc = find(picked.value);
  if (!svc) { error.value = 'This channel is not available for your account yet.'; return; }
  busy.value = true; error.value = '';
  try { await setService(svc.code, true); emit('added', svc); emit('close'); }
  catch (e) { error.value = messageFor(e); }
  finally { busy.value = false; }
}

const onKey = (e) => { if (e.key === 'Escape' && props.open) emit('close'); };
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="overlay" @mousedown.self="emit('close')">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="ac-title">
        <button class="x" type="button" aria-label="Close" @click="emit('close')"><Icon name="close" :size="26" /></button>
        <h2 id="ac-title">Add Channel</h2>
        <p class="m-sub">New services to expand your offerings and reach more customers.</p>

        <div class="m-opts">
          <button v-for="c in channels" :key="c.key" type="button" class="m-opt" :class="{ on: picked === c.key }" :aria-pressed="picked === c.key" @click="toggle(c.key)">
            <span class="ic"><Icon :name="c.icon" :size="28" /></span>
            <span class="nm">{{ c.name }}</span>
            <span v-if="c.trial" class="badge">Free trial</span>
          </button>
        </div>

        <div class="m-or"><span>other available channels</span></div>

        <button type="button" class="m-opt" :class="{ on: picked === EXPLORE }" :aria-pressed="picked === EXPLORE" @click="toggle(EXPLORE)">
          <span class="ic"><Icon name="card" :size="28" /></span>
          <span class="nm">Explore other channels</span>
        </button>

        <p v-if="error" class="err" role="alert">{{ error }}</p>
        <div class="m-foot">
          <button type="button" class="cancel" @click="emit('close')">Cancel</button>
          <button type="button" class="go" :disabled="!picked || busy" @click="confirm">{{ busy ? 'Adding…' : picked === EXPLORE ? 'Next' : 'Add Channel' }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
