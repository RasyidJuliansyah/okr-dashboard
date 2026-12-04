<script setup lang="ts">
defineProps<{ title: string; subtitle?: string; wide?: boolean }>()
</script>

<template>
  <div class="shell">
    <header class="shell__bar">
      <span class="shell__brand">Skolla</span>
      <slot name="actions" />
    </header>
    <v-container :class="wide ? 'shell__wide' : 'shell__narrow'" class="py-6 py-sm-10">
      <h1 class="text-h5 text-sm-h4 font-weight-bold text-primary mb-1">{{ title }}</h1>
      <p v-if="subtitle" class="text-body-1 text-medium-emphasis mb-6">{{ subtitle }}</p>
      <slot />
    </v-container>
  </div>
</template>

<style scoped>
.shell__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  background: #fff;
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
}
.shell__brand {
  font-weight: 700;
  font-size: 1.25rem;
  color: rgb(var(--v-theme-primary));
  letter-spacing: 0.2px;
}
.shell__narrow {
  max-width: 560px;
}
.shell__wide {
  max-width: 1100px;
}
</style>
