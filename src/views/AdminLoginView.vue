<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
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
  <div class="login">
    <v-card elevation="2" class="login__card pa-6 pa-sm-8">
      <div class="text-subtitle-1 font-weight-bold text-secondary mb-3">Skolla</div>
      <h1 class="text-h6 font-weight-bold text-primary mb-1">Masuk Admin</h1>
      <p class="text-body-2 text-medium-emphasis mb-5">Khusus tim PR Skolla untuk mengelola kode aktivasi dan memantau klaim.</p>
      <v-form @submit.prevent="login">
        <v-text-field v-model="username" label="Username" autocomplete="username" class="mb-1" />
        <v-text-field v-model="password" label="Kata sandi" type="password" autocomplete="current-password" />
        <v-alert v-if="error" type="error" variant="tonal" density="comfortable" class="mb-4" role="alert">{{ error }}</v-alert>
        <v-btn type="submit" block size="large" color="primary" :loading="loading">Masuk</v-btn>
      </v-form>
      <p class="text-caption text-medium-emphasis mt-5 mb-0">Sesi berakhir otomatis setelah 12 jam. Percobaan masuk dibatasi.</p>
    </v-card>
  </div>
</template>

<style scoped>
.login {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgb(var(--v-theme-background));
}
.login__card {
  width: 100%;
  max-width: 400px;
}
</style>
