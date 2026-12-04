<script setup lang="ts">
import { computed, ref } from 'vue'
import { api, ApiError } from '@/services/api'
import type { AddCodesResponse, PackageStat } from '@/types'
import { countCodes } from '@/utils/validators'

const props = defineProps<{ packages: PackageStat[] }>()
const emit = defineEmits<{ added: [] }>()

const packageSlug = ref<string | null>(null)
const text = ref('')
const loading = ref(false)
const error = ref('')
const result = ref<AddCodesResponse | null>(null)

const count = computed(() => countCodes(text.value))

async function submit() {
  if (!packageSlug.value || count.value === 0 || loading.value) return
  loading.value = true
  error.value = ''
  result.value = null
  try {
    result.value = await api.adminAddCodes(packageSlug.value, text.value)
    if (result.value.added > 0) emit('added')
    if (result.value.duplicateCount === 0 && result.value.invalidCount === 0) text.value = ''
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Gagal menyimpan kode.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <v-card class="pa-4 pa-sm-5" variant="outlined">
    <v-select
      v-model="packageSlug"
      :items="props.packages"
      item-title="label"
      item-value="slug"
      label="Paket"
    />
    <v-textarea
      v-model="text"
      label="Tempel kode (satu per baris, atau pisahkan dengan koma)"
      rows="8"
      auto-grow
      spellcheck="false"
      :hint="`${count} kode terdeteksi`"
      persistent-hint
    />
    <v-btn class="mt-4" color="primary" :disabled="!packageSlug || count === 0" :loading="loading" @click="submit">
      Simpan {{ count || '' }} kode
    </v-btn>

    <v-alert v-if="error" type="error" variant="tonal" class="mt-4">{{ error }}</v-alert>
    <v-alert v-if="result" :type="result.added > 0 ? 'success' : 'warning'" variant="tonal" class="mt-4">
      <div><strong>{{ result.added }}</strong> kode baru tersimpan.</div>
      <div v-if="result.duplicateCount">{{ result.duplicateCount }} kode sudah ada di sistem dan dilewati: {{ result.duplicates.slice(0, 10).join(', ') }}{{ result.duplicateCount > 10 ? ', ...' : '' }}</div>
      <div v-if="result.repeatedInInput">{{ result.repeatedInInput }} kode tertulis ganda pada teks dan dihitung sekali.</div>
      <div v-if="result.invalidCount">{{ result.invalidCount }} kode tidak valid (lebih dari 64 karakter) dilewati.</div>
    </v-alert>
  </v-card>
</template>
