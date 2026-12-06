<script setup>
import { computed } from 'vue'
import { severityMeta } from '@/services/format.js'
import { t as translate } from '@/services/i18n.js'

const props = defineProps({
  percent: { type: [Number, null], default: null },
  label: { type: String, default: '' },
  severity: { type: String, default: 'ok' },
  detail: { type: String, default: '' },
  icon: { type: String, default: '' },
  height: { type: Number, default: 8 },
  compact: { type: Boolean, default: false }
})

const meta = computed(() => severityMeta(props.severity))
const value = computed(() => (props.percent === null ? 0 : Math.min(100, props.percent)))
const text = computed(() =>
  props.percent === null ? translate('common.noData').toLowerCase() : `${props.percent} %`
)
</script>

<template>
  <div class="w-100">
    <div class="d-flex align-center justify-space-between mb-1" :class="compact ? 'text-caption' : 'text-body-2'">
      <span class="d-inline-flex align-center ga-1 text-medium-emphasis">
        <v-icon v-if="icon" :icon="icon" size="x-small" />
        {{ label }}
      </span>
      <span class="numeric font-weight-medium" :class="`text-${meta.color}`">{{ text }}</span>
    </div>

    <v-progress-linear
      :model-value="value"
      :color="meta.color"
      :height="height"
      rounded
      bg-opacity="0.15"
      :aria-label="translate('metric.usageAria', { label, value: text })"
    />

    <div v-if="detail" class="text-caption text-medium-emphasis mt-1 numeric">{{ detail }}</div>
  </div>
</template>
