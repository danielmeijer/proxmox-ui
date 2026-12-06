<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useClusterStore } from '@/stores/cluster.js'
import { useUiStore } from '@/stores/ui.js'
import { formatBytes, formatPercent, formatRelative } from '@/services/format.js'
import { t, tn } from '@/services/i18n.js'
import StatTile from '@/components/common/StatTile.vue'
import AlertPanel from '@/components/common/AlertPanel.vue'
import NodeCard from '@/components/node/NodeCard.vue'
import GuestCard from '@/components/guest/GuestCard.vue'
import ConsoleDialog from '@/components/guest/ConsoleDialog.vue'

const cluster = useClusterStore()
const ui = useUiStore()
const router = useRouter()
const { summary, nodes, guests, storages, loading, lastUpdated } = storeToRefs(cluster)

const consoleGuest = ref(null)
const consoleOpen = ref(false)

const totals = computed(() => summary.value?.totals ?? null)
const counts = computed(() => summary.value?.counts ?? null)
const clusterInfo = computed(() => summary.value?.cluster ?? null)

const healthMeta = computed(() => {
  const health = summary.value?.health ?? 'unknown'
  const colors = { ok: 'success', warning: 'warning', critical: 'error', unknown: 'grey' }
  const icons = {
    ok: 'mdi-shield-check',
    warning: 'mdi-shield-alert',
    critical: 'mdi-shield-off',
    unknown: 'mdi-shield-outline'
  }
  return { color: colors[health], icon: icons[health], title: t(`dashboard.health.${health}`) }
})

const guestsByNode = computed(() =>
  nodes.value.map((node) => ({
    node,
    count: guests.value.filter((guest) => guest.node === node.name && !guest.template).length
  }))
)

const topGuests = computed(() => summary.value?.topGuests ?? [])

const storagesSorted = computed(() =>
  [...storages.value].sort((a, b) => (b.percent ?? 0) - (a.percent ?? 0)).slice(0, 6)
)

const openConsole = (guest) => {
  consoleGuest.value = guest
  consoleOpen.value = true
}

const goToGuest = (guest) =>
  router.push({ name: 'guest', params: { node: guest.node, type: guest.type, vmid: guest.vmid } })
</script>

