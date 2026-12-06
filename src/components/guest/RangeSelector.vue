<script setup>
import { computed, ref, watch } from 'vue'
import { t, intlLocale } from '@/services/i18n.js'

const props = defineProps({
  modelValue: { type: Object, required: true },
  loading: { type: Boolean, default: false },
  dense: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue'])

const PRESET_CODES = ['1h', '6h', '24h', '7d', '30d', '1y']
const PRESETS = computed(() =>
  PRESET_CODES.map((value) => ({ value, label: t(`range.presets.${value}`) }))
)

const menu = ref(false)
const customFrom = ref('')
const customTo = ref('')

// `datetime-local` necesita la hora local sin zona: YYYY-MM-DDTHH:mm.
const toInputValue = (epochSeconds) => {
  const date = new Date(epochSeconds * 1000)
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const isCustom = computed(() => Boolean(props.modelValue.from && props.modelValue.to))

const label = computed(() => {
  if (!isCustom.value) {
    return PRESETS.value.find((item) => item.value === props.modelValue.preset)?.label ?? '7 d'
  }
  const from = new Date(props.modelValue.from * 1000)
  const to = new Date(props.modelValue.to * 1000)
  const fmt = new Intl.DateTimeFormat(intlLocale.value, { dateStyle: 'short', timeStyle: 'short' })
  return `${fmt.format(from)} → ${fmt.format(to)}`
})

watch(menu, (open) => {
  if (!open) return
  const now = Math.floor(Date.now() / 1000)
  customFrom.value = toInputValue(props.modelValue.from ?? now - 7 * 86400)
  customTo.value = toInputValue(props.modelValue.to ?? now)
})

const selectPreset = (preset) => emit('update:modelValue', { preset, from: null, to: null })

const applyCustom = () => {
  const from = Math.floor(new Date(customFrom.value).getTime() / 1000)
  const to = Math.floor(new Date(customTo.value).getTime() / 1000)
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return
  emit('update:modelValue', { preset: 'custom', from, to })
  menu.value = false
}
</script>

<template>
  <div class="d-flex align-center flex-wrap ga-2">
    <v-btn-toggle
      :model-value="isCustom ? null : modelValue.preset"
      :density="dense ? 'compact' : 'comfortable'"
      color="primary"
      variant="outlined"
      divided
      rounded="lg"
      mandatory="force"
      @update:model-value="selectPreset"
    >
      <v-btn v-for="preset in PRESETS" :key="preset.value" :value="preset.value" size="small">
        {{ preset.label }}
      </v-btn>
    </v-btn-toggle>

    <v-menu v-model="menu" :close-on-content-click="false" location="bottom end">
      <template #activator="{ props: activator }">
        <v-btn
          v-bind="activator"
          size="small"
          variant="outlined"
          rounded="lg"
          prepend-icon="mdi-calendar-range"
          :color="isCustom ? 'primary' : undefined"
        >
          <span class="d-none d-sm-inline">{{ isCustom ? label : t('range.label') }}</span>
          <span class="d-sm-none">{{ t('range.label') }}</span>
        </v-btn>
      </template>

      <v-card min-width="300">
        <v-card-title class="text-subtitle-1">{{ t('range.custom') }}</v-card-title>
        <v-card-text class="d-flex flex-column ga-3">
          <v-text-field v-model="customFrom" type="datetime-local" :label="t('range.from')" />
          <v-text-field v-model="customTo" type="datetime-local" :label="t('range.to')" />
          <p class="text-caption text-medium-emphasis mb-0">{{ t('range.hint') }}</p>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="menu = false">{{ t('common.cancel') }}</v-btn>
          <v-btn color="primary" variant="flat" @click="applyCustom">{{ t('range.apply') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-menu>

    <v-progress-circular v-if="loading" indeterminate size="18" width="2" class="ms-1" />
  </div>
</template>
