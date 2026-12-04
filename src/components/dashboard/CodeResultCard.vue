<script setup lang="ts">
import { mdiCheckCircle, mdiContentCopy, mdiInformationOutline } from '@mdi/js'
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
    <div class="d-flex align-center ga-3 mb-2">
      <div class="result-icon">
        <v-icon :icon="mdiCheckCircle" color="success" />
      </div>
      <div>
        <div class="text-h6 font-weight-bold text-primary">Kode aktivasi kamu</div>
        <div class="text-body-2 text-success">Klaim berhasil</div>
      </div>
    </div>
    <v-chip size="small" color="secondary" variant="tonal" class="mb-4 font-weight-medium">{{ packageLabel }}</v-chip>

    <div class="code-box" data-testid="activation-code">{{ code }}</div>

    <v-btn block variant="outlined" color="primary" size="large" class="mt-4" :prepend-icon="mdiContentCopy" @click="copy(code)">
      {{ copied ? 'Tersalin' : 'Salin kode' }}
    </v-btn>

    <v-alert type="warning" variant="tonal" density="comfortable" class="mt-5" :icon="mdiInformationOutline">
      <div class="font-weight-bold mb-1">Simpan sekarang</div>
      Kode ini hanya tampil sekali dan tidak akan muncul lagi setelah halaman ditutup atau dimuat ulang.
      Email <strong>{{ email }}</strong> tidak bisa mengambil kode lain.
    </v-alert>
  </v-card>
</template>

<style scoped>
.result-icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: rgba(var(--v-theme-success), 0.16);
}
.code-box {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: 1px;
  text-align: center;
  word-break: break-all;
  padding: 18px 12px;
  border-radius: 12px;
  color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-secondary), 0.06);
  border: 1px solid rgba(var(--v-theme-primary), 0.12);
  user-select: all;
}
</style>