<template>
  <div class="d-flex flex-column ga-4">
    <div class="d-flex align-center flex-wrap ga-2">
      <div>
        <h1 class="text-h5 text-md-h4 font-weight-bold">{{ t('dashboard.title') }}</h1>
        <p class="text-caption text-medium-emphasis mb-0">
          {{ t('dashboard.subtitle', { when: lastUpdated ? formatRelative(lastUpdated) : '—' }) }}
          <template v-if="ui.demo"> · {{ t('dashboard.demoSuffix') }}</template>
        </p>
      </div>
      <v-spacer />
      <v-btn to="/cluster" variant="tonal" color="primary" prepend-icon="mdi-server-network">
        {{ t('dashboard.seeMachines') }}
      </v-btn>
    </div>

    <v-alert
      v-if="cluster.error"
      type="error"
      variant="tonal"
      :text="cluster.error"
      :title="t('dashboard.proxmoxError')"
    />

    <v-alert
      v-else
      :type="healthMeta.color === 'grey' ? 'info' : healthMeta.color"
      variant="tonal"
      :icon="healthMeta.icon"
      :title="healthMeta.title"
      border="start"
    >
      <span v-if="counts" class="numeric">
        {{
          t('dashboard.counts', {
            online: counts.nodesOnline,
            total: counts.nodes,
            running: counts.guestsRunning,
            guests: counts.guests
          })
        }}
        · {{ tn('app.warnings', counts.alerts) }} ({{ tn('app.criticals', counts.critical) }})
      </span>
    </v-alert>

    <!-- Version de Proxmox VE y estado del cluster -->
    <v-card v-if="clusterInfo" variant="tonal" density="compact">
      <v-card-text class="d-flex flex-wrap align-center ga-3 py-3">
        <v-avatar color="primary" variant="tonal" rounded="lg" size="40">
          <v-icon icon="mdi-server-network" />
        </v-avatar>
        <div>
          <div class="text-body-1 font-weight-bold numeric">
            {{ t('dashboard.version.title') }}
            {{ clusterInfo.version ?? t('dashboard.version.unknown') }}
          </div>
          <div class="text-caption text-medium-emphasis numeric">
            <template v-if="clusterInfo.release">
              {{ t('dashboard.version.release', { release: clusterInfo.release }) }}
            </template>
            <template v-if="clusterInfo.repoid">
              · {{ t('dashboard.version.repo', { repoid: clusterInfo.repoid }) }}
            </template>
          </div>
        </div>

        <v-spacer />

        <v-chip
          size="small"
          variant="outlined"
          :prepend-icon="clusterInfo.name ? 'mdi-lan-connect' : 'mdi-server'"
        >
          {{
            clusterInfo.name
              ? t('dashboard.version.cluster', { name: clusterInfo.name })
              : t('dashboard.version.standalone')
          }}
        </v-chip>
        <v-chip
          v-if="clusterInfo.quorate !== null"
          size="small"
          variant="tonal"
          :color="clusterInfo.quorate ? 'success' : 'error'"
          :prepend-icon="clusterInfo.quorate ? 'mdi-check-decagram' : 'mdi-alert-decagram'"
        >
          {{ clusterInfo.quorate ? t('dashboard.version.quorate') : t('dashboard.version.noQuorum') }}
        </v-chip>
      </v-card-text>
    </v-card>

    <v-row dense>
      <v-col cols="6" md="3">
        <StatTile
          :title="t('dashboard.clusterCpu')"
          icon="mdi-cpu-64-bit"
          :value="formatPercent(totals?.cpu.percent)"
          :percent="totals?.cpu.percent ?? null"
          :severity="totals?.cpu.severity ?? 'unknown'"
          :caption="tn('common.cores', totals?.cpu.cores ?? 0)"
        />
      </v-col>
      <v-col cols="6" md="3">
        <StatTile
          :title="t('metric.memory')"
          icon="mdi-memory"
          :value="formatPercent(totals?.memory.percent)"
          :percent="totals?.memory.percent ?? null"
          :severity="totals?.memory.severity ?? 'unknown'"
          :caption="`${formatBytes(totals?.memory.used)} ${t('common.of')} ${formatBytes(totals?.memory.total)}`"
        />
      </v-col>
      <v-col cols="6" md="3">
        <StatTile
          :title="t('metric.storage')"
          icon="mdi-database"
          :value="formatPercent(totals?.storage.percent)"
          :percent="totals?.storage.percent ?? null"
          :severity="totals?.storage.severity ?? 'unknown'"
          :caption="`${formatBytes(totals?.storage.used)} ${t('common.of')} ${formatBytes(totals?.storage.total)}`"
        />
      </v-col>
      <v-col cols="6" md="3">
        <StatTile
          :title="t('dashboard.activeGuests')"
          icon="mdi-desktop-tower"
          :value="counts?.guestsRunning ?? 0"
          :unit="`${t('common.of')} ${counts?.guests ?? 0}`"
          :severity="counts?.critical ? 'critical' : counts?.alerts ? 'warning' : 'ok'"
          :caption="
            t('dashboard.guestsCaption', {
              stopped: counts?.guestsStopped ?? 0,
              templates: counts?.templates ?? 0
            })
          "
          to="/cluster"
        />
      </v-col>
    </v-row>

    <AlertPanel
      :alerts="cluster.alerts"
      :thresholds="summary?.thresholds ?? ui.thresholds"
      :loading="loading"
    />

    <section>
      <h2 class="text-subtitle-1 font-weight-bold mb-2">{{ t('dashboard.nodes') }}</h2>
      <v-row dense>
        <v-col v-for="entry in guestsByNode" :key="entry.node.id" cols="12" sm="6" lg="4">
          <NodeCard :node="entry.node" :guest-count="entry.count" />
        </v-col>
        <v-col v-if="!nodes.length && loading" cols="12">
          <v-skeleton-loader type="card" />
        </v-col>
      </v-row>
    </section>

    <section v-if="topGuests.length">
      <h2 class="text-subtitle-1 font-weight-bold mb-2">{{ t('dashboard.topGuests') }}</h2>
      <div class="guest-grid">
        <GuestCard
          v-for="guest in topGuests"
          :key="guest.id"
          :guest="guest"
          compact
          @console="openConsole"
          @scripts="goToGuest"
        />
      </div>
    </section>

    <section v-if="storagesSorted.length">
      <h2 class="text-subtitle-1 font-weight-bold mb-2">{{ t('dashboard.storages') }}</h2>
      <v-card>
        <v-table density="comfortable">
          <thead>
            <tr>
              <th>{{ t('dashboard.storageTable.name') }}</th>
              <th class="d-none d-sm-table-cell">{{ t('dashboard.storageTable.node') }}</th>
              <th class="d-none d-sm-table-cell">{{ t('dashboard.storageTable.type') }}</th>
              <th>{{ t('dashboard.storageTable.usage') }}</th>
              <th class="text-right">{{ t('dashboard.storageTable.free') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="storage in storagesSorted" :key="storage.id">
              <td class="font-weight-medium">{{ storage.name }}</td>
              <td class="d-none d-sm-table-cell text-medium-emphasis">{{ storage.node }}</td>
              <td class="d-none d-sm-table-cell text-medium-emphasis">{{ storage.type }}</td>
              <td style="min-width: 160px">
                <v-progress-linear
                  :model-value="storage.percent ?? 0"
                  :color="storage.severity === 'ok' ? 'primary' : storage.severity"
                  height="16"
                  rounded
                >
                  <span class="text-caption numeric">{{ formatPercent(storage.percent, 0) }}</span>
                </v-progress-linear>
              </td>
              <td class="text-right numeric">{{ formatBytes(storage.total - storage.used) }}</td>
            </tr>
          </tbody>
        </v-table>
      </v-card>
    </section>

    <ConsoleDialog v-model="consoleOpen" :guest="consoleGuest" />
  </div>
</template>
