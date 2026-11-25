<script setup>
// Two pages from one view (Figma), chosen by the `kind` prop: /guide/products (Payments, Surveys, Rewards, ...) and
// /guide/channels (SMS, Emails, WhatsApp, Telegram, USSDs, Shortcodes). Each has "Selected Products" / "Available products" tabs.
// Everything maps onto the account's service catalogue (GET /v1/accounts/tenants/{id}/services);
// "Request Product" = PUT .../services/{code}, "Remove" = DELETE.
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import Icon from '../../components/DashIcon.vue';
import { tenant, services, loadAccount, setServices } from '../../lib/account';
import { messageFor } from '../../lib/errors';
import { PRODUCTS, isProductService } from '../../lib/catalog';

// Channels = catalogue services that aren't part of a product. Known ones get their design icon/title/text.
const CHANNELS = [
  { match: 'sms', title: 'SMS', icon: 'sms', tone: 'pink', text: 'Send and receive text messages to reach your customers instantly.' },
  { match: 'email', title: 'Emails', icon: 'mail', tone: 'mauve', text: 'Send emails and newsletters to keep your customers informed.' },
  { match: 'whatsapp', title: 'WhatsApp', icon: 'whatsapp', tone: 'green', text: 'Chat with your customers on WhatsApp.' },
  { match: 'telegram', title: 'Telegram', icon: 'telegram', tone: 'blue', text: 'Reach your customers on Telegram.' },
  { match: 'ussd', title: 'USSDs', icon: 'ussd', tone: 'pink', text: 'Let customers reach your services from any phone with USSD menus.' },
  { match: 'shortcode', title: 'Shortcodes', icon: 'code', tone: 'mauve', text: 'Get a short number your customers can text to reach you.' },
];
const TONES = ['pink', 'mauve', 'peach', 'blue', 'sage', 'slate'];

const props = defineProps({ kind: { type: String, default: 'products' } }); // 'products' | 'channels'
const isChannelPage = computed(() => props.kind === 'channels');
const noun = computed(() => (isChannelPage.value ? 'Channel' : 'Product'));

const route = useRoute();
// Design: Channels opens on what you already use, Products on what you can request. ?tab= overrides.
const defaultTab = () => (route.query.tab === 'selected' || route.query.tab === 'available' ? route.query.tab : isChannelPage.value ? 'selected' : 'available');
const tab = ref(defaultTab());
watch(() => route.query.tab, (t) => { if (t === 'selected' || t === 'available') tab.value = t; });
watch(() => props.kind, () => { tab.value = defaultTab(); error.value = ''; });
const error = ref('');
const busy = ref('');
const loading = ref(true);
onMounted(() => loadAccount().catch((e) => { error.value = messageFor(e); }).finally(() => { loading.value = false; }));

const products = computed(() => PRODUCTS.map((p) => {
  const svcs = services.value.filter((s) => p.match.some((m) => `${s.code} ${s.name}`.toLowerCase().includes(m)));
  const chosen = svcs.filter((s) => s.selected);
  return { ...p, svcs, selected: chosen.length > 0, locked: chosen.some((s) => s.locked) };
}));
const channels = computed(() => services.value.filter((s) => !isProductService(s)).map((s, i) => {
  const k = CHANNELS.find((x) => `${s.code} ${s.name}`.toLowerCase().includes(x.match));
  return {
    key: `ch:${s.code}`, svcs: [s], tone: k?.tone ?? TONES[i % TONES.length],
    title: k?.title ?? s.name, icon: k?.icon ?? 'channels',
    text: k?.text ?? `Use ${s.name} to connect with and reach your customers.`,
    selected: !!s.selected, locked: !!s.locked,
  };
}));

// This page's items: products (Payments, Surveys, ...) or channels (SMS, Emails, ...).
const items = computed(() => (isChannelPage.value ? channels.value : products.value));
const selected = computed(() => items.value.filter((x) => x.selected));
const available = computed(() => items.value.filter((x) => !x.selected));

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
    <template v-if="isChannelPage">
      <Icon name="channels" :size="76" class="mark" />
      <div>
        <h1>Channels</h1>
        <p>Manage your communication channels and choose how you connect with and reach your customers.</p>
      </div>
    </template>
    <template v-else>
      <Icon name="network" :size="76" class="mark" />
      <div>
        <h1>Products</h1>
        <p>Explore and manage your products, with everything you need to configure and deliver your services in one place.</p>
      </div>
    </template>
    <span class="grow"></span>
    <button type="button" class="req-top" @click="tab = 'available'">Request {{ noun }}</button>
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
    <p v-if="!available.length" class="sub left wide-note">You've selected every available {{ noun.toLowerCase() }}.</p>
  </div>

  <div v-else class="pgrid">
    <article v-for="p in selected" :key="p.key" class="pcard">
      <h3><span class="ptile" :class="p.tone"><Icon :name="p.icon" :size="30" /></span>{{ p.title }}</h3>
      <div class="more">
        <p>{{ p.text }}<template v-if="p.locked"> <em>Locked until your account is verified.</em></template></p>
        <hr />
        <button type="button" class="req-link" :disabled="busy === p.key" @click="act(p, false)">{{ busy === p.key ? 'Removing…' : `Remove ${noun}` }}<Icon name="chevright" :size="16" /></button>
      </div>
    </article>
    <p v-if="!selected.length" class="sub left wide-note">Nothing selected yet. Pick one under “Available products”.</p>
  </div>
</template>
