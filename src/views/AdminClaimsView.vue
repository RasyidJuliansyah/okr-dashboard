<script setup lang="ts">
import { onMounted, ref } from 'vue'
import ClaimsTable from '@/components/dashboard/ClaimsTable.vue'
import PageHeader from '@/components/shared/PageHeader.vue'
import { api, ApiError } from '@/services/api'
import type { PackageStat } from '@/types'
import { useRouter } from 'vue-router'

const router = useRouter()
const packages = ref<PackageStat[]>([])

onMounted(async () => {
  try {
    packages.value = (await api.adminStats()).packages
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) router.replace({ name: 'admin-login' })
  }
})
</script>

<template>
  <PageHeader title="Daftar Klaim" subtitle="Siapa yang sudah mengambil kode, kapan, dan paket apa." />
  <v-card variant="outlined" class="pa-4 pa-sm-5">
    <ClaimsTable :packages="packages" :refresh-key="0" />
  </v-card>
</template>
