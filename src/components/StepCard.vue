<script setup>
// One accordion step of the Guide: numbered circle, title, optional "Required" badge, chevron.
import Icon from './DashIcon.vue';
defineProps({ num: Number, title: String, open: Boolean, required: Boolean });
defineEmits(['toggle']);
</script>

<template>
  <section class="step" :class="{ shut: !open }">
    <button type="button" class="step-head" :aria-expanded="open" @click="$emit('toggle')">
      <span class="num">{{ num }}</span>
      <span class="ttl">{{ title }}</span>
      <span v-if="required" class="req">Required</span>
      <Icon name="chevdown" :size="30" class="caret" />
    </button>
    <div v-if="open" class="step-body"><slot /></div>
  </section>
</template>
