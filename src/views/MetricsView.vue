<script setup>
import { computed, onMounted, ref } from 'vue'
import { useUiStore } from '@/stores/ui.js'
import { t, tn } from '@/services/i18n.js'

const ui = useUiStore()
const preview = ref('')
const loading = ref(false)
const error = ref(null)
const token = ref('')

const endpoint = computed(() => `${window.location.origin}/metrics`)

const scrapeConfig = computed(
  () => `scrape_configs:
  - job_name: proxmox-ui
    scrape_interval: 30s
    metrics_path: /metrics
    scheme: ${window.location.protocol.replace(':', '')}
    static_configs:
      - targets: ['${window.location.host}']${
        ui.config?.metricsProtected
          ? `
    authorization:
      type: Bearer
      credentials: <METRICS_TOKEN>`
          : ''
      }`
)

const SAMPLE_QUERIES = computed(() => [
  { title: t('metrics.samples.cpu'), query: 'proxmox_guest_cpu_ratio * 100 > 80' },
  {
    title: t('metrics.samples.memory'),
    query: '100 * proxmox_guest_memory_used_bytes / proxmox_guest_memory_total_bytes'
  },
  {
    title: t('metrics.samples.disk'),
    query:
      '100 * proxmox_node_disk_used_bytes / proxmox_node_disk_total_bytes > on() group_left proxmox_alert_threshold_percent{metric="disk"}'
  },
  { title: t('metrics.samples.stopped'), query: 'proxmox_guest_up == 0 and proxmox_guest_template == 0' },
  { title: t('metrics.samples.critical'), query: 'proxmox_alerts{severity="critical"} > 0' },
  { title: t('metrics.samples.os'), query: 'count by (os_name) (proxmox_guest_os_info)' }
])

async function loadPreview() {
  loading.value = true
  error.value = null
  try {
    const response = await fetch('/metrics', {
      headers: token.value ? { authorization: `Bearer ${token.value}` } : undefined
    })
    if (!response.ok) throw new Error(t('metrics.endpointError', { status: response.status }))
    preview.value = await response.text()
  } catch (requestError) {
    error.value = requestError.message
    preview.value = ''
  } finally {
    loading.value = false
  }
}

const copy = async (text, label) => {
  try {
    await navigator.clipboard.writeText(text)
    ui.notify(t('common.copied', { what: label }), 'success', 2000)
  } catch {
    ui.notify(t('common.copyFailed'), 'warning')
  }
}

const metricCount = computed(
  () => preview.value.split('\n').filter((line) => line && !line.startsWith('#')).length
)

onMounted(loadPreview)
</script>

<template>
  <div class="d-flex flex-column ga-4">
    <div>
      <h1 class="text-h5 text-md-h4 font-weight-bold">{{ t('metrics.title') }}</h1>
      <p class="text-caption text-medium-emphasis mb-0">{{ t('metrics.subtitle') }}</p>
    </div>

    <v-card>
      <v-card-text class="d-flex flex-wrap align-center ga-3">
        <v-chip color="primary" variant="tonal" prepend-icon="mdi-fire" size="large" class="numeric">
          {{ endpoint }}
        </v-chip>
        <v-btn
          variant="text"
          prepend-icon="mdi-content-copy"
          @click="copy(endpoint, t('metrics.endpoint'))"
        >
          {{ t('common.copy') }}
        </v-btn>
        <v-btn variant="text" prepend-icon="mdi-open-in-new" href="/metrics" target="_blank" rel="noopener">
          {{ t('metrics.open') }}
        </v-btn>
        <v-spacer />
        <v-chip
          :color="ui.config?.metricsProtected ? 'success' : 'warning'"
          variant="tonal"
          size="small"
          :prepend-icon="ui.config?.metricsProtected ? 'mdi-lock' : 'mdi-lock-open-variant'"
        >
          {{ ui.config?.metricsProtected ? t('metrics.protected') : t('metrics.unprotected') }}
        </v-chip>
      </v-card-text>
    </v-card>

    <v-row dense>
      <v-col cols="12" md="6">
        <v-card class="h-100">
          <v-card-title class="text-subtitle-1">{{ t('metrics.scrapeTitle') }}</v-card-title>
          <v-divider />
          <v-card-text>
            <pre class="terminal-output bg-surface-variant">{{ scrapeConfig }}</pre>
          </v-card-text>
          <v-card-actions>
            <v-btn
              variant="text"
              prepend-icon="mdi-content-copy"
              @click="copy(scrapeConfig, t('metrics.scrapeBlock'))"
            >
              {{ t('metrics.copyBlock') }}
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card class="h-100">
          <v-card-title class="text-subtitle-1">{{ t('metrics.samplesTitle') }}</v-card-title>
          <v-divider />
          <v-list density="comfortable" lines="two">
            <v-list-item v-for="sample in SAMPLE_QUERIES" :key="sample.title">
              <v-list-item-title class="text-body-2 font-weight-medium">{{ sample.title }}</v-list-item-title>
              <v-list-item-subtitle class="numeric">{{ sample.query }}</v-list-item-subtitle>
              <template #append>
                <v-btn
                  icon="mdi-content-copy"
                  size="x-small"
                  variant="text"
                  :aria-label="t('metrics.copyQuery')"
                  @click="copy(sample.query, t('metrics.query'))"
                />
              </template>
            </v-list-item>
          </v-list>
        </v-card>
      </v-col>
    </v-row>

    <v-card>
      <v-card-title class="d-flex align-center flex-wrap ga-2">
        <span class="text-subtitle-1">{{ t('metrics.previewTitle') }}</span>
        <v-chip v-if="metricCount" size="small" variant="tonal" class="numeric">
          {{ tn('metrics.series', metricCount) }}
        </v-chip>
        <v-spacer />
        <v-text-field
          v-if="ui.config?.metricsProtected"
          v-model="token"
          :label="t('metrics.token')"
          type="password"
          density="compact"
          style="max-width: 220px"
        />
        <v-btn variant="text" :loading="loading" prepend-icon="mdi-refresh" @click="loadPreview">
          {{ t('metrics.reload') }}
        </v-btn>
      </v-card-title>
      <v-divider />
      <v-card-text>
        <v-alert v-if="error" type="error" variant="tonal" :text="error" class="mb-3" />
        <pre class="terminal-output bg-surface-variant" style="max-height: 28rem">{{ preview || t('common.noData') }}</pre>
      </v-card-text>
    </v-card>
  </div>
</template>
