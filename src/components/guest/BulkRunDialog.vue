<script setup>
import { computed, ref, watch } from 'vue'
import { useClusterStore } from '@/stores/cluster.js'
import { useScriptsStore } from '@/stores/scripts.js'
import { useUiStore } from '@/stores/ui.js'
import api from '@/services/api.js'
import { formatDuration, statusMeta } from '@/services/format.js'
import { t, tn } from '@/services/i18n.js'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import OsChip from '@/components/guest/OsChip.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  // Si llega un script, el paso de seleccion de script se da por hecho.
  script: { type: [Object, null], default: null }
})

const emit = defineEmits(['update:modelValue'])

const cluster = useClusterStore()
const scripts = useScriptsStore()
const ui = useUiStore()

const scriptId = ref(null)
const selection = ref([])
const filter = ref('')
const onlyRunning = ref(true)
const running = ref(false)
const result = ref(null)
const detailRun = ref(null)
const confirmDialog = ref(null)

const close = () => emit('update:modelValue', false)

const chosenScript = computed(() => props.script ?? scripts.byId(scriptId.value))

const scriptOptions = computed(() =>
  scripts.items.map((item) => ({ value: item.id, title: item.name, subtitle: item.description }))
)

/**
 * Maquinas candidatas. Se respeta el ambito del script (todas, por etiquetas o
 * por VMID) pero no se oculta nada: solo se ordenan primero las aplicables.
 */
const candidates = computed(() => {
  const script = chosenScript.value
  const needle = filter.value.trim().toLowerCase()

  return cluster.guests
    .filter((guest) => !guest.template)
    .filter((guest) => (onlyRunning.value ? guest.running : true))
    .filter((guest) =>
      needle ? `${guest.name} ${guest.vmid} ${guest.tags.join(' ')}`.toLowerCase().includes(needle) : true
    )
    .map((guest) => ({ ...guest, inScope: inScope(guest, script) }))
    .sort((a, b) => Number(b.inScope) - Number(a.inScope) || a.vmid - b.vmid)
})

function inScope(guest, script) {
  if (!script) return true
  if (script.targets.mode === 'all') return true
  if (script.targets.mode === 'vmids') return script.targets.vmids.includes(guest.vmid)
  return script.targets.tags.some((tag) => guest.tags.includes(tag))
}

const key = (guest) => `${guest.node}/${guest.type}/${guest.vmid}`

const selectableKeys = computed(() =>
  candidates.value.filter((guest) => guest.running).map((guest) => key(guest))
)

const allSelected = computed(
  () => selectableKeys.value.length > 0 && selectableKeys.value.every((item) => selection.value.includes(item))
)

const toggleAll = () => {
  selection.value = allSelected.value ? [] : [...selectableKeys.value]
}

const selectedGuests = computed(() =>
  cluster.guests.filter((guest) => selection.value.includes(key(guest)))
)

const canRun = computed(() => Boolean(chosenScript.value) && selection.value.length > 0 && !running.value)

const resultByKey = computed(() => {
  const map = new Map()
  for (const run of result.value?.runs ?? []) map.set(`${run.node}/${run.type}/${run.vmid}`, run)
  return map
})

async function run() {
  if (!canRun.value) return

  if (chosenScript.value.confirm || selection.value.length > 1) {
    const accepted = await confirmDialog.value.confirm()
    if (!accepted) return
  }

  running.value = true
  result.value = null
  try {
    const targets = selectedGuests.value.map((guest) => ({
      node: guest.node,
      type: guest.type,
      vmid: guest.vmid
    }))
    result.value = await api.runScriptBatch(chosenScript.value.id, targets)
    await scripts.loadRuns({ limit: 30 })

    if (result.value.failed === 0) {
      ui.notify(t('bulk.allOk', { n: result.value.total }), 'success')
    } else {
      ui.notify(
        t('bulk.someFailed', { failed: result.value.failed, total: result.value.total }),
        'error',
        7000
      )
    }
  } catch (error) {
    ui.notifyError(error)
  } finally {
    running.value = false
  }
}

const reset = () => {
  result.value = null
  detailRun.value = null
}

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    reset()
    selection.value = []
    filter.value = ''
    if (!props.script && !scriptId.value) scriptId.value = scripts.items[0]?.id ?? null
    if (!scripts.items.length) scripts.load()
    if (!cluster.guests.length) cluster.refresh({ silent: true }).catch(() => {})
  }
)
</script>

