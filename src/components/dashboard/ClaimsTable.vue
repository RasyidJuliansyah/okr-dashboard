<script setup lang="ts">
import { mdiDownload } from '@mdi/js'
import { onMounted, ref, watch } from 'vue'
import { api, ApiError } from '@/services/api'
import type { ClaimRow, PackageStat } from '@/types'
import { debounce, formatWib } from '@/utils/helpers'

const props = defineProps<{ packages: PackageStat[]; refreshKey: number }>()

const rows = ref<ClaimRow[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(25)
const search = ref('')
const pkg = ref<string | null>(null)
const loading = ref(false)
const error = ref('')

const headers = [
  { title: 'Waktu (WIB)', key: 'claimedAt', sortable: false },
  { title: 'Nama', key: 'name', sortable: false },
  { title: 'Email', key: 'email', sortable: false },
  { title: 'Kelas', key: 'gradeLabel', sortable: false },
  { title: 'Paket', key: 'packageLabel', sortable: false },
  { title: 'Kode', key: 'code', sortable: false }
]

async function load() {
  loading.value = true
  error.value = ''
  try {
    const r = await api.adminClaims({ page: page.value, pageSize: pageSize.value, package: pkg.value ?? undefined, q: search.value.trim() || undefined })
    rows.value = r.rows
    total.value = r.total
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Gagal memuat data.'
  } finally {
    loading.value = false
  }
}

const reloadFromStart = debounce(() => {
  page.value = 1
  load()
}, 300)

watch(search, reloadFromStart)
watch(pkg, reloadFromStart)
watch([page, pageSize], load)
watch(() => props.refreshKey, load)
onMounted(load)

const csvUrl = () => api.adminClaimsCsvUrl({ package: pkg.value ?? undefined, q: search.value.trim() || undefined })
</script>

<template>
  <div>
    <v-row dense>
      <v-col cols="12" sm="6"><v-text-field v-model="search" label="Cari nama, email, atau kode" clearable hide-details /></v-col>
      <v-col cols="12" sm="4">
        <v-select v-model="pkg" :items="props.packages" item-title="label" item-value="slug" label="Semua paket" clearable hide-details />
      </v-col>
      <v-col cols="12" sm="2" class="d-flex align-center">
        <v-btn block variant="tonal" :prepend-icon="mdiDownload" :href="csvUrl()" download>CSV</v-btn>
      </v-col>
    </v-row>
    <v-alert v-if="error" type="error" variant="tonal" class="mt-3">{{ error }}</v-alert>
    <v-data-table-server
      v-model:page="page"
      v-model:items-per-page="pageSize"
      :headers="headers"
      :items="rows"
      :items-length="total"
      :loading="loading"
      :items-per-page-options="[10, 25, 50, 100]"
      items-per-page-text="Baris"
      no-data-text="Belum ada klaim"
      class="mt-3"
      mobile-breakpoint="md"
    >
      <template #item.claimedAt="{ item }">{{ formatWib(item.claimedAt) }}</template>
      <template #item.code="{ item }"><code>{{ item.code }}</code></template>
    </v-data-table-server>
  </div>
</template>
