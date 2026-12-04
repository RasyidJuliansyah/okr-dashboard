<script setup lang="ts">
import { mdiFormatListBulleted, mdiLogout, mdiMenu, mdiPlusCircleOutline, mdiViewDashboardOutline } from '@mdi/js'
import { ref } from 'vue'
import { useDisplay } from 'vuetify'
import { useRouter } from 'vue-router'
import { api } from '@/services/api'

const router = useRouter()
const display = useDisplay()
const drawer = ref(true)

const menu = [
  { title: 'Ringkasan', icon: mdiViewDashboardOutline, to: { name: 'admin' } },
  { title: 'Input Kode', icon: mdiPlusCircleOutline, to: { name: 'admin-input' } },
  { title: 'Daftar Klaim', icon: mdiFormatListBulleted, to: { name: 'admin-claims' } }
]

async function logout() {
  await api.adminLogout().catch(() => undefined)
  await router.replace({ name: 'admin-login' })
}
</script>

<template>
  <v-app-bar flat border="b" color="surface" height="64">
    <v-app-bar-nav-icon v-if="!display.mdAndUp.value" :icon="mdiMenu" @click="drawer = !drawer" />
    <v-app-bar-title class="text-primary font-weight-bold">Skolla</v-app-bar-title>
    <template #append>
      <div class="text-right mr-3 d-none d-sm-block">
        <div class="text-body-2 font-weight-bold text-primary">Tim PR Skolla</div>
        <div class="text-caption text-medium-emphasis">Administrator</div>
      </div>
      <v-avatar color="primary" size="40" class="mr-2"><span class="text-body-2 font-weight-bold">PR</span></v-avatar>
    </template>
  </v-app-bar>

  <v-navigation-drawer v-model="drawer" :permanent="display.mdAndUp.value" :temporary="!display.mdAndUp.value" width="240" color="surface">
    <div class="pa-4 pt-5 text-overline text-medium-emphasis">Menu</div>
    <v-list nav density="comfortable" class="px-3">
      <v-list-item
        v-for="item in menu"
        :key="item.title"
        :title="item.title"
        :prepend-icon="item.icon"
        :to="item.to"
        color="primary"
        rounded="lg"
        exact
      />
    </v-list>
    <template #append>
      <div class="pa-3">
        <v-list-item :prepend-icon="mdiLogout" title="Keluar" rounded="lg" @click="logout" />
      </div>
    </template>
  </v-navigation-drawer>

  <v-main class="admin-main">
    <div class="admin-content">
      <router-view />
    </div>
  </v-main>
</template>

<style scoped>
.admin-main {
  background: rgb(var(--v-theme-background));
}
/* Wrapper biasa, bukan v-container: v-container membawa max-width per breakpoint yang membuat konten bergeser. */
.admin-content {
  max-width: 1100px;
  margin: 0 auto;
  padding: 32px 24px;
}
</style>
