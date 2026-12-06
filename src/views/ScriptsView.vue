<script setup>
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useScriptsStore } from '@/stores/scripts.js'
import { useClusterStore } from '@/stores/cluster.js'
import { useUiStore } from '@/stores/ui.js'
import { formatDateTime, formatDuration } from '@/services/format.js'
import { t } from '@/services/i18n.js'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import BulkRunDialog from '@/components/guest/BulkRunDialog.vue'

const scripts = useScriptsStore()
const cluster = useClusterStore()
const ui = useUiStore()
const { items, runs, loading } = storeToRefs(scripts)

const editor = ref(false)
const saving = ref(false)
const deleteDialog = ref(null)
const scriptToDelete = ref(null)
const detailRun = ref(null)
const bulkOpen = ref(false)
const bulkScript = ref(null)

const blank = () => ({
  id: null,
  name: '',
  description: '',
  icon: 'mdi-console-line',
  command: '',
  interpreter: 'bash',
  transport: ui.config?.transports?.[0] ?? 'agent',
  confirm: false,
  timeoutMs: 60000,
  targets: { mode: 'all', tags: [], vmids: [] }
})

const draft = ref(blank())

const interpreters = computed(
  () =>
    ui.config?.interpreters?.map((item) => ({
      value: item.id,
      title: `${item.label} (${item.family})`
    })) ?? [{ value: 'bash', title: 'Bash (linux)' }]
)

const transports = computed(() => [
  { value: 'agent', title: t('scripts.transports.agentLong') },
  { value: 'ssh', title: t('scripts.transports.sshLong') }
])

const targetModes = computed(() => [
  { value: 'all', title: t('scripts.targets.all') },
  { value: 'tags', title: t('scripts.targets.tags') },
  { value: 'vmids', title: t('scripts.targets.vmids') }
])

const ICONS = [
  'mdi-console-line',
  'mdi-restart',
  'mdi-package-down',
  'mdi-harddisk',
  'mdi-memory',
  'mdi-clock-outline',
  'mdi-broom',
  'mdi-shield-check',
  'mdi-database-refresh',
  'mdi-file-document-outline'
]

const timeoutSeconds = computed({
  get: () => Math.round(draft.value.timeoutMs / 1000),
  set: (value) => {
    draft.value.timeoutMs = Math.max(1, Number(value) || 60) * 1000
  }
})

const openNew = () => {
  draft.value = blank()
  editor.value = true
}

const openEdit = (script) => {
  draft.value = JSON.parse(JSON.stringify(script))
  editor.value = true
}

const duplicate = (script) => {
  draft.value = {
    ...JSON.parse(JSON.stringify(script)),
    id: null,
    name: `${script.name} (${t('common.duplicate').toLowerCase()})`
  }
  editor.value = true
}

const openBulk = (script) => {
  bulkScript.value = script
  bulkOpen.value = true
}

async function save() {
  saving.value = true
  try {
    await scripts.save(draft.value)
    ui.notify(t('scripts.saved'), 'success')
    editor.value = false
  } catch (error) {
    ui.notifyError(error)
  } finally {
    saving.value = false
  }
}

async function confirmDelete(script) {
  scriptToDelete.value = script
  const accepted = await deleteDialog.value.confirm()
  if (!accepted) return
  try {
    await scripts.remove(script.id)
    ui.notify(t('scripts.deleted'), 'success')
  } catch (error) {
    ui.notifyError(error)
  }
}

const vmidsText = computed({
  get: () => draft.value.targets.vmids.join(', '),
  set: (value) => {
    draft.value.targets.vmids = String(value)
      .split(/[,\s]+/)
      .map(Number)
      .filter(Number.isInteger)
  }
})

const targetSummary = (script) => {
  if (script.targets.mode === 'all') return t('scripts.targets.allShort')
  if (script.targets.mode === 'tags') {
    return t('scripts.targets.tagsShort', { list: script.targets.tags.join(', ') || '—' })
  }
  return t('scripts.targets.vmidsShort', { list: script.targets.vmids.join(', ') || '—' })
}

onMounted(async () => {
  await scripts.load()
  await scripts.loadRuns({ limit: 30 })
  if (!cluster.guests.length) cluster.refresh({ silent: true }).catch(() => {})
})
</script>

