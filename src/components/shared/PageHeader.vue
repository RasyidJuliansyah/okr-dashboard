<script setup lang="ts">
defineProps<{ title: string; subtitle?: string }>()
</script>

<template>
  <div class="mb-6">
    <h1 class="text-h5 font-weight-bold text-primary mb-1">{{ title }}</h1>
    <p v-if="subtitle" class="text-body-2 text-medium-emphasis mb-0">{{ subtitle }}</p>
  </div>
</template>
