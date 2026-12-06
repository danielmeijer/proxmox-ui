<script setup>
import { computed, ref, watch } from 'vue'
import { useScriptsStore } from '@/stores/scripts.js'
import { useUiStore } from '@/stores/ui.js'
import api from '@/services/api.js'
import { formatDateTime, formatDuration } from '@/services/format.js'
import { t } from '@/services/i18n.js'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'

const props = defineProps({
  guest: { type: Object, required: true },
  embedded: { type: Boolean, default: false }
})

const scripts = useScriptsStore()
const ui = useUiStore()

const available = ref([])
const history = ref([])
const loading = ref(false)
const activeRun = ref(null)
const confirmDialog = ref(null)
const pendingScript = ref(null)

const guestRef = computed(() => ({
  node: props.guest.node,
  type: props.guest.type,
  vmid: props.guest.vmid
}))

const transportLabel = (transport) =>
  transport === 'ssh' ? t('scripts.transports.ssh') : t('scripts.transports.agent')

async function load() {
  loading.value = true
  try {
    const [list, runs] = await Promise.all([
      api.guest(guestRef.value).then((detail) => detail.scripts ?? []),
      api.guestRuns(guestRef.value)
    ])
    available.value = list
    history.value = runs
  } catch (error) {
    ui.notifyError(error)
  } finally {
    loading.value = false
  }
}

watch(() => props.guest?.vmid, load, { immediate: true })

const isRunning = (script) => scripts.isRunning(script.id, props.guest.vmid)

async function execute(script) {
  if (script.confirm) {
    pendingScript.value = script
    const accepted = await confirmDialog.value.confirm()
    if (!accepted) return
  }

  try {
    const run = await scripts.run(guestRef.value, script.id)
    activeRun.value = run
    history.value = [run, ...history.value].slice(0, 25)
    if (run.status === 'success') ui.notify(t('scripts.finishedOk', { name: script.name }), 'success')
    else ui.notify(t('scripts.finishedError', { name: script.name }), 'error', 6000)
  } catch (error) {
    ui.notifyError(error)
  }
}
</script>

<template>
  <v-card :variant="embedded ? 'flat' : 'elevated'">
    <v-card-title class="d-flex align-center ga-2">
      <v-icon icon="mdi-script-text-play" />
      {{ t('scripts.title') }}
      <v-spacer />
      <v-btn size="small" variant="text" to="/scripts" prepend-icon="mdi-cog-outline">
        {{ t('scripts.configure') }}
      </v-btn>
    </v-card-title>

    <v-divider />

    <v-alert
      v-if="!ui.scriptsEnabled"
      type="warning"
      variant="tonal"
      class="ma-4"
      :text="t('scripts.disabledServer')"
    />

    <v-alert
      v-else-if="!guest.running"
      type="info"
      variant="tonal"
      class="ma-4"
      :text="t('scripts.guestStopped', { name: guest.name })"
    />

    <v-skeleton-loader v-if="loading" type="list-item-two-line@2" />

    <v-list v-else-if="available.length" density="comfortable" lines="two">
      <v-list-item v-for="script in available" :key="script.id">
        <template #prepend>
          <v-avatar variant="tonal" color="primary" size="38" rounded="lg">
            <v-icon :icon="script.icon" size="small" />
          </v-avatar>
        </template>

        <v-list-item-title class="font-weight-medium">{{ script.name }}</v-list-item-title>
        <v-list-item-subtitle>
          {{ script.description || script.command.split('\n')[0] }}
        </v-list-item-subtitle>

        <template #append>
          <div class="d-flex align-center ga-2">
            <v-chip size="x-small" variant="outlined" class="d-none d-sm-flex">
              {{ transportLabel(script.transport) }}
            </v-chip>
            <v-btn
              color="primary"
              size="small"
              variant="flat"
              prepend-icon="mdi-play"
              :loading="isRunning(script)"
              :disabled="!guest.running || !ui.scriptsEnabled"
              @click="execute(script)"
            >
              {{ t('common.run') }}
            </v-btn>
          </div>
        </template>
      </v-list-item>
    </v-list>

    <v-card-text v-else class="text-medium-emphasis text-body-2">
      {{ t('scripts.noneForGuest') }}
    </v-card-text>

    <template v-if="activeRun">
      <v-divider />
      <v-card-text>
        <div class="d-flex align-center ga-2 mb-2 flex-wrap">
          <v-chip
            :color="activeRun.status === 'success' ? 'success' : 'error'"
            size="small"
            variant="tonal"
            :prepend-icon="activeRun.status === 'success' ? 'mdi-check' : 'mdi-alert'"
          >
            {{ activeRun.scriptName }}
          </v-chip>
          <span class="text-caption text-medium-emphasis numeric">
            {{ t('scripts.history.exitCode', { code: activeRun.exitCode ?? '—' }) }} ·
            {{ formatDuration(activeRun.durationMs) }} · {{ formatDateTime(activeRun.startedAt) }}
          </span>
          <v-spacer />
          <v-btn
            size="x-small"
            variant="text"
            icon="mdi-close"
            :aria-label="t('scripts.history.hideOutput')"
            @click="activeRun = null"
          />
        </div>

        <pre v-if="activeRun.stdout" class="terminal-output bg-surface-variant">{{ activeRun.stdout }}</pre>
        <pre
          v-if="activeRun.stderr"
          class="terminal-output bg-surface-variant text-error mt-2"
        >{{ activeRun.stderr }}</pre>
        <v-alert v-if="activeRun.error" type="error" variant="tonal" density="compact" class="mt-2">
          {{ activeRun.error }}
        </v-alert>
      </v-card-text>
    </template>

    <template v-if="history.length">
      <v-divider />
      <v-expansion-panels variant="accordion" flat>
        <v-expansion-panel :title="t('scripts.history.title')">
          <template #text>
            <v-table density="compact">
              <thead>
                <tr>
                  <th>{{ t('scripts.history.script') }}</th>
                  <th>{{ t('scripts.history.when') }}</th>
                  <th>{{ t('scripts.history.duration') }}</th>
                  <th class="text-right">{{ t('scripts.history.result') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="run in history" :key="run.id" class="clickable" @click="activeRun = run">
                  <td>{{ run.scriptName }}</td>
                  <td class="numeric text-caption">{{ formatDateTime(run.startedAt) }}</td>
                  <td class="numeric text-caption">{{ formatDuration(run.durationMs) }}</td>
                  <td class="text-right">
                    <v-chip
                      size="x-small"
                      variant="tonal"
                      :color="run.status === 'success' ? 'success' : 'error'"
                    >
                      {{ run.status === 'success' ? t('scripts.history.ok') : t('scripts.history.error') }}
                    </v-chip>
                  </td>
                </tr>
              </tbody>
            </v-table>
          </template>
        </v-expansion-panel>
      </v-expansion-panels>
    </template>

    <ConfirmDialog
      ref="confirmDialog"
      :title="t('scripts.confirmRunTitle')"
      :confirm-text="t('common.run')"
      color="warning"
      icon="mdi-script-text-play"
      :message="
        t('scripts.confirmRunBody', {
          script: pendingScript?.name,
          name: guest.name,
          vmid: guest.vmid
        })
      "
    />
  </v-card>
</template>
