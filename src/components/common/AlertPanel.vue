<script setup>
import { computed, ref } from 'vue'
import { severityMeta } from '@/services/format.js'
import { t, tn } from '@/services/i18n.js'

const props = defineProps({
  alerts: { type: Array, default: () => [] },
  thresholds: { type: Object, default: () => ({ cpu: 80, memory: 80, disk: 80 }) },
  loading: { type: Boolean, default: false },
  limit: { type: Number, default: 6 }
})

const expanded = ref(false)

const sorted = computed(() =>
  [...props.alerts].sort(
    (a, b) =>
      (b.severity === 'critical') - (a.severity === 'critical') || (b.percent ?? 0) - (a.percent ?? 0)
  )
)

const visible = computed(() => (expanded.value ? sorted.value : sorted.value.slice(0, props.limit)))
const hidden = computed(() => Math.max(0, sorted.value.length - props.limit))

const scopeIcon = {
  node: 'mdi-server',
  guest: 'mdi-desktop-tower',
  storage: 'mdi-database'
}

const metricIcon = {
  cpu: 'mdi-cpu-64-bit',
  memory: 'mdi-memory',
  disk: 'mdi-harddisk'
}
</script>

<template>
  <v-card>
    <v-card-title class="d-flex align-center ga-2">
      <v-icon icon="mdi-alert-decagram" :color="alerts.length ? 'warning' : 'success'" />
      {{ t('alerts.title') }}
      <v-chip v-if="alerts.length" size="small" color="warning" variant="tonal" class="ms-1">
        {{ alerts.length }}
      </v-chip>
      <v-spacer />
      <span class="text-caption text-medium-emphasis d-none d-sm-block">
        {{ t('alerts.thresholds', thresholds) }}
      </span>
    </v-card-title>

    <v-divider />

    <v-skeleton-loader v-if="loading && !alerts.length" type="list-item-two-line@3" />

    <v-card-text v-else-if="!alerts.length" class="d-flex align-center ga-3 py-6">
      <v-avatar color="success" variant="tonal" size="44">
        <v-icon icon="mdi-check-bold" />
      </v-avatar>
      <div>
        <div class="text-body-1 font-weight-medium">{{ t('alerts.empty') }}</div>
        <div class="text-caption text-medium-emphasis">
          {{ t('alerts.emptyHint', { threshold: thresholds.cpu }) }}
        </div>
      </div>
    </v-card-text>

    <template v-else>
      <v-list density="comfortable" lines="two">
        <v-list-item
          v-for="alert in visible"
          :key="alert.id"
          :to="alert.link"
          :base-color="severityMeta(alert.severity).color"
        >
          <template #prepend>
            <v-avatar :color="severityMeta(alert.severity).color" variant="tonal" size="40">
              <v-icon :icon="metricIcon[alert.metric] ?? 'mdi-alert'" />
            </v-avatar>
          </template>

          <v-list-item-title class="font-weight-medium d-flex align-center ga-2">
            <v-icon :icon="scopeIcon[alert.scope]" size="x-small" class="text-medium-emphasis" />
            {{ alert.target }}
          </v-list-item-title>
          <!-- El mensaje lo compone el backend, ya en el idioma de la petición. -->
          <v-list-item-subtitle class="numeric">{{ alert.message }}</v-list-item-subtitle>

          <template #append>
            <div class="text-right">
              <div class="text-h6 numeric" :class="`text-${severityMeta(alert.severity).color}`">
                {{ alert.percent }}%
              </div>
              <div class="text-caption text-medium-emphasis">
                {{ t('common.threshold', { value: alert.threshold }) }}
              </div>
            </div>
          </template>
        </v-list-item>
      </v-list>

      <v-card-actions v-if="hidden > 0 || expanded">
        <v-btn variant="text" size="small" block @click="expanded = !expanded">
          {{ expanded ? t('common.seeLess') : tn('alerts.more', hidden) }}
        </v-btn>
      </v-card-actions>
    </template>
  </v-card>
</template>
