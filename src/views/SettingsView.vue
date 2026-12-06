<script setup>
import { computed, onMounted, ref } from 'vue'
import { useUiStore } from '@/stores/ui.js'
import { useClusterStore } from '@/stores/cluster.js'
import api from '@/services/api.js'
import { formatDateTime } from '@/services/format.js'
import { t } from '@/services/i18n.js'

const ui = useUiStore()
const cluster = useClusterStore()
const health = ref(null)
const checking = ref(false)

const RANGE_CODES = ['1h', '6h', '24h', '7d', '30d', '1y']
const REFRESH_OPTIONS = [5, 10, 30, 60, 120]

const ranges = computed(() => RANGE_CODES.map((value) => ({ value, title: t(`range.options.${value}`) })))

const refreshOptions = computed(() =>
  REFRESH_OPTIONS.map((value) => ({ value, title: t('settings.everySeconds', { n: value }) }))
)

const viewOptions = computed(() => [
  { value: 'grid', title: t('settings.viewGrid') },
  { value: 'list', title: t('settings.viewList') }
])

const localeOptions = computed(() =>
  ui.availableLocales.map((item) => ({ value: item.code, title: item.name }))
)

const authLabel = computed(
  () =>
    ({
      token: t('settings.authToken'),
      password: t('settings.authPassword'),
      none: t('settings.authNone')
    })[ui.config?.authMode] ?? '—'
)

const consoleMeta = computed(() => {
  if (ui.demo) return { color: 'warning', label: t('settings.consoleDemo') }
  if (ui.consoleEmbedded) return { color: 'success', label: t('settings.consoleAvailable') }
  return { color: 'grey', label: t('settings.consoleNativeOnly') }
})

const proxmoxVersion = computed(() => {
  const info = cluster.summary?.cluster
  if (!info?.version) return '—'
  return info.release ? `${info.version} (${info.release})` : info.version
})

async function checkHealth() {
  checking.value = true
  try {
    health.value = await api.health()
  } catch (error) {
    ui.notifyError(error)
  } finally {
    checking.value = false
  }
}

const installPrompt = ref(null)

const installApp = async () => {
  if (!installPrompt.value) return
  installPrompt.value.prompt()
  installPrompt.value = null
}

onMounted(() => {
  checkHealth()
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    installPrompt.value = event
  })
})
</script>

