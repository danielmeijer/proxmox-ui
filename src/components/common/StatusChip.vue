<script setup>
import { computed } from 'vue'
import { statusMeta } from '@/services/format.js'
import { t } from '@/services/i18n.js'

const props = defineProps({
  status: { type: String, required: true },
  size: { type: String, default: 'small' },
  lock: { type: [String, null], default: null }
})

const meta = computed(() => statusMeta(props.status))
</script>

<template>
  <v-chip :color="meta.color" :size="size" variant="tonal" :prepend-icon="meta.icon">
    {{ meta.label }}
    <v-tooltip v-if="lock" activator="parent" location="top">
      {{ t('status.lockedBy', { lock }) }}
    </v-tooltip>
  </v-chip>
</template>
