<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import api from '@/services/api.js'
import { useUiStore } from '@/stores/ui.js'
import { t } from '@/services/i18n.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  guest: { type: Object, default: null }
})

const emit = defineEmits(['update:modelValue'])

const ui = useUiStore()
const screen = ref(null)
const session = ref(null)
const status = ref('idle')
const error = ref(null)
const fullscreen = ref(false)
let rfb = null

const close = () => emit('update:modelValue', false)

const teardown = () => {
  try {
    rfb?.disconnect()
  } catch {
    /* el cliente ya estaba cerrado */
  }
  rfb = null
  status.value = 'idle'
}

/** noVNC se carga solo al abrir la consola: pesa y no hace falta en el arranque. */
async function connect() {
  error.value = null
  status.value = 'connecting'
  try {
    session.value = await api.console(props.guest)

    if (!session.value.embedded) {
      status.value = 'unavailable'
      return
    }

    // En noVNC 1.7 el paquete solo exporta su raíz: no hay subrutas importables.
    const { default: RFB } = await import('@novnc/novnc')
    await nextTick()

    const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws'
    const url = `${scheme}://${window.location.host}${session.value.path}`

    rfb = new RFB(screen.value, url, {
      wsProtocols: ['binary'],
      credentials: session.value.password ? { password: session.value.password } : undefined
    })
    rfb.scaleViewport = true
    rfb.resizeSession = false
    rfb.background = '#000'

    rfb.addEventListener('connect', () => {
      status.value = 'connected'
    })
    rfb.addEventListener('disconnect', (event) => {
      status.value = event.detail?.clean ? 'closed' : 'error'
      if (!event.detail?.clean) error.value = t('console.interrupted')
    })
    rfb.addEventListener('securityfailure', (event) => {
      status.value = 'error'
      error.value = event.detail?.reason ?? t('console.authFailure')
    })
  } catch (requestError) {
    status.value = 'error'
    error.value = requestError.message
    ui.notifyError(requestError)
  }
}

const sendCtrlAltDel = () => rfb?.sendCtrlAltDel()

watch(
  () => props.modelValue,
  async (open) => {
    if (open && props.guest) {
      await nextTick()
      connect()
    } else {
      teardown()
      session.value = null
    }
  }
)

onBeforeUnmount(teardown)
</script>

<template>
  <v-dialog
    :model-value="modelValue"
    :fullscreen="fullscreen"
    :max-width="fullscreen ? undefined : 1100"
    scrollable
    @update:model-value="(value) => !value && close()"
  >
    <v-card>
      <v-toolbar density="comfortable" color="surface-variant">
        <v-icon icon="mdi-console" class="ms-4" />
        <v-toolbar-title class="text-body-1">
          {{ t('console.title', { name: guest?.name, vmid: guest?.vmid }) }}
        </v-toolbar-title>

        <v-chip
          v-if="status === 'connected'"
          size="small"
          color="success"
          variant="tonal"
          class="me-2 d-none d-sm-flex"
        >
          {{ t('console.connected') }}
        </v-chip>

        <v-btn
          v-if="status === 'connected'"
          size="small"
          variant="text"
          class="d-none d-sm-flex"
          @click="sendCtrlAltDel"
        >
          {{ t('console.ctrlAltDel') }}
        </v-btn>

        <v-btn icon :aria-label="t('console.fullscreen')" @click="fullscreen = !fullscreen">
          <v-icon :icon="fullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'" />
        </v-btn>
        <v-btn
          v-if="session?.external"
          icon
          :href="session.external"
          target="_blank"
          rel="noopener"
          :aria-label="t('console.openInProxmox')"
        >
          <v-icon icon="mdi-open-in-new" />
          <v-tooltip activator="parent" location="bottom">{{ t('console.openInProxmox') }}</v-tooltip>
        </v-btn>
        <v-btn icon :aria-label="t('console.closeConsole')" @click="close">
          <v-icon icon="mdi-close" />
        </v-btn>
      </v-toolbar>

      <v-card-text class="pa-0">
        <v-alert v-if="error" type="error" variant="tonal" class="ma-4" :text="error" />

        <v-alert
          v-if="status === 'unavailable'"
          type="info"
          variant="tonal"
          class="ma-4"
          :title="t('console.unavailable')"
        >
          <p class="mb-3">{{ session?.reason }}</p>
          <v-btn
            v-if="session?.external"
            color="primary"
            variant="flat"
            :href="session.external"
            target="_blank"
            rel="noopener"
            prepend-icon="mdi-open-in-new"
          >
            {{ t('console.openNative') }}
          </v-btn>
        </v-alert>

        <div v-show="status === 'connecting' || status === 'connected'" class="console-surface">
          <v-progress-circular
            v-if="status === 'connecting'"
            indeterminate
            color="primary"
            size="40"
          />
          <div ref="screen" class="w-100 h-100" />
        </div>
      </v-card-text>

      <v-card-actions>
        <span class="text-caption text-medium-emphasis ms-2">
          {{ t('console.keyboardHint') }}
        </span>
        <v-spacer />
        <v-btn variant="text" @click="close">{{ t('common.close') }}</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