<template>
  <div class="d-flex flex-column ga-4">
    <div>
      <h1 class="text-h5 text-md-h4 font-weight-bold">{{ t('settings.title') }}</h1>
      <p class="text-caption text-medium-emphasis mb-0">{{ t('settings.subtitle') }}</p>
    </div>

    <v-row dense>
      <v-col cols="12" md="6">
        <v-card class="h-100">
          <v-card-title class="text-subtitle-1">{{ t('settings.appearance') }}</v-card-title>
          <v-divider />
          <v-card-text class="d-flex flex-column ga-4">
            <v-btn-toggle
              :model-value="ui.theme"
              mandatory
              divided
              variant="outlined"
              rounded="lg"
              @update:model-value="ui.setTheme"
            >
              <v-btn value="light" prepend-icon="mdi-weather-sunny">
                {{ t('settings.themeLight') }}
              </v-btn>
              <v-btn value="dark" prepend-icon="mdi-weather-night">
                {{ t('settings.themeDark') }}
              </v-btn>
            </v-btn-toggle>

            <v-switch
              :model-value="ui.followSystemTheme"
              color="primary"
              hide-details
              :label="t('settings.followSystem')"
              @update:model-value="ui.setFollowSystemTheme"
            />

            <!-- Selector de idioma -->
            <v-select
              :model-value="ui.locale"
              :items="localeOptions"
              :label="t('settings.language')"
              prepend-inner-icon="mdi-translate"
              :hint="t('settings.languageHint')"
              persistent-hint
              @update:model-value="ui.setLocale"
            />

            <v-select
              :model-value="ui.guestView"
              :items="viewOptions"
              :label="t('settings.defaultView')"
              @update:model-value="ui.setGuestView"
            />

            <v-btn
              v-if="installPrompt"
              color="primary"
              variant="tonal"
              prepend-icon="mdi-cellphone-arrow-down"
              @click="installApp"
            >
              {{ t('settings.install') }}
            </v-btn>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card class="h-100">
          <v-card-title class="text-subtitle-1">{{ t('settings.refreshTitle') }}</v-card-title>
          <v-divider />
          <v-card-text class="d-flex flex-column ga-4">
            <v-switch
              :model-value="ui.autoRefresh"
              color="primary"
              hide-details
              :label="t('settings.autoRefresh')"
              @update:model-value="(value) => ui.setRefresh({ enabled: value })"
            />

            <v-select
              :model-value="ui.refreshSeconds"
              :items="refreshOptions"
              :label="t('settings.interval')"
              :disabled="!ui.autoRefresh"
              @update:model-value="(value) => ui.setRefresh({ seconds: value })"
            />

            <v-select
              :model-value="ui.defaultRange"
              :items="ranges"
              :label="t('settings.defaultRange')"
              @update:model-value="ui.setDefaultRange"
            />

            <p class="text-caption text-medium-emphasis mb-0">{{ t('settings.refreshHint') }}</p>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-card>
      <v-card-title class="d-flex align-center ga-2">
        <span class="text-subtitle-1">{{ t('settings.connection') }}</span>
        <v-spacer />
        <v-btn
          size="small"
          variant="text"
          :loading="checking"
          prepend-icon="mdi-heart-pulse"
          @click="checkHealth"
        >
          {{ t('settings.check') }}
        </v-btn>
      </v-card-title>
      <v-divider />
      <v-table density="comfortable">
        <tbody>
          <tr>
            <td class="text-medium-emphasis">{{ t('settings.mode') }}</td>
            <td>
              <v-chip size="small" :color="ui.demo ? 'warning' : 'success'" variant="tonal">
                {{ ui.demo ? t('settings.modeDemo') : t('settings.modeLive') }}
              </v-chip>
            </td>
          </tr>
          <tr>
            <td class="text-medium-emphasis">{{ t('settings.server') }}</td>
            <td class="numeric">{{ ui.config?.proxmoxHost ?? '—' }}</td>
          </tr>
          <tr>
            <td class="text-medium-emphasis">{{ t('settings.proxmoxVersion') }}</td>
            <td class="numeric">{{ proxmoxVersion }}</td>
          </tr>
          <tr>
            <td class="text-medium-emphasis">{{ t('settings.auth') }}</td>
            <td>{{ authLabel }}</td>
          </tr>
          <tr>
            <td class="text-medium-emphasis">{{ t('settings.embeddedConsole') }}</td>
            <td>
              <v-chip size="small" :color="consoleMeta.color" variant="tonal">
                {{ consoleMeta.label }}
              </v-chip>
            </td>
          </tr>
          <tr>
            <td class="text-medium-emphasis">{{ t('settings.state') }}</td>
            <td>
              <v-chip size="small" :color="health?.status === 'ok' ? 'success' : 'error'" variant="tonal">
                {{ health?.status ?? t('settings.notChecked') }}
                <template v-if="health?.latencyMs"> · {{ health.latencyMs }} ms</template>
              </v-chip>
              <div v-if="health?.proxmox?.error" class="text-caption text-error mt-1">
                {{ health.proxmox.error }}
              </div>
            </td>
          </tr>
          <tr>
            <td class="text-medium-emphasis">{{ t('settings.thresholds') }}</td>
            <td class="numeric">{{ t('settings.thresholdsValue', ui.thresholds) }}</td>
          </tr>
          <tr>
            <td class="text-medium-emphasis">{{ t('settings.lastRead') }}</td>
            <td class="numeric">
              {{ cluster.lastUpdated ? formatDateTime(cluster.lastUpdated) : '—' }}
            </td>
          </tr>
        </tbody>
      </v-table>
      <v-card-text class="text-caption text-medium-emphasis">
        {{ t('settings.envHint', { file: '.env', doc: 'INSTALLATION.md' }) }}
      </v-card-text>
    </v-card>
  </div>
</template>
