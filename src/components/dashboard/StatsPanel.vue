<script setup lang="ts">
import { mdiAlertOutline, mdiCheckCircle, mdiInformationOutline, mdiTicketOutline } from '@mdi/js'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import type { PackageStat, StatsResponse } from '@/types'
import { formatNumber } from '@/utils/helpers'

const props = defineProps<{ stats: StatsResponse | null; loading: boolean }>()
const router = useRouter()

/** Stok di bawah atau sama dengan angka ini dianggap hampir habis. */
const LOW_STOCK = 10
const RADIUS = 52
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

const soldOut = computed<PackageStat[]>(() => props.stats?.packages.filter((p) => p.remaining === 0) ?? [])
const needAttention = computed(() => props.stats?.packages.filter((p) => p.remaining <= LOW_STOCK).length ?? 0)
const usedPct = computed(() => {
  const total = props.stats?.totals.total ?? 0
  return total === 0 ? 0 : Math.round(((props.stats?.totals.used ?? 0) / total) * 100)
})
const usedArc = computed(() => (usedPct.value / 100) * CIRCUMFERENCE)

const pct = (used: number, total: number) => (total === 0 ? 0 : Math.round((used / total) * 100))

function status(p: PackageStat): { label: string; color: string } {
  if (p.remaining === 0) return { label: 'Habis', color: 'error' }
  if (p.remaining <= LOW_STOCK) return { label: 'Hampir habis', color: 'warning' }
  return { label: 'Tersedia', color: 'success' }
}
</script>

<template>
  <v-progress-linear v-if="loading && !stats" indeterminate color="secondary" />
  <div v-else-if="stats">
    <v-row density="compact" class="mb-4">
      <v-col cols="6" md="3">
        <v-card variant="outlined" class="pa-4 h-100">
          <div class="d-flex align-center ga-2 text-caption text-medium-emphasis">
            <v-icon :icon="mdiTicketOutline" size="small" color="secondary" /> Total kode
          </div>
          <div class="text-h5 font-weight-bold text-primary mt-1">{{ formatNumber(stats.totals.total) }}</div>
        </v-card>
      </v-col>
      <v-col cols="6" md="3">
        <v-card variant="outlined" class="pa-4 h-100">
          <div class="d-flex align-center ga-2 text-caption text-medium-emphasis">
            <v-icon :icon="mdiCheckCircle" size="small" color="success" /> Kode terpakai
          </div>
          <div class="text-h5 font-weight-bold text-success mt-1">{{ formatNumber(stats.totals.used) }}</div>
        </v-card>
      </v-col>
      <v-col cols="6" md="3">
        <v-card variant="outlined" class="pa-4 h-100">
          <div class="d-flex align-center ga-2 text-caption text-medium-emphasis">
            <v-icon :icon="mdiTicketOutline" size="small" color="secondary" /> Kode tersisa
          </div>
          <div class="text-h5 font-weight-bold text-secondary mt-1">{{ formatNumber(stats.totals.remaining) }}</div>
        </v-card>
      </v-col>
      <v-col cols="6" md="3">
        <v-card variant="outlined" class="pa-4 h-100">
          <div class="d-flex align-center ga-2 text-caption text-medium-emphasis">
            <v-icon :icon="mdiAlertOutline" size="small" color="warning" /> Paket perlu perhatian
          </div>
          <div class="text-h5 font-weight-bold text-warning mt-1">{{ needAttention }}</div>
        </v-card>
      </v-col>
    </v-row>

    <v-alert
      v-if="soldOut.length"
      type="info"
      variant="tonal"
      density="comfortable"
      class="mb-4"
      :icon="mdiInformationOutline"
    >
      <div class="d-flex flex-wrap align-center justify-space-between ga-2">
        <span>
          {{ soldOut.map((p) => p.label).join(', ') }} sudah habis. Tambahkan kode baru agar siswa tetap bisa klaim.
        </span>
        <v-btn variant="text" color="secondary" size="small" @click="router.push({ name: 'admin-input' })">Input kode</v-btn>
      </div>
    </v-alert>

    <v-row density="compact">
      <v-col cols="12" md="8">
        <v-card variant="outlined" class="pa-4 pa-sm-5 h-100">
          <div class="text-subtitle-1 font-weight-bold text-primary">Stok per paket</div>
          <div class="text-body-2 text-medium-emphasis mb-4">Terpakai dari jumlah kode tiap paket</div>
          <div v-for="p in stats.packages" :key="p.slug" class="package-row py-3">
            <div class="d-flex justify-space-between align-center flex-wrap ga-2">
              <span class="font-weight-medium text-body-2">{{ p.label }}</span>
              <v-chip size="x-small" :color="status(p).color" variant="tonal" class="font-weight-medium">
                {{ status(p).label }}
              </v-chip>
            </div>
            <v-progress-linear
              :model-value="pct(p.used, p.total)"
              :color="status(p).color === 'success' ? 'secondary' : status(p).color"
              height="6"
              rounded
              class="my-2"
            />
            <div class="text-caption text-medium-emphasis">
              Terpakai {{ p.used }} dari {{ p.total }} · sisa {{ p.remaining }}
            </div>
          </div>
        </v-card>
      </v-col>

      <v-col cols="12" md="4">
        <v-card variant="outlined" class="pa-4 pa-sm-5 h-100">
          <div class="text-subtitle-1 font-weight-bold text-primary">Terpakai vs sisa</div>
          <div class="text-body-2 text-medium-emphasis mb-4">Seluruh paket</div>
          <div class="d-flex justify-center">
            <svg viewBox="0 0 140 140" width="180" height="180" role="img" :aria-label="`${usedPct}% kode terpakai`">
              <circle cx="70" cy="70" :r="RADIUS" fill="none" stroke="rgb(var(--v-theme-success))" stroke-opacity="0.45" stroke-width="16" />
              <circle
                cx="70"
                cy="70"
                :r="RADIUS"
                fill="none"
                stroke="rgb(var(--v-theme-secondary))"
                stroke-width="16"
                :stroke-dasharray="`${usedArc} ${CIRCUMFERENCE}`"
                transform="rotate(-90 70 70)"
              />
              <text x="70" y="66" text-anchor="middle" class="donut-pct">{{ usedPct }}%</text>
              <text x="70" y="84" text-anchor="middle" class="donut-label">terpakai</text>
            </svg>
          </div>
          <div class="d-flex justify-center ga-4 text-body-2 mt-2">
            <span><span class="legend legend--used" /> Terpakai {{ formatNumber(stats.totals.used) }}</span>
            <span><span class="legend legend--left" /> Sisa {{ formatNumber(stats.totals.remaining) }}</span>
          </div>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>

<style scoped>
.package-row + .package-row {
  border-top: 1px solid rgba(0, 0, 0, 0.06);
}
.donut-pct {
  font-size: 22px;
  font-weight: 700;
  fill: rgb(var(--v-theme-primary));
}
.donut-label {
  font-size: 11px;
  fill: rgba(0, 0, 0, 0.55);
}
.legend {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-right: 6px;
}
.legend--used {
  background: rgb(var(--v-theme-secondary));
}
.legend--left {
  background: rgb(var(--v-theme-success));
  opacity: 0.45;
}
</style>
