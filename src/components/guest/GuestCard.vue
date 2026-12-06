<script setup>
import { computed, ref } from 'vue'
import { useDisplay } from 'vuetify'
import { useClusterStore } from '@/stores/cluster.js'
import { useUiStore } from '@/stores/ui.js'
import { formatBytes, formatUptime, severityMeta } from '@/services/format.js'
import { t, tn } from '@/services/i18n.js'
import StatusChip from '@/components/common/StatusChip.vue'
import UsageBar from '@/components/common/UsageBar.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import OsChip from '@/components/guest/OsChip.vue'

const props = defineProps({
  guest: { type: Object, required: true },
  compact: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  selected: { type: Boolean, default: false }
})

const emit = defineEmits(['console', 'scripts', 'update:selected'])

const cluster = useClusterStore()
const ui = useUiStore()
const { smAndDown } = useDisplay()
const confirmDialog = ref(null)
const pendingAction = ref(null)

// En móvil no caben los botones con texto: el de encendido pasa a solo icono.
const compactActions = computed(() => smAndDown.value)

const busy = computed(() => Boolean(cluster.pendingActions[`${props.guest.type}/${props.guest.vmid}`]))
const meta = computed(() => severityMeta(props.guest.severity))

const detailRoute = computed(() => ({
  name: 'guest',
  params: { node: props.guest.node, type: props.guest.type, vmid: props.guest.vmid }
}))

const memoryDetail = computed(
  () => `${formatBytes(props.guest.usage.memory.used)} / ${formatBytes(props.guest.usage.memory.total)}`
)

const diskDetail = computed(() =>
  props.guest.usage.disk.percent === null
    ? t('guest.diskNoData')
    : `${formatBytes(props.guest.usage.disk.used)} / ${formatBytes(props.guest.usage.disk.total)}`
)

const ACTIONS = {
  start: { labelKey: 'power.start', icon: 'mdi-play', color: 'success', confirm: false },
  shutdown: { labelKey: 'power.shutdownAcpi', icon: 'mdi-power', color: 'warning', confirm: true },
  stop: { labelKey: 'power.stop', icon: 'mdi-flash-off', color: 'error', confirm: true },
  reboot: { labelKey: 'power.reboot', icon: 'mdi-restart', color: 'warning', confirm: true },
  suspend: { labelKey: 'power.suspend', icon: 'mdi-pause', color: 'info', confirm: true },
  resume: { labelKey: 'power.resume', icon: 'mdi-play-pause', color: 'success', confirm: false }
}

const actionLabel = (action) => t(ACTIONS[action].labelKey)

const availableActions = computed(() => {
  const status = props.guest.status
  if (status === 'running') return ['shutdown', 'reboot', 'suspend', 'stop']
  if (status === 'paused' || status === 'suspended') return ['resume', 'stop']
  return ['start']
})

/** Acción directa del pie de la tarjeta: encender si está parada, apagar si no. */
const primaryAction = computed(() => {
  const action = props.guest.running ? 'shutdown' : props.guest.status === 'paused' ? 'resume' : 'start'
  return {
    action,
    ...ACTIONS[action],
    label: action === 'shutdown' ? t('power.shutdown') : actionLabel(action)
  }
})

const runAction = async (action) => {
  const descriptor = ACTIONS[action]
  if (descriptor.confirm) {
    pendingAction.value = { action, ...descriptor, label: actionLabel(action) }
    const accepted = await confirmDialog.value.confirm()
    if (!accepted) return
  }
  try {
    await cluster.power(props.guest, action)
    ui.notify(t('power.sentTo', { action: actionLabel(action), name: props.guest.name }), 'success')
  } catch (error) {
    ui.notifyError(error)
  }
}
</script>

