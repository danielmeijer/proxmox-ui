<script setup>
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useClusterStore } from '@/stores/cluster.js'
import { useUiStore } from '@/stores/ui.js'
import { formatBytes, formatUptime, formatPercent, osLabel, osIcon } from '@/services/format.js'
import { t } from '@/services/i18n.js'
import GuestCard from '@/components/guest/GuestCard.vue'
import StatusChip from '@/components/common/StatusChip.vue'
import ConsoleDialog from '@/components/guest/ConsoleDialog.vue'
import ScriptRunner from '@/components/guest/ScriptRunner.vue'
import BulkRunDialog from '@/components/guest/BulkRunDialog.vue'

const cluster = useClusterStore()
const ui = useUiStore()
const { filters, loading } = storeToRefs(cluster)

const consoleGuest = ref(null)
const consoleOpen = ref(false)
const scriptsGuest = ref(null)
const scriptsOpen = ref(false)
const bulkOpen = ref(false)

const STATUSES = computed(() => [
  { value: 'running', title: t('status.running') },
  { value: 'stopped', title: t('status.stopped') },
  { value: 'paused', title: t('status.paused') }
])

const guests = computed(() => cluster.filteredGuests)

const summaryLine = computed(() =>
  t('cluster.summary', {
    total: guests.value.length,
    running: guests.value.filter((guest) => guest.running).length,
    warning: guests.value.filter(
      (guest) => guest.severity === 'warning' || guest.severity === 'critical'
    ).length
  })
)

const openConsole = (guest) => {
  consoleGuest.value = guest
  consoleOpen.value = true
}

const openScripts = (guest) => {
  scriptsGuest.value = guest
  scriptsOpen.value = true
}

const guestRoute = (guest) => ({
  name: 'guest',
  params: { node: guest.node, type: guest.type, vmid: guest.vmid }
})

const severityClass = (metric) =>
  `text-${metric.severity === 'ok' ? 'medium-emphasis' : metric.severity}`
</script>

