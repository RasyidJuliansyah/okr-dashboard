<script setup lang="ts">
import { mdiCheckCircle, mdiContentCopy } from '@mdi/js'
import { ref } from 'vue'
import { copyText } from '@/utils/helpers'

defineProps<{ code: string; packageLabel: string; email: string }>()

const copied = ref(false)
async function copy(code: string) {
  copied.value = await copyText(code)
  setTimeout(() => (copied.value = false), 2500)
}
</script>

<template>
  <v-card elevation="3" class="pa-5 pa-sm-6">
    <div class="d-flex align-center ga-2 mb-3">
      <v-icon :icon="mdiCheckCircle" color="success" />
      <span class="text-subtitle-1 font-weight-medium">Kode aktivasi kamu</span>
    </div>
    <div class="text-body-2 text-medium-emphasis mb-3">{{ packageLabel }}</div>

    <div class="code-box" data-testid="activation-code">{{ code }}</div>

    <v-btn block color="primary" size="large" class="mt-4" :prepend-icon="mdiContentCopy" @click="copy(code)">
      {{ copied ? 'Tersalin' : 'Salin kode' }}
    </v-btn>

    <v-alert type="warning" variant="tonal" density="comfortable" class="mt-5" :icon="false">
      <strong>Simpan sekarang.</strong> Kode ini hanya tampil sekali dan tidak akan muncul lagi setelah
      halaman ditutup atau dimuat ulang. Email <strong>{{ email }}</strong> tidak bisa mengambil kode lain.
    </v-alert>
  </v-card>
</template>

<style scoped>
.code-box {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: 1px;
  text-align: center;
  word-break: break-all;
  padding: 18px 12px;
  border-radius: 12px;
  background: rgba(var(--v-theme-secondary), 0.08);
  border: 2px dashed rgb(var(--v-theme-secondary));
  user-select: all;
}
</style>
