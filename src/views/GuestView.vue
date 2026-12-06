<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import api from '@/services/api.js'
import { useClusterStore } from '@/stores/cluster.js'
import { useUiStore } from '@/stores/ui.js'
import { usePolling } from '@/composables/usePolling.js'
import { formatBytes, formatUptime, osLabel } from '@/services/format.js'
import { t } from '@/services/i18n.js'
import StatusChip from '@/components/common/StatusChip.vue'
import UsageBar from '@/components/common/UsageBar.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import MetricChart from '@/components/guest/MetricChart.vue'
import RangeSelector from '@/components/guest/RangeSelector.vue'
import ConsoleDialog from '@/components/guest/ConsoleDialog.vue'
import ScriptRunner from '@/components/guest/ScriptRunner.vue'
import OsChip from '@/components/guest/OsChip.vue'

const props = defineProps({
  node: { type: String, required: true },
  type: { type: String, required: true },
  vmid: { type: [String, Number], required: true }
})

const cluster = useClusterStore()
const ui = useUiStore()
const router = useRouter()

const guest = ref(null)
const rrd = ref({ series: [], timeframe: null })
const loading = ref(true)
const chartLoading = ref(false)
const error = ref(null)
const consoleOpen = ref(false)
const confirmDialog = ref(null)
const pendingAction = ref(null)
const sshDialog = ref(false)
const sshForm = ref({ host: '', user: 'root', port: 22 })

const range = ref({ preset: ui.defaultRange, from: null, to: null })

const guestRef = computed(() => ({ node: props.node, type: props.type, vmid: Number(props.vmid) }))

const rangeQuery = computed(() =>
  range.value.from && range.value.to
    ? { from: range.value.from, to: range.value.to }
    : { range: range.value.preset }
)

const busy = computed(() => Boolean(cluster.pendingActions[`${props.type}/${props.vmid}`]))

async function loadGuest({ silent = false } = {}) {
  if (!silent) loading.value = true
  try {
    guest.value = await api.guest(guestRef.value)
    if (guest.value.sshHost) sshForm.value = { ...guest.value.sshHost }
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
    rrd.value = await api.guestRrd(guestRef.value, rangeQuery.value)
  } catch (requestError) {
    ui.notifyError(requestError)
  } finally {
    chartLoading.value = false
  }
}

watch(() => [props.node, props.type, props.vmid], () => {
  loadGuest()
  loadRrd()
})

watch(range, loadRrd, { deep: true })

usePolling(async () => {
  await loadGuest({ silent: true })
  await loadRrd()
})

const series = computed(() => rrd.value.series ?? [])

// Las etiquetas de las series se recalculan al cambiar de idioma.
const cpuDatasets = computed(() => [
  { label: t('metric.cpu'), color: 'primary', transform: (point) => (point.cpu ?? 0) * 100 }
])
const memoryDatasets = computed(() => [
  { label: t('metric.memoryUsed'), key: 'mem', color: 'secondary' },
  { label: t('metric.memoryAssigned'), key: 'maxmem', color: 'info', fill: false }
])
const diskIoDatasets = computed(() => [
  { label: t('metric.read'), key: 'diskread', color: 'accent' },
  { label: t('metric.write'), key: 'diskwrite', color: 'warning' }
])
const networkDatasets = computed(() => [
  { label: t('metric.in'), key: 'netin', color: 'success' },
  { label: t('metric.out'), key: 'netout', color: 'secondary' }
])

const hasDiskSeries = computed(() => series.value.some((point) => Number(point.disk) > 0))
const diskDatasets = computed(() => [
  { label: t('metric.diskUsed'), key: 'disk', color: 'warning' },
  { label: t('metric.diskAssigned'), key: 'maxdisk', color: 'info', fill: false }
])

const ACTIONS = {
  start: { labelKey: 'power.start', icon: 'mdi-play', color: 'success', confirm: false },
  shutdown: { labelKey: 'power.shutdownAcpi', icon: 'mdi-power', color: 'warning', confirm: true },
  stop: { labelKey: 'power.stop', icon: 'mdi-flash-off', color: 'error', confirm: true },
  reboot: { labelKey: 'power.reboot', icon: 'mdi-restart', color: 'warning', confirm: true },
  reset: { labelKey: 'power.reset', icon: 'mdi-power-cycle', color: 'error', confirm: true },
  suspend: { labelKey: 'power.suspend', icon: 'mdi-pause', color: 'info', confirm: true },
  resume: { labelKey: 'power.resume', icon: 'mdi-play-pause', color: 'success', confirm: false }
}

const actionLabel = (action) => t(ACTIONS[action].labelKey)

