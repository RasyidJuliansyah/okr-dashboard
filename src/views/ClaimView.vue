<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import CodeResultCard from '@/components/dashboard/CodeResultCard.vue'
import PageShell from '@/components/shared/PageShell.vue'
import { api, ApiError } from '@/services/api'
import type { ClaimResponse, GradeOption } from '@/types'
import { validateEmail, validateName } from '@/utils/validators'

const grades = ref<GradeOption[]>([])
const loadingOptions = ref(true)
const loadError = ref('')

const form = reactive({ name: '', email: '', grade: null as number | null, packageSlug: null as string | null, consent: false })
const fieldErrors = ref<Record<string, string>>({})
const submitting = ref(false)
const formError = ref('')
const result = ref<(ClaimResponse & { email: string }) | null>(null)

const packages = computed(() => grades.value.find((g) => g.grade === form.grade)?.packages ?? [])
const consentRules = [(v: boolean) => v || 'Centang untuk melanjutkan']
const required = (label: string) => (v: unknown) => !!v || `${label} wajib dipilih`

watch(
  () => form.grade,
  () => {
    form.packageSlug = packages.value.length === 1 && !packages.value[0].soldOut ? packages.value[0].slug : null
  }
)

async function loadOptions() {
  loadingOptions.value = true
  loadError.value = ''
  try {
    grades.value = (await api.getOptions()).grades
  } catch (e) {
    loadError.value = e instanceof ApiError ? e.message : 'Gagal memuat pilihan paket.'
  } finally {
    loadingOptions.value = false
  }
}
onMounted(loadOptions)

async function submit(event: { then: (cb: (r: { valid: boolean }) => void) => unknown }) {
  const { valid } = (await event) as unknown as { valid: boolean }
  if (!valid || submitting.value) return
  submitting.value = true
  formError.value = ''
  fieldErrors.value = {}
  try {
    const res = await api.claim({
      name: form.name,
      email: form.email,
      grade: form.grade!,
      packageSlug: form.packageSlug!,
      consent: form.consent
    })
    result.value = { ...res, email: form.email.trim().toLowerCase() }
    // Kosongkan data pribadi dari form begitu kode tampil.
    form.name = ''
    form.email = ''
  } catch (e) {
    if (e instanceof ApiError) {
      // Kalau pesan sudah tampil di bawah field (misalnya email sudah klaim), jangan diulang sebagai alert.
      formError.value = Object.keys(e.fields).length ? '' : e.message
      fieldErrors.value = e.fields
      if (e.code === 'OUT_OF_STOCK') loadOptions()
    } else {
      formError.value = 'Terjadi kesalahan. Coba lagi.'
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <PageShell
    title="Klaim Reward Tryout Premium"
    subtitle="Isi data di bawah untuk mendapatkan satu kode aktivasi Skolla Apps sesuai kelas dan paket pilihanmu."
  >
    <CodeResultCard
      v-if="result"
      :code="result.code"
      :package-label="result.packageLabel"
      :email="result.email"
    />

    <v-card v-else elevation="2" class="pa-5 pa-sm-6">
      <v-progress-linear v-if="loadingOptions" indeterminate color="secondary" />
      <v-alert v-else-if="loadError" type="error" variant="tonal">
        {{ loadError }}
        <template #append><v-btn size="small" variant="text" @click="loadOptions">Coba lagi</v-btn></template>
      </v-alert>

      <v-form v-else @submit.prevent="submit" validate-on="submit lazy">
        <label class="field-label">Nama lengkap <span class="field-label__req">*</span></label>
        <v-text-field
          v-model="form.name"
          aria-label="Nama lengkap"
          autocomplete="name"
          :rules="[validateName]"
          :error-messages="fieldErrors.name"
        />
        <label class="field-label">Email <span class="field-label__req">*</span></label>
        <v-text-field
          v-model="form.email"
          aria-label="Email"
          type="email"
          autocomplete="email"
          inputmode="email"
          hint="Kode hanya bisa diambil satu kali per email."
          persistent-hint
          class="mb-2"
          :rules="[validateEmail]"
          :error-messages="fieldErrors.email"
        />
        <label class="field-label">Kelas <span class="field-label__req">*</span></label>
        <v-select
          v-model="form.grade"
          :items="grades"
          item-title="label"
          item-value="grade"
          aria-label="Kelas"
          :rules="[required('Kelas')]"
          :error-messages="fieldErrors.grade"
        />
        <label class="field-label">Reward yang dipilih <span class="field-label__req">*</span></label>
        <v-select
          v-model="form.packageSlug"
          :items="packages"
          item-title="label"
          item-value="slug"
          :item-props="(p: { soldOut: boolean }) => ({ disabled: p.soldOut, subtitle: p.soldOut ? 'Kode habis' : undefined })"
          aria-label="Reward yang dipilih"
          :disabled="!form.grade"
          :rules="[required('Reward')]"
          :error-messages="fieldErrors.packageSlug"
        />
        <v-checkbox
          v-model="form.consent"
          :rules="consentRules"
          :error-messages="fieldErrors.consent"
          density="compact"
          label="Saya setuju data nama, email, dan kelas saya dipakai Skolla untuk mengirim dan mencatat kode aktivasi ini."
        />
        <v-alert v-if="formError" type="error" variant="tonal" density="comfortable" class="mb-4" role="alert">
          {{ formError }}
        </v-alert>
        <v-btn type="submit" block size="large" color="primary" :loading="submitting">Dapatkan kode</v-btn>
      </v-form>
    </v-card>
    <p v-if="!result" class="text-caption text-medium-emphasis text-center mt-4">
      Satu email hanya bisa mengambil satu kode, apa pun paketnya.
    </p>
  </PageShell>
</template>

<style scoped>
.field-label {
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  color: rgba(0, 0, 0, 0.8);
  margin: 4px 0 6px;
}
.field-label__req {
  color: rgb(var(--v-theme-error));
}
</style>
