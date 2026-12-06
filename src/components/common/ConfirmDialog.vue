<script setup>
import { ref } from 'vue'
import { t } from '@/services/i18n.js'

const props = defineProps({
  title: { type: String, default: '' },
  message: { type: String, default: '' },
  confirmText: { type: String, default: '' },
  color: { type: String, default: 'primary' },
  icon: { type: String, default: 'mdi-help-circle-outline' }
})

const open = ref(false)
const pending = ref(false)
let resolver = null

/** Devuelve una promesa que se resuelve a true/false al decidir el usuario. */
const confirm = () =>
  new Promise((resolve) => {
    resolver = resolve
    open.value = true
  })

const decide = (value) => {
  open.value = false
  pending.value = false
  resolver?.(value)
  resolver = null
}

defineExpose({ confirm })
</script>

<template>
  <v-dialog v-model="open" max-width="460" @update:model-value="(value) => !value && decide(false)">
    <v-card>
      <v-card-title class="d-flex align-center ga-2">
        <v-icon :icon="props.icon" :color="props.color" />
        {{ props.title || t('common.confirm') }}
      </v-card-title>
      <v-card-text class="text-body-2">
        <slot>{{ props.message }}</slot>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="decide(false)">{{ t('common.cancel') }}</v-btn>
        <v-btn :color="props.color" variant="flat" @click="decide(true)">
          {{ props.confirmText || t('common.confirm') }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