<template>
  <div class="d-flex flex-column ga-4">
    <div class="d-flex align-center flex-wrap ga-2">
      <div>
        <h1 class="text-h5 text-md-h4 font-weight-bold">{{ t('scripts.title') }}</h1>
        <p class="text-caption text-medium-emphasis mb-0">{{ t('scripts.subtitle') }}</p>
      </div>
      <v-spacer />
      <v-btn
        v-if="ui.scriptsEnabled && items.length"
        variant="tonal"
        color="primary"
        prepend-icon="mdi-script-text-play-outline"
        @click="openBulk(null)"
      >
        {{ t('bulk.open') }}
      </v-btn>
      <v-btn color="primary" variant="flat" prepend-icon="mdi-plus" @click="openNew">
        {{ t('scripts.new') }}
      </v-btn>
    </div>

    <v-alert
      v-if="!ui.scriptsEnabled"
      type="warning"
      variant="tonal"
      :title="t('scripts.disabledTitle')"
      :text="t('scripts.disabledText')"
    />

    <v-alert
      v-if="ui.demo"
      type="info"
      variant="tonal"
      icon="mdi-flask-outline"
      :text="t('scripts.demoNotice')"
    />

    <v-skeleton-loader v-if="loading && !items.length" type="list-item-two-line@4" />

    <v-row v-else dense>
      <v-col v-for="script in items" :key="script.id" cols="12" md="6">
        <v-card class="h-100 d-flex flex-column">
          <v-card-item>
            <template #prepend>
              <v-avatar color="primary" variant="tonal" rounded="lg">
                <v-icon :icon="script.icon" />
              </v-avatar>
            </template>
            <v-card-title class="text-body-1 font-weight-bold">{{ script.name }}</v-card-title>
            <v-card-subtitle>{{ script.description || t('scripts.noDescription') }}</v-card-subtitle>
          </v-card-item>

          <v-card-text class="flex-grow-1">
            <pre class="terminal-output bg-surface-variant mb-3" style="max-height: 8rem">{{ script.command }}</pre>
            <div class="d-flex flex-wrap ga-1">
              <v-chip size="x-small" variant="outlined" prepend-icon="mdi-transit-connection-variant">
                {{ script.transport === 'ssh' ? t('scripts.transports.ssh') : t('scripts.transports.agent') }}
              </v-chip>
              <v-chip size="x-small" variant="outlined" prepend-icon="mdi-code-braces">
                {{ script.interpreter }}
              </v-chip>
              <v-chip size="x-small" variant="outlined" prepend-icon="mdi-timer-outline">
                {{ Math.round(script.timeoutMs / 1000) }} s
              </v-chip>
              <v-chip
                v-if="script.confirm"
                size="x-small"
                color="warning"
                variant="tonal"
                prepend-icon="mdi-alert"
              >
                {{ t('scripts.targets.confirmChip') }}
              </v-chip>
              <v-chip size="x-small" variant="outlined" prepend-icon="mdi-target">
                {{ targetSummary(script) }}
              </v-chip>
            </div>
          </v-card-text>

          <v-divider />
          <v-card-actions>
            <v-btn
              v-if="ui.scriptsEnabled"
              size="small"
              variant="text"
              color="primary"
              prepend-icon="mdi-play-box-multiple"
              @click="openBulk(script)"
            >
              {{ t('bulk.openShort') }}
            </v-btn>
            <v-spacer />
            <v-btn
              size="small"
              variant="text"
              icon="mdi-pencil"
              :aria-label="t('common.edit')"
              @click="openEdit(script)"
            />
            <v-btn
              size="small"
              variant="text"
              icon="mdi-content-copy"
              :aria-label="t('common.duplicate')"
              @click="duplicate(script)"
            />
            <v-btn
              size="small"
              variant="text"
              color="error"
              icon="mdi-delete"
              :aria-label="t('common.delete')"
              @click="confirmDelete(script)"
            />
          </v-card-actions>
        </v-card>
      </v-col>

      <v-col v-if="!items.length" cols="12">
        <v-alert
          type="info"
          variant="tonal"
          :title="t('scripts.emptyTitle')"
          :text="t('scripts.emptyText')"
        />
      </v-col>
    </v-row>

    <v-card v-if="runs.length">
      <v-card-title class="text-subtitle-1">{{ t('scripts.history.latest') }}</v-card-title>
      <v-divider />
      <v-table density="comfortable" hover>
        <thead>
          <tr>
            <th>{{ t('scripts.history.script') }}</th>
            <th>{{ t('scripts.history.machine') }}</th>
            <th class="d-none d-sm-table-cell">{{ t('scripts.history.when') }}</th>
            <th class="d-none d-md-table-cell">{{ t('scripts.history.duration') }}</th>
            <th class="text-right">{{ t('scripts.history.result') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="run in runs" :key="run.id" class="clickable" @click="detailRun = run">
            <td class="font-weight-medium">{{ run.scriptName }}</td>
            <td class="numeric">{{ run.guestName }} ({{ run.vmid }})</td>
            <td class="d-none d-sm-table-cell numeric text-caption">{{ formatDateTime(run.startedAt) }}</td>
            <td class="d-none d-md-table-cell numeric text-caption">{{ formatDuration(run.durationMs) }}</td>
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
    </v-card>

    <!-- Editor de script -->
    <v-dialog v-model="editor" max-width="760" scrollable>
      <v-card>
        <v-card-title>{{ draft.id ? t('scripts.edit') : t('scripts.new') }}</v-card-title>
        <v-divider />
        <v-card-text class="d-flex flex-column ga-4">
          <v-row dense>
            <v-col cols="12" sm="8">
              <v-text-field v-model="draft.name" :label="t('scripts.fields.name')" autofocus />
            </v-col>
            <v-col cols="12" sm="4">
              <v-select v-model="draft.icon" :items="ICONS" :label="t('scripts.fields.icon')">
                <template #selection="{ item }">
                  <v-icon :icon="item.value" class="me-2" />{{ item.value.replace('mdi-', '') }}
                </template>
                <template #item="{ item, props: itemProps }">
                  <v-list-item
                    v-bind="itemProps"
                    :prepend-icon="item.value"
                    :title="item.value.replace('mdi-', '')"
                  />
                </template>
              </v-select>
            </v-col>
          </v-row>

          <v-text-field v-model="draft.description" :label="t('scripts.fields.description')" />

          <v-textarea
            v-model="draft.command"
            :label="t('scripts.fields.command')"
            rows="7"
            auto-grow
            class="terminal-output"
            :hint="t('scripts.fields.commandHint')"
            persistent-hint
          />

          <v-row dense>
            <v-col cols="12" sm="6">
              <v-select
                v-model="draft.interpreter"
                :items="interpreters"
                :label="t('scripts.fields.interpreter')"
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-select
                v-model="draft.transport"
                :items="transports"
                :label="t('scripts.fields.transport')"
              />
            </v-col>
            <v-col cols="6">
              <v-text-field
                v-model.number="timeoutSeconds"
                type="number"
                :label="t('scripts.fields.timeout')"
              />
            </v-col>
            <v-col cols="6" class="d-flex align-center">
              <v-switch
                v-model="draft.confirm"
                color="warning"
                :label="t('scripts.fields.confirm')"
                hide-details
              />
            </v-col>
          </v-row>

          <v-divider />

          <v-select
            v-model="draft.targets.mode"
            :items="targetModes"
            :label="t('scripts.fields.targets')"
          />
          <v-combobox
            v-if="draft.targets.mode === 'tags'"
            v-model="draft.targets.tags"
            :items="cluster.availableTags"
            :label="t('scripts.fields.tags')"
            multiple
            chips
            closable-chips
          />
          <v-text-field
            v-if="draft.targets.mode === 'vmids'"
            v-model="vmidsText"
            :label="t('scripts.fields.vmids')"
            placeholder="100, 101, 105"
          />

          <v-alert
            v-if="draft.transport === 'agent'"
            type="info"
            variant="tonal"
            density="compact"
            :text="t('scripts.transports.agentHint')"
          />
          <v-alert
            v-else
            type="info"
            variant="tonal"
            density="compact"
            :text="t('scripts.transports.sshHint')"
          />
        </v-card-text>
        <v-divider />
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="editor = false">{{ t('common.cancel') }}</v-btn>
          <v-btn color="primary" variant="flat" :loading="saving" @click="save">
            {{ t('common.save') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Salida de una ejecución del historial -->
    <v-dialog
      :model-value="Boolean(detailRun)"
      max-width="800"
      scrollable
      @update:model-value="detailRun = null"
    >
      <v-card v-if="detailRun">
        <v-card-title class="d-flex align-center ga-2">
          <v-icon
            :icon="detailRun.status === 'success' ? 'mdi-check-circle' : 'mdi-alert-circle'"
            :color="detailRun.status === 'success' ? 'success' : 'error'"
          />
          {{ detailRun.scriptName }}
        </v-card-title>
        <v-card-subtitle class="numeric">
          {{ detailRun.guestName }} ({{ detailRun.vmid }}) · {{ formatDateTime(detailRun.startedAt) }} ·
          {{ t('scripts.history.exitCode', { code: detailRun.exitCode ?? '—' }) }}
        </v-card-subtitle>
        <v-divider class="mt-2" />
        <v-card-text>
          <pre v-if="detailRun.stdout" class="terminal-output bg-surface-variant">{{ detailRun.stdout }}</pre>
          <pre
            v-if="detailRun.stderr"
            class="terminal-output bg-surface-variant text-error mt-2"
          >{{ detailRun.stderr }}</pre>
          <v-alert v-if="detailRun.error" type="error" variant="tonal" class="mt-2">
            {{ detailRun.error }}
          </v-alert>
          <p
            v-if="!detailRun.stdout && !detailRun.stderr && !detailRun.error"
            class="text-medium-emphasis mb-0"
          >
            {{ t('scripts.history.noOutput') }}
          </p>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="detailRun = null">{{ t('common.close') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <ConfirmDialog
      ref="deleteDialog"
      :title="t('scripts.deleteTitle')"
      :confirm-text="t('common.delete')"
      color="error"
      icon="mdi-delete-outline"
      :message="t('scripts.deleteBody', { name: scriptToDelete?.name })"
    />

    <BulkRunDialog v-model="bulkOpen" :script="bulkScript" />
  </div>
</template>
