<script setup>
// Row of the account's selected channels + "Add Channels" (opens the Add Channel dialog). Used on Home and Guide.
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import AddChannelModal from './AddChannelModal.vue';
import Icon from './DashIcon.vue';
import { selectedServices } from '../lib/account';
import { isProductService } from '../lib/catalog';

const props = defineProps({
  variant: { type: String, default: 'hero' }, // hero = white button on dark, outline = on white
  selectable: Boolean, // Guide: SMS / Email chips switch the guide instead of opening the products page
  active: { type: String, default: '' },      // which channel key is currently shown (selectable mode)
});
const emit = defineEmits(['select']);
const router = useRouter();
// Channels only: products (Collections, Payouts, Surveys, ...) live on the Products page.
const channelServices = computed(() => selectedServices.value.filter((s) => !isProductService(s)));
const adding = ref(false);
const flash = ref('');
function added(svc) { flash.value = `${svc.name} added.`; setTimeout(() => (flash.value = ''), 4000); }
function explore() { adding.value = false; router.push('/guide/channels?tab=available'); }

const ICON = { sms: 'sms', email: 'mail', whatsapp: 'whatsapp', telegram: 'telegram' };
const keyFor = (s) => Object.keys(ICON).find((k) => `${s.code} ${s.name}`.toLowerCase().includes(k)) ?? '';
const hasGuide = (s) => ['sms', 'email'].includes(keyFor(s));
const iconFor = (s) => ICON[Object.keys(ICON).find((k) => `${s.code} ${s.name}`.toLowerCase().includes(k))] ?? 'plus';
</script>

<template>
  <p v-if="flash" class="flash left" role="status">{{ flash }}</p>
  <div class="chips">
    <template v-for="s in channelServices" :key="s.code">
      <button v-if="selectable && hasGuide(s)" type="button" class="chip" :class="{ active: active === keyFor(s) }" :aria-pressed="active === keyFor(s)" @click="emit('select', keyFor(s))"><Icon :name="iconFor(s)" :size="26" />{{ s.name }}</button>
      <RouterLink v-else to="/guide/channels?tab=selected" class="chip"><Icon :name="iconFor(s)" :size="26" />{{ s.name }}</RouterLink>
    </template>
    <button type="button" class="chip" :class="variant === 'outline' ? 'outline' : 'light'" @click="adding = true"><Icon name="plus" :size="26" />Add Channels</button>
  </div>
  <AddChannelModal :open="adding" @close="adding = false" @added="added" @explore="explore" />
</template>