const availableActions = computed(() => {
  if (!guest.value) return []
  if (guest.value.status === 'running') {
    return props.type === 'qemu'
      ? ['shutdown', 'reboot', 'suspend', 'stop', 'reset']
      : ['shutdown', 'reboot', 'suspend', 'stop']
  }
  if (guest.value.status === 'paused' || guest.value.status === 'suspended') return ['resume', 'stop']
  return ['start']
})

async function runAction(action) {
  const descriptor = ACTIONS[action]
  if (descriptor.confirm) {
    pendingAction.value = { action, ...descriptor, label: actionLabel(action) }
    const accepted = await confirmDialog.value.confirm()
    if (!accepted) return
  }
  try {
    await cluster.power(guestRef.value, action)
    ui.notify(t('power.sent', { action: actionLabel(action) }), 'success')
    await loadGuest({ silent: true })
  } catch (requestError) {
    ui.notifyError(requestError)
  }
}

async function saveSshHost() {
  try {
    await api.saveSshHost(guestRef.value, sshForm.value)
    ui.notify(t('guest.ssh.saved'), 'success')
    sshDialog.value = false
    await loadGuest({ silent: true })
  } catch (requestError) {
    ui.notifyError(requestError)
  }
}

const configRows = computed(() => {
  const configuration = guest.value?.config ?? {}
  return [
    [t('guest.node'), guest.value?.node],
    [t('guest.type'), guest.value?.type?.toUpperCase()],
    [t('metric.cpu'), guest.value?.cores],
    [t('guest.assignedMemory'), formatBytes(guest.value?.usage.memory.total)],
    [t('os.label'), osLabel(guest.value?.os)],
    [t('guest.system'), configuration.ostype ?? '—'],
    [t('guest.guestAgent'), guest.value?.agent ? t('guest.agentOn') : t('guest.agentOff')],
    [t('guest.tags'), guest.value?.tags?.join(', ') || '—'],
    [t('guest.sshAddress'), guest.value?.sshHost?.host ?? t('guest.sshAuto')],
    [t('guest.description'), configuration.description ?? '—']
  ]
})
</script>