<template>
  <div class="d-flex flex-column ga-4">
    <div class="d-flex align-center flex-wrap ga-2">
      <div>
        <h1 class="text-h5 text-md-h4 font-weight-bold">{{ t('cluster.title') }}</h1>
        <p class="text-caption text-medium-emphasis mb-0 numeric">{{ summaryLine }}</p>
      </div>
      <v-spacer />

      <v-btn
        v-if="ui.scriptsEnabled"
        color="primary"
        variant="tonal"
        prepend-icon="mdi-script-text-play-outline"
        @click="bulkOpen = true"
      >
        <span class="d-none d-sm-inline">{{ t('bulk.openShort') }}</span>
        <span class="d-sm-none">{{ t('bulk.open') }}</span>
      </v-btn>

      <v-btn-toggle
        :model-value="ui.guestView"
        mandatory
        density="comfortable"
        variant="outlined"
        divided
        rounded="lg"
        @update:model-value="ui.setGuestView"
      >
        <v-btn value="grid" icon="mdi-view-grid" :aria-label="t('cluster.gridView')" />
        <v-btn value="list" icon="mdi-view-list" :aria-label="t('cluster.listView')" />
      </v-btn-toggle>
    </div>

    <v-card class="sticky-toolbar" variant="tonal">
      <v-card-text class="d-flex flex-wrap ga-3 align-center py-3">
        <v-text-field
          :model-value="filters.search"
          :placeholder="t('cluster.searchPlaceholder')"
          prepend-inner-icon="mdi-magnify"
          clearable
          density="compact"
          style="min-width: 220px; flex: 1 1 240px"
          @update:model-value="(value) => cluster.setFilter({ search: value ?? '' })"
        />
        <v-select
          :model-value="filters.node"
          :items="cluster.nodeNames"
          :label="t('cluster.node')"
          clearable
          density="compact"
          style="min-width: 140px"
          @update:model-value="(value) => cluster.setFilter({ node: value })"
        />
        <v-select
          :model-value="filters.status"
          :items="STATUSES"
          :label="t('cluster.state')"
          clearable
          density="compact"
          style="min-width: 150px"
          @update:model-value="(value) => cluster.setFilter({ status: value })"
        />
        <v-select
          v-if="cluster.availableTags.length"
          :model-value="filters.tag"
          :items="cluster.availableTags"
          :label="t('cluster.tag')"
          clearable
          density="compact"
          style="min-width: 150px"
          @update:model-value="(value) => cluster.setFilter({ tag: value })"
        />
        <v-btn variant="text" size="small" @click="cluster.resetFilters()">
          {{ t('common.clear') }}
        </v-btn>
      </v-card-text>
    </v-card>

    <v-alert
      v-if="cluster.error"
      type="error"
      variant="tonal"
      :text="cluster.error"
      :title="t('dashboard.proxmoxError')"
    />

    <div v-if="loading && !guests.length" class="guest-grid">
      <v-skeleton-loader v-for="index in 6" :key="index" type="card" />
    </div>

    <v-alert
      v-else-if="!guests.length"
      type="info"
      variant="tonal"
      icon="mdi-filter-remove-outline"
      :title="t('cluster.noMatches')"
      :text="t('cluster.noMatchesHint')"
    />

    <!-- Cuadrícula de cuadrados: una tarjeta por máquina. -->
    <div v-else-if="ui.guestView === 'grid'" class="guest-grid">
      <GuestCard
        v-for="guest in guests"
        :key="guest.id"
        :guest="guest"
        @console="openConsole"
        @scripts="openScripts"
      />
    </div>

    <v-card v-else>
      <v-table density="comfortable" hover>
        <thead>
          <tr>
            <th>{{ t('cluster.table.machine') }}</th>
            <th class="d-none d-md-table-cell">{{ t('cluster.table.node') }}</th>
            <th class="d-none d-md-table-cell">{{ t('os.label') }}</th>
            <th>{{ t('cluster.table.state') }}</th>
            <th>{{ t('metric.cpu') }}</th>
            <th class="d-none d-sm-table-cell">{{ t('metric.memory') }}</th>
            <th class="d-none d-lg-table-cell">{{ t('metric.disk') }}</th>
            <th class="d-none d-lg-table-cell">{{ t('cluster.table.uptime') }}</th>
            <th class="text-right">{{ t('cluster.table.actions') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="guest in guests" :key="guest.id">
            <td>
              <router-link :to="guestRoute(guest)" class="text-decoration-none text-high-emphasis">
                <span class="font-weight-medium">{{ guest.name }}</span>
              </router-link>
              <div class="text-caption text-medium-emphasis numeric">
                {{ guest.vmid }} · {{ guest.type.toUpperCase() }}
              </div>
            </td>
            <td class="d-none d-md-table-cell text-medium-emphasis">{{ guest.node }}</td>
            <td class="d-none d-md-table-cell text-medium-emphasis">
              <span class="d-inline-flex align-center ga-1">
                <v-icon :icon="osIcon(guest.os)" size="small" />
                <span class="text-caption">{{ osLabel(guest.os) }}</span>
              </span>
            </td>
            <td><StatusChip :status="guest.status" size="x-small" /></td>
            <td class="numeric" :class="severityClass(guest.usage.cpu)">
              {{ formatPercent(guest.usage.cpu.percent, 0) }}
            </td>
            <td class="d-none d-sm-table-cell numeric" :class="severityClass(guest.usage.memory)">
              {{ formatPercent(guest.usage.memory.percent, 0) }}
              <span class="text-caption">({{ formatBytes(guest.usage.memory.used) }})</span>
            </td>
            <td class="d-none d-lg-table-cell numeric" :class="severityClass(guest.usage.disk)">
              {{ formatPercent(guest.usage.disk.percent, 0) }}
            </td>
            <td class="d-none d-lg-table-cell numeric text-medium-emphasis">
              {{ formatUptime(guest.uptime) }}
            </td>
            <td class="text-right">
              <v-btn
                size="small"
                variant="text"
                icon="mdi-console"
                :disabled="!guest.running"
                :aria-label="t('guest.console')"
                @click="openConsole(guest)"
              />
              <v-btn
                size="small"
                variant="text"
                icon="mdi-script-text-play"
                :disabled="!guest.running"
                :aria-label="t('guest.scripts')"
                @click="openScripts(guest)"
              />
              <v-btn
                size="small"
                variant="text"
                icon="mdi-chart-areaspline"
                :to="guestRoute(guest)"
                :aria-label="t('cluster.table.charts')"
              />
            </td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <ConsoleDialog v-model="consoleOpen" :guest="consoleGuest" />

    <v-dialog v-model="scriptsOpen" max-width="760" scrollable>
      <ScriptRunner v-if="scriptsGuest" :key="scriptsGuest.id" :guest="scriptsGuest" />
    </v-dialog>

    <BulkRunDialog v-model="bulkOpen" />
  </div>
</template>
