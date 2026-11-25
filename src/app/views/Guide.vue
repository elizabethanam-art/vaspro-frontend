<script setup>
// Guide: "Get started as Business Owner" — a 3-step accordion.
// Sending itself needs the messaging API, which is not in the API docs yet, so "Send message" is disabled for now.
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ChannelBar from '../../components/ChannelBar.vue';
import Icon from '../../components/DashIcon.vue';
import StepCard from '../../components/StepCard.vue';
import GuideEmail from '../../components/GuideEmail.vue';
import { tenant, loadAccount, selectedServices } from '../../lib/account';

// Channel being guided: ?channel=sms|email, otherwise the first of the account's selected channels (SMS by default).
const route = useRoute();
const router = useRouter();
const has = (k) => selectedServices.value.some((s) => `${s.code} ${s.name}`.toLowerCase().includes(k));
const channel = computed(() => {
  const q = route.query.channel;
  if (q === 'sms' || q === 'email') return q;
  return !has('sms') && has('email') ? 'email' : 'sms';
});
const pick = (k) => router.replace({ path: route.path, query: { ...route.query, channel: k } });

const openStep = ref(1); // accordion: one step open at a time
const toggleStep = (n) => { openStep.value = openStep.value === n ? 0 : n; };

const recipients = ref('');
const sender = ref('');
const message = ref('');
const mode = ref(''); // step 2: 'one' | 'two'
const country = ref('');
onMounted(() => loadAccount().catch(() => {}));

// Sender options: the account name until sender IDs have an API.
const senders = computed(() => (tenant.value ? [tenant.value.display_name] : []));
watch(senders, (l) => { if (!sender.value && l.length) sender.value = l[0]; }, { immediate: true });
const senderName = computed(() => sender.value || senders.value[0] || 'Sender');

// Country list: the account's own country (the API only has the KE country pack today).
const countries = computed(() => {
  const code = tenant.value?.country_code;
  if (!code) return [];
  let name = code;
  try { name = new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code; } catch { /* keep the code */ }
  return [{ code, name }];
});
watch(countries, (l) => { if (!country.value && l.length) country.value = l[0].code; }, { immediate: true });

const features = [
  { title: 'Bulk Messaging.', icon: 'bubbles', tone: 'ink', text: 'Send SMS messages to multiple recipients at once, making it easy to reach your audience.' },
  { title: 'Campaign Scheduling.', icon: 'calendar', tone: 'green', text: 'Plan and schedule your SMS campaigns ahead of time to ensure messages reach your audience .' },
  { title: 'Delivery Tracking.', icon: 'tray', tone: 'red', text: 'Track message delivery in real time and monitor the status of your SMS campaigns with ease.' },
];

const numbers = computed(() => recipients.value.split(/[\s,;]+/).filter(Boolean));
const segments = computed(() => (message.value.length ? Math.ceil(message.value.length / 160) : 0));
</script>

<template>
  <h1 class="page big">Get started as Business Owner</h1>
  <ChannelBar variant="outline" selectable :active="channel" @select="pick" />

  <template v-if="channel === 'sms'">
  <StepCard :num="1" title="Send Your First Message" :open="openStep === 1" @toggle="toggleStep(1)">
    <p class="intro">Reach your audience instantly by creating and sending your first message. Share important updates, promotions, and announcements with your customers.</p>
    <div class="two">
      <form class="compose" @submit.prevent>
        <h3>Send a message</h3>

        <label for="rcp">Recepients</label>
        <div class="sel">
          <input id="rcp" v-model="recipients" type="text" placeholder="e.g. 254700000000, 254711111111" autocomplete="off" />
          <Icon name="chevdown" :size="22" />
        </div>
        <RouterLink to="/contacts" class="from-contacts">Add from contacts</RouterLink>

        <label for="snd">Sender</label>
        <div class="sel">
          <select id="snd" v-model="sender">
            <option v-for="s in senders" :key="s" :value="s">{{ s }}</option>
          </select>
          <Icon name="chevdown" :size="22" />
        </div>

        <label for="msg">Message</label>
        <textarea id="msg" v-model="message" rows="5"></textarea>
        <p class="count">{{ message.length }} characters · {{ segments }} SMS<span v-if="numbers.length"> · {{ numbers.length }} recipient{{ numbers.length === 1 ? '' : 's' }}</span></p>

        <button class="send" type="submit" disabled title="Sending isn't available yet">Send message</button>
        <p class="note">Sending will be enabled once the messaging API is available.</p>
      </form>

      <div class="phone" aria-label="Message preview">
        <span class="notch"></span>
        <p class="who-name">{{ senderName }}</p>
        <div class="bubble" :class="{ empty: !message }">{{ message }}</div>
      </div>
    </div>
  </StepCard>

  <StepCard :num="2" title="Set up your SMS sender." required :open="openStep === 2" @toggle="toggleStep(2)">
    <p class="intro">Choose the applications you'd like to use as your SMS sender and configure how your messages are sent to your customers.</p>

    <label class="q" for="ctry">Which country are you sending your messages to?</label>
    <div class="sel wide">
      <select id="ctry" v-model="country">
        <option v-for="c in countries" :key="c.code" :value="c.code">{{ c.name }}</option>
      </select>
      <Icon name="chevdown" :size="22" />
    </div>

    <p class="q gap" id="mode-q">Select your preferred messaging option:</p>
    <div class="modes" role="radiogroup" aria-labelledby="mode-q">
      <button type="button" role="radio" class="mode" :class="{ on: mode === 'one' }" :aria-checked="mode === 'one'" @click="mode = 'one'">
        <h4>One way</h4>
        <p>Send messages to your audience without requiring a response. Ideal for announcements, alerts, updates, and promotional campaigns.</p>
      </button>
      <button type="button" role="radio" class="mode" :class="{ on: mode === 'two' }" :aria-checked="mode === 'two'" @click="mode = 'two'">
        <h4>Two way</h4>
        <p>Enable two-way messaging to send messages and receive responses from your audience.</p>
      </button>
    </div>
  </StepCard>

  <StepCard :num="3" title="Broadcast for sending one-way messages." :open="openStep === 3" @toggle="toggleStep(3)">
    <p class="intro">Create and send your SMS campaigns effortlessly with Broadcast.</p>
    <div class="feats">
      <article v-for="f in features" :key="f.title" class="feat">
        <h4><span class="tile round" :class="f.tone"><Icon :name="f.icon" :size="26" /></span>{{ f.title }}</h4>
        <p>{{ f.text }}</p>
      </article>
    </div>
    <RouterLink to="/guide/products" class="next-link">Explore products<Icon name="chevright" :size="16" /></RouterLink>
  </StepCard>
  </template>
  <GuideEmail v-else />
</template>
