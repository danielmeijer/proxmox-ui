<script setup>
import { computed } from 'vue'
import { formatBytes, formatUptime, severityMeta } from '@/services/format.js'
import { t, tn } from '@/services/i18n.js'
import UsageBar from '@/components/common/UsageBar.vue'
import StatusChip from '@/components/common/StatusChip.vue'

const props = defineProps({
  node: { type: Object, required: true },
  guestCount: { type: Number, default: null }
})

const meta = computed(() => severityMeta(props.node.severity))
</script>

<template>
  <v-card class="h-100 card-hover" :to="{ name: 'node', params: { node: node.name } }">
    <v-card-item>
      <template #prepend>
        <v-avatar :color="meta.color" variant="tonal" size="40" rounded="lg">
          <v-icon icon="mdi-server" />
        </v-avatar>
      </template>
      <v-card-title class="text-body-1 font-weight-bold">{{ node.name }}</v-card-title>
      <v-card-subtitle class="text-caption numeric">
        {{ tn('common.cores', node.cores) }} · {{ formatUptime(node.uptime) }}
        <template v-if="guestCount !== null"> · {{ tn('node.guestCount', guestCount) }}</template>
      </v-card-subtitle>
      <template #append>
        <StatusChip :status="node.status" size="x-small" />
      </template>
    </v-card-item>

    <v-card-text class="d-flex flex-column ga-3">
      <UsageBar
        :label="t('metric.cpu')"
        icon="mdi-cpu-64-bit"
        :percent="node.usage.cpu.percent"
        :severity="node.usage.cpu.severity"
      />
      <UsageBar
        :label="t('metric.memory')"
        icon="mdi-memory"
        :percent="node.usage.memory.percent"
        :severity="node.usage.memory.severity"
        :detail="`${formatBytes(node.usage.memory.used)} / ${formatBytes(node.usage.memory.total)}`"
      />
      <UsageBar
        :label="t('metric.rootDisk')"
        icon="mdi-harddisk"
        :percent="node.usage.disk.percent"
        :severity="node.usage.disk.severity"
        :detail="`${formatBytes(node.usage.disk.used)} / ${formatBytes(node.usage.disk.total)}`"
      />
    </v-card-text>
  </v-card>
</template>
