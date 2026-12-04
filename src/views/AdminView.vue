<script setup lang="ts">
import { mdiLogout } from '@mdi/js'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import AddCodesPanel from '@/components/dashboard/AddCodesPanel.vue'
import ClaimsTable from '@/components/dashboard/ClaimsTable.vue'
import StatsPanel from '@/components/dashboard/StatsPanel.vue'
import PageShell from '@/components/shared/PageShell.vue'
import { api, ApiError } from '@/services/api'
import type { StatsResponse } from '@/types'

const router = useRouter()
const tab = ref('stats')
const stats = ref<StatsResponse | null>(null)
const loading = ref(false)
const error = ref('')
const refreshKey = ref(0)

async function loadStats() {
  loading.value = true
  error.value = ''
  try {
    stats.value = await api.adminStats()
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return router.replace({ name: 'admin-login' })
    error.value = e instanceof ApiError ? e.message : 'Gagal memuat ringkasan.'
  } finally {
    loading.value = false
  }
}

function onAdded() {
  loadStats()
  refreshKey.value++
}

async function logout() {
  await api.adminLogout().catch(() => undefined)
  await router.replace({ name: 'admin-login' })
}

onMounted(loadStats)
</script>

<template>
  <PageShell title="Admin Kode Aktivasi" subtitle="Input kode dan pantau kode yang sudah dipakai." wide>
    <template #actions>
      <v-btn variant="text" size="small" :prepend-icon="mdiLogout" @click="logout">Keluar</v-btn>
    </template>

    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>

    <v-tabs v-model="tab" color="primary" grow>
      <v-tab value="stats">Ringkasan</v-tab>
      <v-tab value="add">Input Kode</v-tab>
      <v-tab value="claims">Daftar Klaim</v-tab>
    </v-tabs>

    <v-tabs-window v-model="tab" class="mt-4">
      <v-tabs-window-item value="stats"><StatsPanel :stats="stats" :loading="loading" /></v-tabs-window-item>
      <v-tabs-window-item value="add"><AddCodesPanel :packages="stats?.packages ?? []" @added="onAdded" /></v-tabs-window-item>
      <v-tabs-window-item value="claims"><ClaimsTable :packages="stats?.packages ?? []" :refresh-key="refreshKey" /></v-tabs-window-item>
    </v-tabs-window>
  </PageShell>
</template>
