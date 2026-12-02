<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import Icon from './DashIcon.vue';
import StepUpModal from './StepUpModal.vue';
import { signOut } from '../lib/session';
import { initials, loadAccount } from '../lib/account';

const route = useRoute();
const title = computed(() => route.meta.title ?? 'Home page');
const open = ref(false); // sidebar expanded (labels shown)
const menu = ref(false);
const q = ref('');
const isActive = (l) => route.path === l.to || (l.to !== '/' && route.path.startsWith(l.to + '/'));

// Groups are separated by a divider, like the design.
const groups = [
  [{ to: '/', icon: 'home', label: 'Home' }, { to: '/guide', icon: 'list', label: 'Guide' }, { to: '/sender-ids', icon: 'shield', label: 'Sender IDs' }, { to: '/developers', icon: 'code', label: 'Developers' }],
  [{ to: '/reports', icon: 'chart', label: 'Reports' }, { to: '/contacts', icon: 'users', label: 'Contacts' }],
  [{ to: '/billing', icon: 'billing', label: 'Billing' }, { to: '/notifications', icon: 'bell', label: 'Notifications' }, { to: '/support', icon: 'headset', label: 'Support' }],
];

onMounted(() => {
  open.value = localStorage.getItem('vaspro:nav') === 'open';
  loadAccount().catch(() => {}); // views show their own error
});
function toggle() { open.value = !open.value; localStorage.setItem('vaspro:nav', open.value ? 'open' : 'closed'); }
</script>

<template>
  <div class="shell" :class="{ open }">
    <nav class="side" aria-label="Main">
      <RouterLink to="/" class="logo" aria-label="VasPro home"><img src="/logo.svg" alt="" /><span>VasPro.</span></RouterLink>
      <button class="collapse" type="button" :aria-label="open ? 'Collapse menu' : 'Expand menu'" @click="toggle"><Icon name="chevrons" :size="16" /></button>
      <template v-for="(g, i) in groups" :key="i">
        <hr v-if="i" />
        <RouterLink v-for="l in g" :key="l.to" :to="l.to" class="nav" :class="{ active: isActive(l) }" :title="l.label" :aria-label="l.label">
          <Icon :name="l.icon" :size="28" /><span>{{ l.label }}</span>
        </RouterLink>
      </template>
    </nav>

    <div class="col">
      <header class="topbar">
        <h2 class="crumb">{{ title }}</h2>
        <label class="search"><Icon name="search" :size="22" /><input v-model="q" type="search" placeholder="Search" aria-label="Search" /></label>
        <span class="grow"></span>
        <RouterLink to="/billing" class="topup">Top Up</RouterLink>
        <span class="vr"></span>
        <RouterLink to="/billing" class="icon-btn" aria-label="Invoices"><Icon name="card" :size="28" /></RouterLink>
        <RouterLink to="/settings" class="icon-btn" aria-label="Settings"><Icon name="gear" :size="28" /></RouterLink>
        <div class="who">
          <button class="avatar" type="button" aria-haspopup="menu" :aria-expanded="menu" @click="menu = !menu">{{ initials }}</button>
          <div v-if="menu" class="menu" role="menu">
            <a href="/onboarding?redo=1" role="menuitem">Customize</a>
            <button type="button" role="menuitem" @click="signOut">Sign out</button>
          </div>
        </div>
      </header>
      <main class="main">
        <RouterView v-slot="{ Component }">
          <Transition name="fade" mode="out-in"><component :is="Component" /></Transition>
        </RouterView>
      </main>
    </div>
    <StepUpModal />
  </div>
</template>
