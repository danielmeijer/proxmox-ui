<script setup>
import { computed } from 'vue'
import { severityMeta } from '@/services/format.js'

const props = defineProps({
  title: { type: String, required: true },
  value: { type: [String, Number], required: true },
  unit: { type: String, default: '' },
  caption: { type: String, default: '' },
  icon: { type: String, default: 'mdi-chart-box' },
  severity: { type: String, default: 'ok' },
  percent: { type: [Number, null], default: null },
  to: { type: [String, Object], default: null }
})

const meta = computed(() => severityMeta(props.severity))
</script>

<template>
  <v-card
    :to="to"
    class="h-100 card-hover"
    :variant="severity === 'ok' || severity === 'unknown' ? 'elevated' : 'tonal'"
    :color="severity === 'ok' || severity === 'unknown' ? undefined : meta.color"
  >
    <v-card-text class="pa-4">
      <div class="d-flex align-start justify-space-between mb-2">
        <span class="text-caption text-uppercase text-medium-emphasis font-weight-medium">
          {{ title }}
        </span>
        <v-icon :icon="icon" size="small" :color="severity === 'ok' ? 'medium-emphasis' : undefined" />
      </div>

      <div class="d-flex align-baseline ga-1">
        <span class="text-h4 font-weight-bold numeric">{{ value }}</span>
        <span v-if="unit" class="text-body-2 text-medium-emphasis">{{ unit }}</span>
      </div>

      <v-progress-linear
        v-if="percent !== null"
        :model-value="Math.min(100, percent)"
        :color="meta.color"
        height="6"
        rounded
        class="mt-3"
      />

      <div v-if="caption" class="text-caption text-medium-emphasis mt-2 numeric">{{ caption }}</div>
    </v-card-text>
  </v-card>
</template>
