<template>
  <v-app>
    <v-main>
      <router-view />
    </v-main>
  </v-app>
</template>

<style>
:root {
  --font-rubik: 'Rubik', system-ui, -apple-system, 'Segoe UI', sans-serif;
}
.v-application {
  font-family: var(--font-rubik) !important;
}
</style>