<template>
  <v-card
    class="h-100 d-flex flex-column card-hover"
    :border="guest.severity === 'warning' || guest.severity === 'critical' || selected"
    :class="[
      selected ? 'border-primary' : '',
      guest.severity === 'critical' ? 'border-error' : guest.severity === 'warning' ? 'border-warning' : ''
    ]"
  >
    <v-card-item class="pb-2">
      <template #prepend>
        <v-checkbox-btn
          v-if="selectable"
          :model-value="selected"
          :disabled="!guest.running"
          density="compact"
          class="me-1"
          @update:model-value="(value) => emit('update:selected', value)"
        />
        <v-avatar
          v-else
          :color="guest.running ? meta.color : 'surface-variant'"
          variant="tonal"
          size="36"
          rounded="lg"
        >
          <v-icon :icon="guest.type === 'lxc' ? 'mdi-cube-outline' : 'mdi-desktop-tower'" size="small" />
        </v-avatar>
      </template>

      <v-card-title class="text-body-1 font-weight-bold pa-0">
        <router-link :to="detailRoute" class="text-decoration-none text-high-emphasis">
          {{ guest.name }}
        </router-link>
      </v-card-title>
      <v-card-subtitle class="pa-0 text-caption numeric">
        {{ guest.vmid }} · {{ guest.node }} · {{ guest.type.toUpperCase() }}
      </v-card-subtitle>

      <template #append>
        <v-icon
          v-if="guest.severity === 'warning' || guest.severity === 'critical'"
          :icon="meta.icon"
          :color="meta.color"
        >
          <v-tooltip activator="parent" location="top">{{ meta.label }}</v-tooltip>
        </v-icon>
      </template>
    </v-card-item>

    <v-card-text class="py-2 d-flex flex-column ga-3 flex-grow-1">
      <div class="d-flex align-center ga-2 flex-wrap">
        <StatusChip :status="guest.status" :lock="guest.lock" size="x-small" />
        <!-- Sistema operativo del invitado. -->
        <OsChip :os="guest.os" :icon-only="compact" />
        <span v-if="guest.running" class="text-caption text-medium-emphasis numeric">
          <v-icon icon="mdi-clock-outline" size="x-small" /> {{ formatUptime(guest.uptime) }}
        </span>
      </div>

      <UsageBar
        :label="t('metric.cpu')"
        icon="mdi-cpu-64-bit"
        compact
        :percent="guest.usage.cpu.percent"
        :severity="guest.usage.cpu.severity"
        :detail="tn('common.vcpu', guest.cores)"
      />
      <UsageBar
        :label="t('metric.memory')"
        icon="mdi-memory"
        compact
        :percent="guest.usage.memory.percent"
        :severity="guest.usage.memory.severity"
        :detail="memoryDetail"
      />
      <UsageBar
        v-if="!compact"
        :label="t('metric.disk')"
        icon="mdi-harddisk"
        compact
        :percent="guest.usage.disk.percent"
        :severity="guest.usage.disk.severity"
        :detail="diskDetail"
      />

      <div v-if="guest.tags.length && !compact" class="d-flex flex-wrap ga-1">
        <v-chip v-for="tag in guest.tags" :key="tag" size="x-small" variant="outlined">{{ tag }}</v-chip>
      </div>
    </v-card-text>

    <v-divider />

    <v-card-actions :class="compactActions ? 'px-1' : 'px-2'">
      <!-- VBtn ignora `icon` si hay slot por defecto: hacen falta dos variantes. -->
      <v-btn
        v-if="compactActions"
        :icon="primaryAction.icon"
        size="x-small"
        variant="text"
        :color="primaryAction.color"
        :aria-label="primaryAction.label"
        :loading="busy"
        @click="runAction(primaryAction.action)"
      />
      <v-btn
        v-else
        size="small"
        variant="text"
        :color="primaryAction.color"
        :prepend-icon="primaryAction.icon"
        :loading="busy"
        @click="runAction(primaryAction.action)"
      >
        {{ primaryAction.label }}
      </v-btn>

      <v-spacer />

      <!-- Con `icon` y sin slot por defecto los botones ocupan un cuadrado fijo
           y los cuatro caben en el ancho de la tarjeta en móvil. -->
      <v-tooltip location="top" :text="t('guest.consoleKvm')">
        <template #activator="{ props: tooltip }">
          <v-btn
            v-bind="tooltip"
            icon="mdi-console"
            :size="compactActions ? 'x-small' : 'small'"
            variant="text"
            :disabled="!guest.running"
            :aria-label="t('guest.openConsole')"
            @click="emit('console', guest)"
          />
        </template>
      </v-tooltip>

      <v-tooltip v-if="ui.scriptsEnabled" location="top" :text="t('guest.scripts')">
        <template #activator="{ props: tooltip }">
          <v-btn
            v-bind="tooltip"
            icon="mdi-script-text-play"
            :size="compactActions ? 'x-small' : 'small'"
            variant="text"
            :disabled="!guest.running"
            :aria-label="t('guest.runScripts')"
            @click="emit('scripts', guest)"
          />
        </template>
      </v-tooltip>

      <v-menu location="bottom end">
        <template #activator="{ props: activator }">
          <v-btn
            v-bind="activator"
            icon="mdi-dots-vertical"
            :size="compactActions ? 'x-small' : 'small'"
            variant="text"
            :loading="busy"
            :aria-label="t('power.more')"
          />
        </template>
        <v-list density="compact">
          <v-list-item
            v-for="action in availableActions"
            :key="action"
            :prepend-icon="ACTIONS[action].icon"
            :title="actionLabel(action)"
            :base-color="ACTIONS[action].color"
            @click="runAction(action)"
          />
          <v-divider />
          <v-list-item prepend-icon="mdi-chart-areaspline" :title="t('guest.charts')" :to="detailRoute" />
        </v-list>
      </v-menu>
    </v-card-actions>

    <ConfirmDialog
      ref="confirmDialog"
      :title="pendingAction?.label"
      :confirm-text="pendingAction?.label"
      :color="pendingAction?.color ?? 'primary'"
      icon="mdi-alert-outline"
      :message="
        t('power.confirmBody', {
          action: pendingAction?.label,
          name: guest.name,
          vmid: guest.vmid
        })
      "
    />
  </v-card>
</template>
