<script setup>
import { computed } from 'vue'
import { osLabel, osIcon } from '@/services/format.js'
import { t } from '@/services/i18n.js'

const props = defineProps({
  os: { type: [Object, null], default: null },
  size: { type: String, default: 'x-small' },
  // En las tarjetas estrechas basta el icono; el nombre va en el tooltip.
  iconOnly: { type: Boolean, default: false }
})

const label = computed(() => osLabel(props.os))
const icon = computed(() => osIcon(props.os))
const detected = computed(() => Boolean(props.os?.name))

const hint = computed(() => {
  if (!detected.value) return t('os.hint')
  return props.os.source === 'guest-agent' ? t('os.detectedByAgent') : t('os.fromConfig')
})
</script>

<template>
  <v-chip
    :size="size"
    variant="outlined"
    :prepend-icon="icon"
    :class="detected ? '' : 'text-medium-emphasis'"
  >
    <span v-if="!iconOnly" class="text-truncate" style="max-width: 11rem">{{ label }}</span>
    <v-tooltip activator="parent" location="top">
      {{ t('os.label') }}: {{ label }} · {{ hint }}
    </v-tooltip>
  </v-chip>
</template>
