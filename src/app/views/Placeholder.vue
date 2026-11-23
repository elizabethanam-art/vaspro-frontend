<script setup>
import { useRoute } from 'vue-router';
const route = useRoute();
</script>
<template>
  <h1 class="page">{{ route.meta.title }}</h1>
  <p class="sub left">This section isn't built yet.</p>
</template>
