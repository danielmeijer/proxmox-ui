<script setup>
import { computed, ref, watch } from 'vue'
import api from '@/services/api.js'
import { useUiStore } from '@/stores/ui.js'
import { usePolling } from '@/composables/usePolling.js'
import { formatBytes, formatPercent, formatUptime } from '@/services/format.js'
import { t, tn } from '@/services/i18n.js'
import StatTile from '@/components/common/StatTile.vue'
import StatusChip from '@/components/common/StatusChip.vue'
import GuestCard from '@/components/guest/GuestCard.vue'
import MetricChart from '@/components/guest/MetricChart.vue'
import RangeSelector from '@/components/guest/RangeSelector.vue'
import ConsoleDialog from '@/components/guest/ConsoleDialog.vue'

const props = defineProps({ node: { type: String, required: true } })

const ui = useUiStore()
const detail = ref(null)
const rrd = ref({ series: [], timeframe: null })
const loading = ref(true)
const chartLoading = ref(false)
const error = ref(null)
const consoleGuest = ref(null)
const consoleOpen = ref(false)

const range = ref({ preset: ui.defaultRange, from: null, to: null })

const rangeQuery = computed(() =>
  range.value.from && range.value.to
    ? { from: range.value.from, to: range.value.to }
    : { range: range.value.preset }
)

async function load({ silent = false } = {}) {
  if (!silent) loading.value = true
  try {
    detail.value = await api.node(props.node)
    error.value = null
  } catch (requestError) {
    error.value = requestError.message
  } finally {
    loading.value = false
  }
}

async function loadRrd() {
  chartLoading.value = true
  try {
    rrd.value = await api.nodeRrd(props.node, rangeQuery.value)
  } catch (requestError) {
    ui.notifyError(requestError)
  } finally {
    chartLoading.value = false
  }
}

watch(() => props.node, () => {
  load()
  loadRrd()
})
watch(range, loadRrd, { deep: true })

usePolling(async () => {
  await load({ silent: true })
  await loadRrd()
})

const series = computed(() => rrd.value.series ?? [])

// Las etiquetas de las series se recalculan al cambiar de idioma.
const cpuDatasets = computed(() => [
  { label: t('metric.cpu'), color: 'primary', transform: (point) => (point.cpu ?? 0) * 100 }
])
const memoryDatasets = computed(() => [
  { label: t('metric.memoryUsed'), key: 'memused', color: 'secondary' },
  { label: t('metric.memoryTotal'), key: 'memtotal', color: 'info', fill: false }
])
const diskDatasets = computed(() => [
  { label: t('metric.rootUsed'), key: 'rootused', color: 'warning' },
  { label: t('metric.rootTotal'), key: 'roottotal', color: 'info', fill: false }
])
const networkDatasets = computed(() => [
  { label: t('metric.in'), key: 'netin', color: 'success' },
  { label: t('metric.out'), key: 'netout', color: 'secondary' }
])

const openConsole = (guest) => {
  consoleGuest.value = guest
  consoleOpen.value = true
}
</script>

<template>
  <div class="d-flex flex-column ga-4">
    <div class="d-flex align-center flex-wrap ga-2">
      <v-btn icon="mdi-arrow-left" variant="text" to="/" :aria-label="t('common.back')" />
      <div>
        <h1 class="text-h5 text-md-h4 font-weight-bold d-flex align-center ga-2">
          {{ node }}
          <StatusChip v-if="detail" :status="detail.status" />
        </h1>
        <p v-if="detail" class="text-caption text-medium-emphasis mb-0 numeric">
          {{ tn('common.cores', detail.cores) }} ·
          {{ t('node.poweredFor', { uptime: formatUptime(detail.uptime) }) }}
          <template v-if="detail.detail?.pveversion"> · {{ detail.detail.pveversion }}</template>
        </p>
      </div>
    </div>

    <v-alert v-if="error" type="error" variant="tonal" :text="error" />
    <v-skeleton-loader v-if="loading" type="card" />

    <template v-else-if="detail">
      <v-row dense>
        <v-col cols="6" md="3">
          <StatTile
            :title="t('metric.cpu')"
            icon="mdi-cpu-64-bit"
            :value="formatPercent(detail.usage.cpu.percent)"
            :percent="detail.usage.cpu.percent"
            :severity="detail.usage.cpu.severity"
            :caption="tn('common.cores', detail.cores)"
          />
        </v-col>
        <v-col cols="6" md="3">
          <StatTile
            :title="t('metric.memory')"
            icon="mdi-memory"
            :value="formatPercent(detail.usage.memory.percent)"
            :percent="detail.usage.memory.percent"
            :severity="detail.usage.memory.severity"
            :caption="`${formatBytes(detail.usage.memory.used)} / ${formatBytes(detail.usage.memory.total)}`"
          />
        </v-col>
        <v-col cols="6" md="3">
          <StatTile
            :title="t('metric.rootDisk')"
            icon="mdi-harddisk"
            :value="formatPercent(detail.usage.disk.percent)"
            :percent="detail.usage.disk.percent"
            :severity="detail.usage.disk.severity"
            :caption="`${formatBytes(detail.usage.disk.used)} / ${formatBytes(detail.usage.disk.total)}`"
          />
        </v-col>
        <v-col cols="6" md="3">
          <StatTile
            :title="t('node.machines')"
            icon="mdi-desktop-tower"
            :value="detail.guests.filter((guest) => guest.running).length"
            :unit="`${t('common.of')} ${detail.guests.length}`"
            :caption="tn('node.storages', detail.storages.length)"
          />
        </v-col>
      </v-row>

      <v-card>
        <v-card-title class="d-flex align-center flex-wrap ga-3">
          <span class="text-subtitle-1">{{ t('chart.nodeTitle') }}</span>
          <v-spacer />
          <RangeSelector v-model="range" :loading="chartLoading" dense />
        </v-card-title>
        <v-divider />
        <v-card-text>
          <v-row dense>
            <v-col cols="12" lg="6">
              <h3 class="text-subtitle-2 mb-2">{{ t('metric.cpu') }}</h3>
              <MetricChart :points="series" :datasets="cpuDatasets" unit="percent" :max="100" :loading="chartLoading" />
            </v-col>
            <v-col cols="12" lg="6">
              <h3 class="text-subtitle-2 mb-2">{{ t('metric.memory') }}</h3>
              <MetricChart :points="series" :datasets="memoryDatasets" unit="bytes" :loading="chartLoading" />
            </v-col>
            <v-col cols="12" lg="6">
              <h3 class="text-subtitle-2 mb-2">{{ t('metric.rootDisk') }}</h3>
              <MetricChart :points="series" :datasets="diskDatasets" unit="bytes" :loading="chartLoading" />
            </v-col>
            <v-col cols="12" lg="6">
              <h3 class="text-subtitle-2 mb-2">{{ t('metric.network') }}</h3>
              <MetricChart :points="series" :datasets="networkDatasets" unit="rate" :loading="chartLoading" />
            </v-col>
          </v-row>
        </v-card-text>
      </v-card>

      <section v-if="detail.guests.length">
        <h2 class="text-subtitle-1 font-weight-bold mb-2">{{ t('node.machinesHere') }}</h2>
        <div class="guest-grid">
          <GuestCard
            v-for="guest in detail.guests"
            :key="guest.id"
            :guest="guest"
            @console="openConsole"
            @scripts="(item) => $router.push({ name: 'guest', params: { node: item.node, type: item.type, vmid: item.vmid } })"
          />
        </div>
      </section>
    </template>

    <ConsoleDialog v-model="consoleOpen" :guest="consoleGuest" />
  </div>
</template>
