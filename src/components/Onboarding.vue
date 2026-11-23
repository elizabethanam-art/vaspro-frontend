<script setup>
import { reactive, ref, computed, onMounted } from 'vue';
import { api } from '../lib/api';
import { messageFor } from '../lib/errors';
import { pending, SHOW_CUSTOMIZATION_ONCE, isCustomized, markCustomized } from '../lib/session';
import Icon from './Icon.vue';

// One island holds all five steps, so every answer lives in one object.
const steps = [
  { key: 'services', title: 'Customization', sub: 'Welcome, thousands of businesses use Vaspro.', q: 'What list of Services would you like to access from Vaspro?', size: 'narrow', items: ['Communication', 'Payments', 'Rewards', 'Surveys'] },
  { key: 'channels', title: 'Communication channels', sub: 'Welcome, thousands of businesses use Vaspro.', q: 'What list of Services would you like to access from Vaspro?', size: 'narrow', items: ['SMS', 'Email', 'WhatsApp', 'Slack', 'Telegram'] },
  { key: 'experience', title: 'Customize your Experience', sub: 'Tailor your VasPro experience to your business needs by selecting your preferences, services, and tools.', multi: true, size: 'wide-step', items: [
    ['Bulk SMS', 'Reach thousands of customers at once with reliable bulk SMS.'],
    ['Marketing', 'Promote your business and reach your target audience.'],
    ['Customer Support', 'Provide timely support through SMS and messaging services.'],
    ['Authentication', 'Secure your account with reliable authentication.'],
    ['Transactions', 'Manage business transactions with secure payment processing.'] ] },
  { key: 'platform', title: 'Customize Your Experience', sub: "Choose how you want to integrate and use VasPro's services.", q: 'How would you like to use our platform?', left: true, size: 'mid', icons: ['share', 'code', 'layout'], items: ['Connect AI tools to VasPro services with MCP.', 'Integrate VasPro services using APIs and SDKs.', 'Use VasPro services directly through our web interface.'] },
];
const ranges = ['Under 1,000', '1,000–10,000', '10,000–100,000', '100,000+'];

const ICONS = { Communication: 'users', Payments: 'payments', Rewards: 'gift', Surveys: 'survey', SMS: 'sms', Email: 'mail', WhatsApp: 'whatsapp', Slack: 'slack', Telegram: 'telegram', 'Bulk SMS': 'sms', Marketing: 'megaphone', 'Customer Support': 'headset', Authentication: 'shield', Transactions: 'swap' };
const dir = ref('next'); // slide direction of the step animation
const go = (n) => { dir.value = n > 0 ? 'next' : 'back'; step.value += n; };

const step = ref(0); // 0..3 = choice steps, 4 = business details
const answers = reactive({ services: [], channels: [], experience: [], platform: [], business: '', reach: '', company: '' });
const needsName = ref(false); // Google sign-ups have no company name yet
const ready = ref(false); // the steps only show once we know the user is signed in
const existingTenant = ref(''); // set when the user already has an account (signed in before)

onMounted(async () => {
  needsName.value = !pending.get().company;
  try {
    // Login comes BEFORE these screens. Not signed in -> api() sends the user to /login.
    await api('/v1/auth/sessions', { authRequired: true });
    const { memberships } = await api('/v1/accounts/me/memberships', { authRequired: true });
    const active = (memberships ?? []).filter((m) => m.status === 'active');
    if (active.length) {
      const id = active[0].tenant_id;
      await api('/v1/auth/sessions/current/tenant', { method: 'PUT', authRequired: true, body: { tenant_id: id } });
      //if (!SHOW_CUSTOMIZATION_ONCE || isCustomized(id)) { location.href = '/app'; return; } // nothing left to set up
           const redo = new URLSearchParams(location.search).has('redo');
      if (!redo && (!SHOW_CUSTOMIZATION_ONCE || isCustomized(id))) { location.href = '/app'; return; } // nothing left to set up
      existingTenant.value = id; // has an account: the screens only collect preferences
      needsName.value = false;
    }
    ready.value = true;
  } catch (e) {
    error.value = messageFor(e);
  }
});

