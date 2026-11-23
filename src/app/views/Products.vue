<script setup>
// Products (Figma): "Selected Products" / "Available products". Each product maps onto the account's service catalogue
// (GET /v1/accounts/tenants/{id}/services); "Request Product" = PUT .../services/{code}, "Remove" = DELETE.
import { ref, computed, onMounted } from 'vue';
import Icon from '../../components/DashIcon.vue';
import { tenant, services, loadAccount, setServices } from '../../lib/account';
import { messageFor } from '../../lib/errors';

// `match` picks catalogue entries by code/name. Only the Payments text is from the design; the other texts are placeholders.
const PRODUCTS = [
  { key: 'payments', title: 'Payments', icon: 'payments', tone: 'pink', match: ['collection', 'payout', 'payment'], text: 'Manage your payment services and integrations to make collecting and processing customer payments simple.' },
  { key: 'surveys', title: 'Surveys', icon: 'survey', tone: 'mauve', match: ['survey'], text: 'Create surveys and collect feedback from your customers.' },
  { key: 'rewards', title: 'Rewards', icon: 'gift', tone: 'peach', match: ['reward'], text: 'Reward your customers with airtime and data.' },
  { key: 'campaigns', title: 'Campaigns', icon: 'team', tone: 'blue', match: ['campaign'], text: 'Plan and run messaging campaigns for your audience.' },
  { key: 'premium', title: 'Premium Services', icon: 'badge', tone: 'sage', match: ['premium'], text: 'Get access to premium services for your business.' },
  { key: 'contacts', title: 'Contacts', icon: 'idcard', tone: 'slate', match: ['contact'], text: 'Import and manage your contacts and groups.' },
];

const tab = ref('available');
const error = ref('');
const busy = ref('');
const loading = ref(true);
onMounted(() => loadAccount().catch((e) => { error.value = messageFor(e); }).finally(() => { loading.value = false; }));

const items = computed(() => PRODUCTS.map((p) => {
  const svcs = services.value.filter((s) => p.match.some((m) => `${s.code} ${s.name}`.toLowerCase().includes(m)));
  const chosen = svcs.filter((s) => s.selected);
  return { ...p, svcs, selected: chosen.length > 0, locked: chosen.some((s) => s.locked) };
}));
const available = computed(() => items.value.filter((p) => !p.selected));
const selected = computed(() => items.value.filter((p) => p.selected));

async function act(p, on) {
  error.value = '';
  const todo = p.svcs.filter((s) => s.selected !== on);
  if (on && !p.svcs.length) { error.value = `${p.title} isn't available for your account yet.`; return; }
  busy.value = p.key;
  try { await setServices(todo.map((s) => s.code), on); } catch (e) { error.value = messageFor(e); } finally { busy.value = ''; }
}
</script>

<template>
  <header class="phead">
    <Icon name="network" :size="76" class="mark" />
    <div>
      <h1>Products</h1>
      <p>Explore and manage your products, with everything you need to configure and deliver your services in one place.</p>
    </div>
    <span class="grow"></span>
    <button type="button" class="req-top" @click="tab = 'available'">Request Product</button>
  </header>

  <div class="tabs" role="tablist">
    <button type="button" role="tab" :aria-selected="tab === 'selected'" :class="{ on: tab === 'selected' }" @click="tab = 'selected'">Selected Products</button>
    <button type="button" role="tab" :aria-selected="tab === 'available'" :class="{ on: tab === 'available' }" @click="tab = 'available'">Available products</button>
  </div>

  <p v-if="error" class="err left" role="alert">{{ error }}</p>
  <p v-if="loading && !tenant" class="sub left">Loading…</p>

  <div v-else-if="tab === 'available'" class="pgrid">
    <article v-for="p in available" :key="p.key" class="pcard">
      <h3><span class="ptile" :class="p.tone"><Icon :name="p.icon" :size="30" /></span>{{ p.title }}</h3>
      <div class="more">
        <p>{{ p.text }}</p>
        <hr />
        <button type="button" class="req-link" :disabled="busy === p.key" @click="act(p, true)">{{ busy === p.key ? 'Requesting…' : 'Request Product' }}<Icon name="chevright" :size="16" /></button>
      </div>
    </article>
    <p v-if="!available.length" class="sub left wide-note">You've selected every available product.</p>
  </div>

  <div v-else class="pgrid">
    <article v-for="p in selected" :key="p.key" class="pcard">
      <h3><span class="ptile" :class="p.tone"><Icon :name="p.icon" :size="30" /></span>{{ p.title }}</h3>
      <div class="more">
        <p>{{ p.text }}<template v-if="p.locked"> <em>Locked until your account is verified.</em></template></p>
        <hr />
        <button type="button" class="req-link" :disabled="busy === p.key" @click="act(p, false)">{{ busy === p.key ? 'Removing…' : 'Remove Product' }}<Icon name="chevright" :size="16" /></button>
      </div>
    </article>
    <p v-if="!selected.length" class="sub left wide-note">No products selected yet. Pick one under “Available products”.</p>
  </div>
</template>
