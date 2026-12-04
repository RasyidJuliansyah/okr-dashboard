<script setup lang="ts">
import type { StatsResponse } from '@/types'
import { formatNumber } from '@/utils/helpers'

defineProps<{ stats: StatsResponse | null; loading: boolean }>()

const pct = (used: number, total: number) => (total === 0 ? 0 : Math.round((used / total) * 100))
</script>

<template>
  <v-progress-linear v-if="loading && !stats" indeterminate color="secondary" />
  <div v-else-if="stats">
    <v-row dense class="mb-2">
      <v-col cols="4"><v-card class="pa-3 text-center" variant="tonal"><div class="text-caption">Total kode</div><div class="text-h5 font-weight-bold">{{ formatNumber(stats.totals.total) }}</div></v-card></v-col>
      <v-col cols="4"><v-card class="pa-3 text-center" variant="tonal" color="success"><div class="text-caption">Terpakai</div><div class="text-h5 font-weight-bold">{{ formatNumber(stats.totals.used) }}</div></v-card></v-col>
      <v-col cols="4"><v-card class="pa-3 text-center" variant="tonal" color="secondary"><div class="text-caption">Sisa</div><div class="text-h5 font-weight-bold">{{ formatNumber(stats.totals.remaining) }}</div></v-card></v-col>
    </v-row>

    <v-card v-for="p in stats.packages" :key="p.slug" class="pa-4 mt-3" variant="outlined">
      <div class="d-flex justify-space-between align-center flex-wrap ga-2">
        <span class="font-weight-medium">{{ p.label }}</span>
        <v-chip v-if="p.remaining === 0" size="small" color="error" variant="flat">Habis</v-chip>
        <v-chip v-else-if="p.remaining <= 10" size="small" color="warning" variant="flat">Hampir habis</v-chip>
      </div>
      <v-progress-linear :model-value="pct(p.used, p.total)" color="secondary" height="8" rounded class="my-2" />
      <div class="text-body-2 text-medium-emphasis">
        Terpakai {{ p.used }} dari {{ p.total }} · sisa {{ p.remaining }}
      </div>
    </v-card>
  </div>
</template>