// Best effort: tick the catalogue services that match what the user chose (codes come from the API).
const KEYS = { 'bulk sms': 'sms', sms: 'sms', email: 'email', whatsapp: 'whatsapp', slack: 'slack', telegram: 'telegram', payments: 'pay', transactions: 'pay', rewards: 'reward', surveys: 'survey', authentication: 'auth', marketing: 'market', 'customer support': 'support' };
function matchCodes(services, labels) {
  const keys = new Set(labels.map((l) => KEYS[l.toLowerCase()]).filter(Boolean));
  return services.filter((svc) => [...keys].some((k) => `${svc.code} ${svc.name}`.toLowerCase().includes(k))).map((svc) => svc.code);
}
const loading = ref(false);
const error = ref('');

const current = computed(() => steps[step.value]);
const label = (it) => (Array.isArray(it) ? it[0] : it);
const isOn = (it) => answers[current.value.key].includes(label(it));

function toggle(it) {
  const list = answers[current.value.key];
  const name = label(it);
  if (current.value.multi) {
    answers[current.value.key] = list.includes(name) ? list.filter((x) => x !== name) : [...list, name];
  } else {
    answers[current.value.key] = list.includes(name) ? [] : [name];
  }
}

async function finish() {
  loading.value = true;
  error.value = '';
  try {
    let id = existingTenant.value;
    if (!id) { // first time: create the account, then select it
      const p = pending.get();
      const name = p.company || answers.company || p.full_name;
      const tenant = await api('/v1/accounts/tenants', { method: 'POST', authRequired: true, body: { display_name: name, country_code: p.country || 'KE' } });
      id = tenant.id;
      await api('/v1/auth/sessions/current/tenant', { method: 'PUT', authRequired: true, body: { tenant_id: id } });
    }
    try {
      const { services } = await api(`/v1/accounts/tenants/${id}/services`, { authRequired: true });
      const labels = [...answers.services, ...answers.channels, ...answers.experience];
      for (const code of matchCodes(services, labels)) await api(`/v1/accounts/tenants/${id}/services/${code}`, { method: 'PUT', authRequired: true });
    } catch {} // services can be changed later in the dashboard
    markCustomized(id);
    pending.clear();
    window.location.href = '/app';
  } catch (e) {
    error.value = messageFor(e);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <p v-if="!ready" :class="error ? 'err' : 'sub'" role="status">{{ error || 'Checking your session…' }}</p>
  <Transition v-else :name="dir === 'back' ? 'step-back' : 'step'" mode="out-in">
    <section v-if="step < steps.length" :key="step" :class="current.size">
      <h1>{{ current.title }}</h1>
      <p class="sub">{{ current.sub }}</p>
      <label v-if="current.q">{{ current.q }}</label>
      <div class="opts" :class="{ grid: current.multi, 'has-sel': answers[current.key].length > 0 }">
        <button
          v-for="(it, i) in current.items" :key="label(it)" type="button"
          class="opt" :class="{ rich: Array.isArray(it), left: current.left, on: isOn(it) }"
          :style="{ '--i': i }" :aria-pressed="isOn(it)" @click="toggle(it)"
        >
          <Icon :name="ICONS[label(it)] ?? current.icons?.[i]" />
          <template v-if="Array.isArray(it)"><span>{{ it[0] }}</span><small>{{ it[1] }}</small></template>
          <span v-else>{{ it }}</span>
        </button>
      </div>
      <div class="row">
        <button v-if="step > 0" type="button" class="btn ghost" @click="go(-1)">Back</button>
        <button type="button" class="btn" @click="go(1)">Next</button>
      </div>
    </section>

    <section v-else key="business" class="mid">
      <h1>Tell Us About Your Business</h1>
      <p class="sub">Share a little about your business and the number of customers you aim to reach so we can tailor VasPro to your needs.</p>
      <form @submit.prevent="finish">
        <template v-if="needsName">
          <label for="cname">Company name</label>
          <input id="cname" v-model.trim="answers.company" type="text" required />
        </template>
        <label for="biz">What does your company do?</label>
        <input id="biz" v-model.trim="answers.business" type="text" />
        <label for="reach">How many people do you need to contact in a month?</label>
        <select id="reach" v-model="answers.reach">
          <option value="">Select</option>
          <option v-for="r in ranges" :key="r">{{ r }}</option>
        </select>
        <p v-if="error" class="err" role="alert">{{ error }}</p>
        <div class="row">
          <button type="button" class="btn ghost" @click="go(-1)">Back</button>
          <button class="btn" :disabled="loading">{{ loading ? 'Saving…' : 'Go to homepage' }}</button>
        </div>
      </form>
    </section>
  </Transition>
</template>