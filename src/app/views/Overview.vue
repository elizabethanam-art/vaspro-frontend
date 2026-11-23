<script setup>
import { onMounted, ref } from 'vue';
import ChannelBar from '../../components/ChannelBar.vue';
import Icon from '../../components/DashIcon.vue';
import { tenant, loadAccount, accountError } from '../../lib/account';
import { messageFor } from '../../lib/errors';

const error = ref('');
onMounted(() => loadAccount().catch((e) => { error.value = messageFor(e); }));

const quick = [
  { title: 'Import Contacts', text: 'Import your existing contacts to easily manage and reach your audience.', link: 'Import File', to: '/contacts', icon: 'contacts', tone: 'ink' },
  { title: 'Pricing', text: 'Explore our pricing plan that are fit for your business needs.', link: 'Check pricing', to: '/billing', icon: 'tag', tone: 'green' },
  { title: 'Sender ID', text: 'Create and manage sender ID for quick, easy access to your services.', link: 'Apply Sender ID', to: '/sender-ids', icon: 'phone', tone: 'red' },
];
</script>

<template>
  <p v-if="error || accountError" class="err left" role="alert">{{ error || accountError }}</p>

  <section class="hero">
    <div class="hero-head">
      <h1>Get started with our channels</h1>
      <RouterLink to="/services" class="upgrade">UPGRADE NOW</RouterLink>
    </div>
    <ChannelBar />
    <h3>Get your API integration running in minutes.</h3>
    <p class="lead">Start this short guide to get your integration and channel set up.</p>
    <RouterLink to="/guide" class="start">START</RouterLink>
    <p v-if="tenant" class="tier">{{ tenant.display_name }} · {{ tenant.tier }} tier</p>
  </section>

  <h2 class="qa">Quick Access to Related Services</h2>
  <div class="cards">
    <article v-for="c in quick" :key="c.title" class="qcard">
      <span class="tile" :class="c.tone"><Icon :name="c.icon" :size="30" /></span>
      <div>
        <h4>{{ c.title }}</h4>
        <p>{{ c.text }}</p>
        <RouterLink :to="c.to">{{ c.link }}</RouterLink>
      </div>
    </article>
  </div>
</template>
