<script setup lang="ts">
import { onMounted, ref } from 'vue'
import StatsPanel from '@/components/dashboard/StatsPanel.vue'
import PageHeader from '@/components/shared/PageHeader.vue'
import { api, ApiError } from '@/services/api'
import type { StatsResponse } from '@/types'
import { useRouter } from 'vue-router'

const router = useRouter()
const stats = ref<StatsResponse | null>(null)
const loading = ref(false)
const error = ref('')

async function load() {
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

onMounted(load)
</script>

<template>
  <PageHeader title="Admin Kode Aktivasi" subtitle="Pantau stok dan pemakaian kode Tryout Premium." />
  <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
  <StatsPanel :stats="stats" :loading="loading" />
</template>
