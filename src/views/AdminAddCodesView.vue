<script setup lang="ts">
import { mdiCheckCircleOutline } from '@mdi/js'
import { onMounted, ref } from 'vue'
import AddCodesPanel from '@/components/dashboard/AddCodesPanel.vue'
import CsvImportPanel from '@/components/dashboard/CsvImportPanel.vue'
import PageHeader from '@/components/shared/PageHeader.vue'
import { api, ApiError } from '@/services/api'
import type { PackageStat } from '@/types'
import { useRouter } from 'vue-router'

const router = useRouter()
const packages = ref<PackageStat[]>([])
const error = ref('')
const mode = ref<'paste' | 'csv'>('paste')

onMounted(async () => {
  try {
    packages.value = (await api.adminStats()).packages
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return router.replace({ name: 'admin-login' })
    error.value = e instanceof ApiError ? e.message : 'Gagal memuat daftar paket.'
  }
})

const rules = [
  'Satu kode per baris, atau pisahkan dengan koma dan titik koma.',
  'Maksimal 5.000 kode sekali simpan.',
  'Kode yang sudah ada di sistem otomatis dilewati, termasuk di paket lain.',
  'Kode dibedakan huruf besar dan kecil, maksimal 64 karakter.'
]
</script>

<template>
  <PageHeader title="Input Kode" subtitle="Tambah stok paket dengan menempel kode atau mengunggah file CSV." />
  <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>

  <v-tabs v-model="mode" color="primary" class="mb-6">
    <v-tab value="paste">Tempel kode</v-tab>
    <v-tab value="csv">Unggah CSV</v-tab>
  </v-tabs>

  <v-tabs-window v-model="mode">
    <v-tabs-window-item value="paste">
      <v-row>
        <v-col cols="12" md="8">
          <AddCodesPanel :packages="packages" />
        </v-col>
        <v-col cols="12" md="4">
          <v-card variant="outlined" class="pa-4 pa-sm-5">
            <div class="text-subtitle-1 font-weight-bold text-primary mb-3">Aturan input</div>
            <ul class="rules">
              <li v-for="rule in rules" :key="rule" class="d-flex ga-2 mb-3">
                <v-icon :icon="mdiCheckCircleOutline" color="secondary" size="small" class="mt-1" />
                <span class="text-body-2">{{ rule }}</span>
              </li>
            </ul>
          </v-card>
        </v-col>
      </v-row>
    </v-tabs-window-item>
    <v-tabs-window-item value="csv">
      <CsvImportPanel :packages="packages" />
    </v-tabs-window-item>
  </v-tabs-window>
</template>

<style scoped>
.rules {
  list-style: none;
  padding: 0;
  margin: 0;
}
</style>
