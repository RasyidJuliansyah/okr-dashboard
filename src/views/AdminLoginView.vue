<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import PageShell from '@/components/shared/PageShell.vue'
import { api, ApiError } from '@/services/api'

const router = useRouter()
const username = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function login() {
  if (loading.value || !username.value || !password.value) return
  loading.value = true
  error.value = ''
  try {
    await api.adminLogin(username.value, password.value)
    await router.replace({ name: 'admin' })
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Gagal login.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <PageShell title="Login Admin" subtitle="Khusus tim PR Skolla.">
    <v-card elevation="2" class="pa-5 pa-sm-6">
      <v-form @submit.prevent="login">
        <v-text-field v-model="username" label="Username" autocomplete="username" />
        <v-text-field v-model="password" label="Password" type="password" autocomplete="current-password" />
        <v-alert v-if="error" type="error" variant="tonal" density="comfortable" class="mb-4" role="alert">{{ error }}</v-alert>
        <v-btn type="submit" block size="large" color="primary" :loading="loading">Masuk</v-btn>
      </v-form>
    </v-card>
  </PageShell>
</template>
