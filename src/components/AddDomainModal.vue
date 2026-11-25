<script setup>
// "Authenticate your Domain" dialog (Figma): domain, targeted daily traffic, DKIM key length (chosen once).
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import Icon from './DashIcon.vue';
import { addDomain } from '../lib/domains';
import { messageFor } from '../lib/errors';

const props = defineProps({ open: Boolean });
const emit = defineEmits(['close', 'added']);

const domain = ref('');
const traffic = ref(0);
const dkim = ref(1024);
const busy = ref(false);
const error = ref('');

watch(() => props.open, (o) => { if (o) { domain.value = ''; traffic.value = 0; dkim.value = 1024; error.value = ''; } });

// Domain name only: no scheme, no www, no path.
const DOMAIN_RE = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const clean = computed(() => domain.value.trim().toLowerCase());
const valid = computed(() => DOMAIN_RE.test(clean.value) && !clean.value.startsWith('www.'));
const hasPrefix = computed(() => /^(https?:\/\/|www\.)/.test(clean.value));

async function submit() {
  if (!valid.value || busy.value) return;
  busy.value = true; error.value = '';
  try {
    await addDomain({ domain: clean.value, dailyTraffic: Math.max(0, Number(traffic.value) || 0), dkimBits: dkim.value });
    emit('added', clean.value); emit('close');
  } catch (e) { error.value = e?.userMessage ?? messageFor(e); }
  finally { busy.value = false; }
}

const onKey = (e) => { if (e.key === 'Escape' && props.open) emit('close'); };
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="overlay" @mousedown.self="emit('close')">
      <form class="modal dom" role="dialog" aria-modal="true" aria-labelledby="dm-title" @submit.prevent="submit">
        <button class="x" type="button" aria-label="Close" @click="emit('close')"><Icon name="close" :size="26" /></button>
        <h2 id="dm-title">Authenticate your Domain</h2>
        <p class="m-sub">New services to expand your offerings and reach more customers.</p>

        <div class="fld">
          <label class="lbl" for="dm-domain">Domain</label>
          <input id="dm-domain" v-model="domain" type="text" placeholder="example.com" autocomplete="off" autocapitalize="off" spellcheck="false" />
          <p class="hint" :class="{ bad: hasPrefix }">Enter the domain name without prefixes (https:// or www)</p>
        </div>

        <div class="fld">
          <label class="lbl" for="dm-traffic">Targeted Daily Traffic</label>
          <input id="dm-traffic" v-model.number="traffic" type="number" min="0" step="1" inputmode="numeric" />
        </div>

        <div class="fld">
          <p class="lbl" id="dm-dkim">DKIM key length</p>
          <div class="dkim" role="radiogroup" aria-labelledby="dm-dkim">
            <label><input v-model="dkim" type="radio" name="dkim" :value="1024" />1024 bit</label>
            <label><input v-model="dkim" type="radio" name="dkim" :value="2048" />2048 bit</label>
          </div>
          <div class="notice" role="note">
            <span class="bang" aria-hidden="true">!</span>
            <p>The DKIM key length can only be chosen once. You will not be able to change the value later.</p>
          </div>
        </div>

        <p v-if="error" class="err" role="alert">{{ error }}</p>
        <div class="m-foot">
          <button type="button" class="cancel" @click="emit('close')">Cancel</button>
          <button type="submit" class="go" :disabled="!valid || busy">{{ busy ? 'Setting up…' : 'Set up domain' }}</button>
        </div>
      </form>
    </div>
  </Teleport>
</template>