<template>
  <div class="d-flex flex-column ga-4">
    <div class="d-flex align-center flex-wrap ga-2">
      <v-btn icon="mdi-arrow-left" variant="text" :aria-label="t('common.back')" @click="router.back()" />
      <div>
        <h1 class="text-h5 text-md-h4 font-weight-bold d-flex align-center ga-2">
          {{ guest?.name ?? `${type}/${vmid}` }}
          <StatusChip v-if="guest" :status="guest.status" :lock="guest.lock" />
          <OsChip v-if="guest" :os="guest.os" size="small" />
        </h1>
        <p class="text-caption text-medium-emphasis mb-0 numeric">
          {{ node }} · {{ t('guest.detail', { vmid }) }} · {{ type.toUpperCase() }}
          <template v-if="guest?.running">
            · {{ t('guest.uptimeSince', { uptime: formatUptime(guest.uptime) }) }}
          </template>
        </p>
      </div>
      <v-spacer />

      <v-btn
        color="primary"
        variant="tonal"
        prepend-icon="mdi-console"
        :disabled="!guest?.running"
        @click="consoleOpen = true"
      >
        {{ t('guest.console') }}
      </v-btn>

      <v-menu location="bottom end">
        <template #activator="{ props: activator }">
          <v-btn v-bind="activator" variant="tonal" :loading="busy" prepend-icon="mdi-power-settings">
            {{ t('power.menu') }}
          </v-btn>
        </template>
        <v-list density="compact">
          <v-list-item
            v-for="action in availableActions"
            :key="action"
            :prepend-icon="ACTIONS[action].icon"
            :title="actionLabel(action)"
            :base-color="ACTIONS[action].color"
            @click="runAction(action)"
          />
        </v-list>
      </v-menu>
    </div>

    <v-alert v-if="error" type="error" variant="tonal" :text="error" />

    <v-skeleton-loader v-if="loading" type="card, card" />

    <template v-else-if="guest">
      <v-row dense>
        <v-col cols="12" md="4">
          <v-card class="h-100">
            <v-card-text class="d-flex flex-column ga-4">
              <UsageBar
                :label="t('metric.cpu')"
                icon="mdi-cpu-64-bit"
                :percent="guest.usage.cpu.percent"
                :severity="guest.usage.cpu.severity"
                :detail="t('guest.vcpuAssigned', { n: guest.cores })"
              />
              <UsageBar
                :label="t('metric.memory')"
                icon="mdi-memory"
                :percent="guest.usage.memory.percent"
                :severity="guest.usage.memory.severity"
                :detail="`${formatBytes(guest.usage.memory.used)} / ${formatBytes(guest.usage.memory.total)}`"
              />
              <UsageBar
                :label="t('metric.disk')"
                icon="mdi-harddisk"
                :percent="guest.usage.disk.percent"
                :severity="guest.usage.disk.severity"
                :detail="
                  guest.usage.disk.percent === null
                    ? t('guest.diskNoAgent')
                    : `${formatBytes(guest.usage.disk.used)} / ${formatBytes(guest.usage.disk.total)}`
                "
              />
            </v-card-text>
          </v-card>
        </v-col>

        <v-col cols="12" md="8">
          <v-card class="h-100">
            <v-card-title class="text-subtitle-1">{{ t('guest.configuration') }}</v-card-title>
            <v-divider />
            <v-table density="compact">
              <tbody>
                <tr v-for="[label, value] in configRows" :key="label">
                  <td class="text-medium-emphasis" style="width: 42%">{{ label }}</td>
                  <td class="numeric">{{ value ?? '—' }}</td>
                </tr>
              </tbody>
            </v-table>
            <v-card-actions>
              <v-btn size="small" variant="text" prepend-icon="mdi-console-network" @click="sshDialog = true">
                {{ t('guest.configureSsh') }}
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-col>
      </v-row>

      <v-card>
        <v-card-title class="d-flex align-center flex-wrap ga-3">
          <span class="text-subtitle-1">{{ t('chart.title') }}</span>
          <v-spacer />
          <RangeSelector v-model="range" :loading="chartLoading" dense />
        </v-card-title>
        <v-card-subtitle v-if="rrd.timeframe" class="numeric">
          {{ t('chart.resolution', { timeframe: rrd.timeframe, points: series.length }) }}
        </v-card-subtitle>
        <v-divider class="mt-2" />

        <v-card-text>
          <v-row dense>
            <v-col cols="12" lg="6">
              <h3 class="text-subtitle-2 mb-2">{{ t('metric.cpu') }}</h3>
              <MetricChart
                :points="series"
                :datasets="cpuDatasets"
                unit="percent"
                :max="100"
                :loading="chartLoading"
              />
            </v-col>
            <v-col cols="12" lg="6">
              <h3 class="text-subtitle-2 mb-2">{{ t('metric.memory') }}</h3>
              <MetricChart
                :points="series"
                :datasets="memoryDatasets"
                unit="bytes"
                :loading="chartLoading"
              />
            </v-col>
            <v-col cols="12" lg="6">
              <h3 class="text-subtitle-2 mb-2">
                {{ hasDiskSeries ? t('metric.diskUsage') : t('metric.diskIo') }}
              </h3>
              <MetricChart
                :points="series"
                :datasets="hasDiskSeries ? diskDatasets : diskIoDatasets"
                :unit="hasDiskSeries ? 'bytes' : 'rate'"
                :loading="chartLoading"
              />
            </v-col>
            <v-col cols="12" lg="6">
              <h3 class="text-subtitle-2 mb-2">{{ t('metric.network') }}</h3>
              <MetricChart
                :points="series"
                :datasets="networkDatasets"
                unit="rate"
                :loading="chartLoading"
              />
            </v-col>
          </v-row>
        </v-card-text>
      </v-card>

      <ScriptRunner :guest="guest" />

      <v-card v-if="guest.detail">
        <v-expansion-panels variant="accordion" flat>
          <v-expansion-panel :title="t('guest.rawData')">
            <template #text>
              <pre class="terminal-output bg-surface-variant">{{ JSON.stringify(guest.detail, null, 2) }}</pre>
            </template>
          </v-expansion-panel>
        </v-expansion-panels>
      </v-card>
    </template>

    <ConsoleDialog v-model="consoleOpen" :guest="guest" />

    <ConfirmDialog
      ref="confirmDialog"
      :title="pendingAction?.label"
      :confirm-text="pendingAction?.label"
      :color="pendingAction?.color ?? 'primary'"
      icon="mdi-alert-outline"
      :message="
        t('power.confirmShort', { action: pendingAction?.label, name: guest?.name, vmid })
      "
    />

    <v-dialog v-model="sshDialog" max-width="480">
      <v-card>
        <v-card-title>{{ t('guest.ssh.title', { name: guest?.name }) }}</v-card-title>
        <v-card-text class="d-flex flex-column ga-3">
          <p class="text-body-2 text-medium-emphasis mb-0">{{ t('guest.ssh.help') }}</p>
          <v-text-field v-model="sshForm.host" :label="t('guest.ssh.host')" placeholder="192.168.1.50" />
          <v-text-field v-model="sshForm.user" :label="t('guest.ssh.user')" />
          <v-text-field v-model.number="sshForm.port" :label="t('guest.ssh.port')" type="number" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="sshDialog = false">{{ t('common.cancel') }}</v-btn>
          <v-btn color="primary" variant="flat" @click="saveSshHost">{{ t('common.save') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