<template>
  <v-dialog :model-value="modelValue" max-width="920" scrollable @update:model-value="(v) => !v && close()">
    <v-card>
      <v-toolbar density="comfortable" color="surface-variant">
        <v-icon icon="mdi-script-text-play-outline" class="ms-4" />
        <v-toolbar-title class="text-body-1">{{ t('bulk.title') }}</v-toolbar-title>
        <v-btn icon :aria-label="t('common.close')" @click="close">
          <v-icon icon="mdi-close" />
        </v-btn>
      </v-toolbar>

      <v-card-text class="pa-4 d-flex flex-column ga-4">
        <v-alert
          v-if="ui.demo"
          type="info"
          variant="tonal"
          density="compact"
          :text="t('scripts.demoNotice')"
        />

        <!-- Paso 1: que script se ejecuta -->
        <div>
          <h3 class="text-subtitle-2 mb-2">{{ t('bulk.step1') }}</h3>
          <v-card v-if="script" variant="tonal" class="pa-3 d-flex align-center ga-3">
            <v-avatar color="primary" variant="tonal" rounded="lg" size="38">
              <v-icon :icon="script.icon" size="small" />
            </v-avatar>
            <div class="flex-grow-1">
              <div class="font-weight-medium">{{ script.name }}</div>
              <div class="text-caption text-medium-emphasis">
                {{ script.description || script.command.split('\n')[0] }}
              </div>
            </div>
            <v-chip size="x-small" variant="outlined">
              {{ script.transport === 'ssh' ? t('scripts.transports.ssh') : t('scripts.transports.agent') }}
            </v-chip>
          </v-card>

          <v-select
            v-else
            v-model="scriptId"
            :items="scriptOptions"
            :label="t('bulk.selectScript')"
            :disabled="running"
          >
            <template #item="{ item, props: itemProps }">
              <v-list-item v-bind="itemProps" :subtitle="item.raw.subtitle" />
            </template>
          </v-select>
        </div>

        <v-divider />

        <!-- Paso 2: en que maquinas -->
        <div>
          <div class="d-flex align-center flex-wrap ga-2 mb-2">
            <h3 class="text-subtitle-2">{{ t('bulk.step2') }}</h3>
            <v-chip v-if="selection.length" size="x-small" color="primary" variant="tonal">
              {{ tn('bulk.selected', selection.length) }}
            </v-chip>
            <v-spacer />
            <v-btn
              size="small"
              variant="text"
              :prepend-icon="allSelected ? 'mdi-checkbox-blank-outline' : 'mdi-checkbox-marked-outline'"
              :disabled="running || !selectableKeys.length"
              @click="toggleAll"
            >
              {{ allSelected ? t('bulk.clearSelection') : t('bulk.selectAll') }}
            </v-btn>
          </div>

          <div class="d-flex flex-wrap ga-3 mb-3">
            <v-text-field
              v-model="filter"
              :placeholder="t('bulk.filterPlaceholder')"
              prepend-inner-icon="mdi-magnify"
              density="compact"
              clearable
              style="min-width: 220px; flex: 1 1 240px"
              :disabled="running"
            />
            <v-switch
              v-model="onlyRunning"
              color="primary"
              hide-details
              density="compact"
              :label="t('bulk.onlyRunning')"
              :disabled="running"
            />
          </div>

          <v-alert
            v-if="!candidates.length"
            type="info"
            variant="tonal"
            density="compact"
            :text="t('bulk.noCandidates')"
          />

          <v-list v-else density="compact" class="border rounded-lg" max-height="320" style="overflow-y: auto">
            <v-list-item
              v-for="guest in candidates"
              :key="key(guest)"
              :disabled="!guest.running || running"
              @click="
                guest.running && !running
                  ? (selection = selection.includes(key(guest))
                      ? selection.filter((item) => item !== key(guest))
                      : [...selection, key(guest)])
                  : null
              "
            >
              <template #prepend>
                <v-checkbox-btn
                  :model-value="selection.includes(key(guest))"
                  :disabled="!guest.running || running"
                  density="compact"
                />
              </template>

              <v-list-item-title class="d-flex align-center ga-2">
                <span class="font-weight-medium">{{ guest.name }}</span>
                <span class="text-caption text-medium-emphasis numeric">
                  {{ guest.vmid }} · {{ guest.node }}
                </span>
                <v-chip v-if="!guest.inScope" size="x-small" variant="text" color="warning">
                  <v-icon icon="mdi-information-outline" size="x-small" />
                  <v-tooltip activator="parent" location="top">
                    {{ t('bulk.notApplicable') }}
                  </v-tooltip>
                </v-chip>
              </v-list-item-title>

              <v-list-item-subtitle class="d-flex align-center ga-2 mt-1">
                <OsChip :os="guest.os" />
                <v-chip
                  size="x-small"
                  variant="tonal"
                  :color="statusMeta(guest.status).color"
                  :prepend-icon="statusMeta(guest.status).icon"
                >
                  {{ statusMeta(guest.status).label }}
                </v-chip>
              </v-list-item-subtitle>

              <template #append>
                <template v-if="resultByKey.get(key(guest))">
                  <v-chip
                    size="x-small"
                    variant="tonal"
                    class="clickable"
                    :color="resultByKey.get(key(guest)).status === 'success' ? 'success' : 'error'"
                    :prepend-icon="
                      resultByKey.get(key(guest)).status === 'success' ? 'mdi-check' : 'mdi-alert'
                    "
                    @click.stop="detailRun = resultByKey.get(key(guest))"
                  >
                    {{ formatDuration(resultByKey.get(key(guest)).durationMs) }}
                  </v-chip>
                </template>
                <v-progress-circular v-else-if="running && selection.includes(key(guest))" indeterminate size="18" width="2" />
              </template>
            </v-list-item>
          </v-list>

          <p v-if="!onlyRunning" class="text-caption text-medium-emphasis mt-2 mb-0">
            {{ t('bulk.stoppedExcluded') }}
          </p>
        </div>

        <!-- Resultados -->
        <v-alert
          v-if="result"
          :type="result.failed ? 'warning' : 'success'"
          variant="tonal"
          :title="t('bulk.results')"
        >
          {{ t('bulk.summary', { ok: result.succeeded, failed: result.failed, total: result.total }) }}
        </v-alert>

        <v-card v-if="detailRun" variant="tonal">
          <v-card-title class="text-subtitle-2 d-flex align-center ga-2">
            <v-icon
              :icon="detailRun.status === 'success' ? 'mdi-check-circle' : 'mdi-alert-circle'"
              :color="detailRun.status === 'success' ? 'success' : 'error'"
            />
            {{ detailRun.guestName }} ({{ detailRun.vmid }})
            <span class="text-caption text-medium-emphasis numeric">
              {{ t('scripts.history.exitCode', { code: detailRun.exitCode ?? '—' }) }}
            </span>
            <v-spacer />
            <v-btn
              size="x-small"
              variant="text"
              icon="mdi-close"
              :aria-label="t('scripts.history.hideOutput')"
              @click="detailRun = null"
            />
          </v-card-title>
          <v-card-text>
            <pre v-if="detailRun.stdout" class="terminal-output bg-surface">{{ detailRun.stdout }}</pre>
            <pre v-if="detailRun.stderr" class="terminal-output bg-surface text-error mt-2">{{ detailRun.stderr }}</pre>
            <v-alert v-if="detailRun.error" type="error" variant="tonal" density="compact" class="mt-2">
              {{ detailRun.error }}
            </v-alert>
            <p
              v-if="!detailRun.stdout && !detailRun.stderr && !detailRun.error"
              class="text-medium-emphasis mb-0"
            >
              {{ t('scripts.history.noOutput') }}
            </p>
          </v-card-text>
        </v-card>
      </v-card-text>

      <v-divider />

      <v-card-actions>
        <span class="text-caption text-medium-emphasis ms-2 d-none d-sm-block">
          {{ t('bulk.concurrency', { n: ui.bulkLimits.concurrency }) }}
        </span>
        <v-spacer />
        <v-btn variant="text" :disabled="running" @click="close">{{ t('common.close') }}</v-btn>
        <v-btn color="primary" variant="flat" :loading="running" :disabled="!canRun" @click="run">
          {{ running ? tn('bulk.running', selection.length) : tn('bulk.runButton', selection.length) }}
        </v-btn>
      </v-card-actions>
    </v-card>

    <ConfirmDialog
      ref="confirmDialog"
      :title="t('bulk.confirmTitle')"
      :confirm-text="t('common.run')"
      color="warning"
      icon="mdi-script-text-play"
      :message="tn('bulk.confirmBody', selection.length, { script: chosenScript?.name })"
    />
  </v-dialog>
</template>
