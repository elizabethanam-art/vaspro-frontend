<script setup>
// Row of the account's selected channels + "Add Channels" (opens the Add Channel dialog). Used on Home and Guide.
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import AddChannelModal from './AddChannelModal.vue';
import Icon from './DashIcon.vue';
import { selectedServices } from '../lib/account';

defineProps({ variant: { type: String, default: 'hero' } }); // hero = white button on dark, outline = on white
const router = useRouter();
const adding = ref(false);
const flash = ref('');
function added(svc) { flash.value = `${svc.name} added.`; setTimeout(() => (flash.value = ''), 4000); }
function explore() { adding.value = false; router.push('/guide/products'); }

const ICON = { sms: 'sms', email: 'mail', whatsapp: 'whatsapp', telegram: 'telegram' };
const iconFor = (s) => ICON[Object.keys(ICON).find((k) => `${s.code} ${s.name}`.toLowerCase().includes(k))] ?? 'plus';
</script>

<template>
  <p v-if="flash" class="flash left" role="status">{{ flash }}</p>
  <div class="chips">
    <RouterLink v-for="s in selectedServices" :key="s.code" to="/guide/products?tab=selected" class="chip"><Icon :name="iconFor(s)" :size="26" />{{ s.name }}</RouterLink>
    <button type="button" class="chip" :class="variant === 'outline' ? 'outline' : 'light'" @click="adding = true"><Icon name="plus" :size="26" />Add Channels</button>
  </div>
  <AddChannelModal :open="adding" @close="adding = false" @added="added" @explore="explore" />
</template>
