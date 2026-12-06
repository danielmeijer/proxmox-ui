<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useTheme } from 'vuetify'
import Chart from 'chart.js/auto'
import { formatBytes, formatPercent, formatRate, formatAxisLabel, formatDateTime, formatNumber } from '@/services/format.js'
import { t, intlLocale } from '@/services/i18n.js'

const props = defineProps({
  points: { type: Array, default: () => [] },
  datasets: { type: Array, required: true },
  unit: { type: String, default: 'percent' },
  max: { type: [Number, null], default: null },
  loading: { type: Boolean, default: false },
  height: { type: String, default: '' }
})

const canvas = ref(null)
const theme = useTheme()
let chart = null

const span = computed(() => {
  if (props.points.length < 2) return 3600
  return Number(props.points.at(-1).time) - Number(props.points[0].time)
})

const formatValue = (value) => {
  if (value === null || value === undefined) return '—'
  if (props.unit === 'percent') return formatPercent(value)
  if (props.unit === 'bytes') return formatBytes(value)
  if (props.unit === 'rate') return formatRate(value)
  return formatNumber(value)
}

const palette = computed(() => {
  const colors = theme.current.value.colors
  return {
    grid: theme.current.value.dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
    text: theme.current.value.dark ? 'rgba(255,255,255,0.68)' : 'rgba(0,0,0,0.62)',
    tooltipBg: theme.current.value.dark ? '#242934' : '#ffffff',
    resolve: (name) => colors[name] ?? name
  }
})

const buildData = () => ({
  labels: props.points.map((point) => formatAxisLabel(Number(point.time), span.value)),
  datasets: props.datasets.map((dataset) => {
    const color = palette.value.resolve(dataset.color)
    return {
      label: dataset.label,
      data: props.points.map((point) => {
        const value = dataset.transform ? dataset.transform(point) : point[dataset.key]
        return value === undefined || value === null ? null : Number(value)
      }),
      borderColor: color,
      backgroundColor: dataset.fill === false ? 'transparent' : `${color}22`,
      fill: dataset.fill !== false,
      borderWidth: 2,
      tension: 0.3,
      pointRadius: 0,
      pointHoverRadius: 4,
      spanGaps: true
    }
  })
})

const buildOptions = () => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  animation: { duration: 240 },
  layout: { padding: { top: 4 } },
  scales: {
    x: {
      grid: { display: false },
      ticks: {
        color: palette.value.text,
        maxTicksLimit: 7,
        autoSkip: true,
        maxRotation: 0
      }
    },
    y: {
      beginAtZero: true,
      suggestedMax: props.max ?? undefined,
      grid: { color: palette.value.grid },
      ticks: {
        color: palette.value.text,
        maxTicksLimit: 5,
        callback: (value) => formatValue(value)
      }
    }
  },
  plugins: {
    legend: {
      display: props.datasets.length > 1,
      position: 'bottom',
      labels: { color: palette.value.text, boxWidth: 10, boxHeight: 10, usePointStyle: true }
    },
    tooltip: {
      backgroundColor: palette.value.tooltipBg,
      titleColor: palette.value.text,
      bodyColor: palette.value.text,
      borderColor: palette.value.grid,
      borderWidth: 1,
      padding: 10,
      callbacks: {
        title: (items) => {
          const point = props.points[items[0].dataIndex]
          return point ? formatDateTime(Number(point.time) * 1000) : ''
        },
        label: (item) => `${item.dataset.label}: ${formatValue(item.parsed.y)}`
      }
    }
  }
})

const render = () => {
  if (!canvas.value) return
  if (chart) {
    chart.data = buildData()
    chart.options = buildOptions()
    chart.update('none')
    return
  }
  chart = new Chart(canvas.value, { type: 'line', data: buildData(), options: buildOptions() })
}

onMounted(render)
onBeforeUnmount(() => {
  chart?.destroy()
  chart = null
})

watch(() => props.points, render, { deep: false })
watch(() => props.datasets, render, { deep: true })
watch(() => theme.current.value.dark, render)
watch(intlLocale, render)
</script>

<template>
  <div class="chart-shell" :style="height ? { height } : undefined">
    <v-overlay
      :model-value="loading"
      contained
      persistent
      class="align-center justify-center"
      scrim="transparent"
    >
      <v-progress-circular indeterminate size="32" />
    </v-overlay>

    <div
      v-if="!loading && !points.length"
      class="d-flex flex-column align-center justify-center h-100 text-medium-emphasis ga-2"
    >
      <v-icon icon="mdi-chart-line-variant" size="32" />
      <span class="text-caption">{{ t('chart.empty') }}</span>
    </div>

    <canvas v-show="points.length" ref="canvas" role="img" :aria-label="t('chart.aria')" />
  </div>
</template>
