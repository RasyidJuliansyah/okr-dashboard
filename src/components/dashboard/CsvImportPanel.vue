<script setup lang="ts">
import { mdiAlertCircleOutline, mdiCheckCircleOutline, mdiUpload } from '@mdi/js'
import { computed, ref, watch } from 'vue'
import { api, ApiError } from '@/services/api'
import type { ImportPreview, ImportResult, PackageStat } from '@/types'
import { formatNumber } from '@/utils/helpers'

const props = defineProps<{ packages: PackageStat[] }>()

const files = ref<File[]>([])
const fileName = ref('')
const fileSize = ref(0)
const csv = ref('')
const packageSlug = ref<string | null>(null)
const preview = ref<ImportPreview | null>(null)
const result = ref<ImportResult | null>(null)
const busy = ref(false)
const error = ref('')

const MAX_SHOWN_PROBLEMS = 20

// Isi file dibaca ke textarea, sama seperti kalau tim PR menempelkannya sendiri.
watch(files, async (list) => {
  const file = list?.[0]
  if (!file) return
  fileName.value = file.name
  fileSize.value = file.size
  csv.value = await file.text()
  files.value = []
})

// Kalau isi berubah, pratinjau dan hasil lama tidak berlaku lagi.
watch(csv, () => {
  preview.value = null
  result.value = null
  error.value = ''
})

const fileSizeLabel = computed(() => `${(fileSize.value / 1024).toFixed(1)} KB`)

async function check() {
  if (!csv.value.trim() || busy.value) return
  busy.value = true
  error.value = ''
  result.value = null
  try {
    preview.value = await api.adminPreviewImport(csv.value, packageSlug.value)
  } catch (e) {
    preview.value = null
    error.value = e instanceof ApiError ? e.message : 'Gagal memeriksa file.'
  } finally {
    busy.value = false
  }
}

async function save() {
  if (!preview.value || preview.value.toAddCount === 0 || busy.value) return
  busy.value = true
  error.value = ''
  try {
    result.value = await api.adminImport(csv.value, packageSlug.value)
    preview.value = null
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Gagal menyimpan kode.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <v-row>
    <v-col cols="12" md="7">
      <v-card variant="outlined" class="pa-4 pa-sm-5">
        <div class="text-subtitle-1 font-weight-bold text-primary">Unggah file CSV</div>
        <div class="text-body-2 text-medium-emphasis mb-4">Satu kolom memakai paket di bawah. Dua kolom (paket,kode) tidak perlu paket.</div>

        <v-select
          v-model="packageSlug"
          :items="props.packages"
          item-title="label"
          item-value="slug"
          label="Paket (dipakai jika CSV hanya satu kolom)"
          clearable
        />

        <v-file-input
          v-model="files"
          accept=".csv,text/csv"
          label="Seret file .csv ke sini, atau klik untuk memilih"
          hint="UTF-8, maksimal 5.000 baris per unggah"
          persistent-hint
          :prepend-icon="mdiUpload"
          class="mt-2"
        />
        <div v-if="fileName" class="file-chip text-body-2 mb-4">
          <span class="font-weight-medium">{{ fileName }}</span>
          <span class="text-medium-emphasis"> · {{ fileSizeLabel }}</span>
        </div>

        <v-textarea
          v-model="csv"
          label="Atau tempel isi CSV / daftar kode (satu per baris)"
          rows="8"
          auto-grow
          spellcheck="false"
          class="mt-2"
        />

        <div class="d-flex flex-wrap ga-2">
          <v-btn variant="outlined" color="primary" :disabled="!csv.trim()" :loading="busy && !preview" @click="check">
            Periksa file
          </v-btn>
          <v-btn color="primary" :disabled="!preview || preview.toAddCount === 0" :loading="busy && !!preview" @click="save">
            Simpan {{ preview?.toAddCount ?? 0 }} kode
          </v-btn>
        </div>

        <v-alert v-if="error" type="error" variant="tonal" class="mt-4" role="alert">{{ error }}</v-alert>
        <v-alert v-if="result" type="success" variant="tonal" class="mt-4" :icon="mdiCheckCircleOutline">
          <div><strong>{{ formatNumber(result.added) }}</strong> kode baru tersimpan.</div>
          <div v-if="result.duplicateCount">
            {{ result.duplicateCount }} kode dilewati karena sudah ada atau tertulis ganda.
          </div>
          <div v-if="result.invalidCount">{{ result.invalidCount }} baris tidak valid ditolak.</div>
        </v-alert>
      </v-card>
    </v-col>

    <v-col cols="12" md="5">
      <v-card variant="outlined" class="pa-4 pa-sm-5 h-100">
        <div class="text-subtitle-1 font-weight-bold text-primary mb-3">Pratinjau sebelum disimpan</div>

        <template v-if="preview">
          <div class="stat-row stat-row--neutral">
            <span>Baris terbaca</span><strong>{{ formatNumber(preview.rowsRead) }}</strong>
          </div>
          <div class="stat-row stat-row--success">
            <span>Akan disimpan</span><strong>{{ formatNumber(preview.toAddCount) }}</strong>
          </div>
          <div class="stat-row stat-row--warning">
            <span>Ganda, dilewati</span><strong>{{ formatNumber(preview.duplicateCount) }}</strong>
          </div>
          <div class="stat-row stat-row--error">
            <span>Tidak valid, ditolak</span><strong>{{ formatNumber(preview.invalidCount) }}</strong>
          </div>

          <div v-if="preview.duplicateCount" class="text-caption text-medium-emphasis mt-2">
            {{ preview.duplicateInFileCount }} ganda di dalam file, {{ preview.duplicateInSystemCount }} sudah ada di sistem (termasuk di paket lain).
          </div>

          <div v-if="preview.perPackage.length" class="mt-4">
            <div class="text-body-2 font-weight-medium mb-1">Per paket</div>
            <div v-for="p in preview.perPackage" :key="p.slug" class="text-body-2">
              {{ p.label }}: <strong>{{ formatNumber(p.toAdd) }}</strong> kode
            </div>
          </div>

          <div v-if="preview.invalid.length" class="mt-4">
            <div class="text-body-2 font-weight-medium mb-1 d-flex align-center ga-1">
              <v-icon :icon="mdiAlertCircleOutline" color="error" size="small" /> Detail baris bermasalah
            </div>
            <ul class="problems text-body-2">
              <li v-for="p in preview.invalid.slice(0, MAX_SHOWN_PROBLEMS)" :key="p.line">
                Baris {{ p.line }}: {{ p.reason }}
              </li>
            </ul>
            <div v-if="preview.invalid.length > MAX_SHOWN_PROBLEMS" class="text-caption text-medium-emphasis">
              dan {{ preview.invalid.length - MAX_SHOWN_PROBLEMS }} baris lainnya
            </div>
          </div>
        </template>
        <div v-else class="text-body-2 text-medium-emphasis">Periksa file untuk melihat pratinjau sebelum menyimpan.</div>
      </v-card>
    </v-col>
  </v-row>
</template>

<style scoped>
.file-chip {
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(var(--v-theme-secondary), 0.06);
}
.stat-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  border-radius: 10px;
  margin-bottom: 8px;
  font-size: 0.875rem;
}
.stat-row--neutral {
  background: rgba(0, 0, 0, 0.04);
}
.stat-row--success {
  background: rgba(var(--v-theme-success), 0.12);
}
.stat-row--warning {
  background: rgba(var(--v-theme-warning), 0.14);
}
.stat-row--error {
  background: rgba(var(--v-theme-error), 0.1);
}
.problems {
  padding-left: 18px;
  margin: 0;
}
</style>
