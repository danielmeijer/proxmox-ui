<script setup>
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useTheme, useDisplay } from 'vuetify'
import { storeToRefs } from 'pinia'
import { useUiStore } from '@/stores/ui.js'
import { useClusterStore } from '@/stores/cluster.js'
import { navigationItems } from '@/router/index.js'
import { usePolling } from '@/composables/usePolling.js'
import { formatRelative } from '@/services/format.js'
import { t, tn } from '@/services/i18n.js'

const ui = useUiStore()
const cluster = useClusterStore()
const theme = useTheme()
const route = useRoute()
const { mobile } = useDisplay()

const { toast } = storeToRefs(ui)

// En escritorio el rail esta siempre presente; en móvil se abre y cierra.
const drawerModel = computed({
  get: () => (mobile.value ? ui.drawer : true),
  set: (value) => {
    ui.drawer = value
  }
})

// Vuetify mantiene su propio estado de tema: lo sincronizamos con el store.
watch(
  () => ui.theme,
  (value) => {
    theme.change(value)
    document.documentElement.style.colorScheme = value
  },
  { immediate: true }
)

// Al cambiar de idioma el servidor debe reenviar los textos que compone el,
// como los mensajes de los avisos de consumo.
watch(
  () => ui.locale,
  () => cluster.refresh({ silent: true }).catch(() => {})
)

const alertCount = computed(() => cluster.alerts.length)
const criticalCount = computed(() => cluster.criticalAlerts.length)

const healthColor = computed(
  () => ({ ok: 'success', warning: 'warning', critical: 'error' })[cluster.health] ?? 'grey'
)

const healthLabel = computed(() => {
  if (criticalCount.value) return tn('app.criticals', criticalCount.value)
  if (alertCount.value) return tn('app.warnings', alertCount.value)
  return t('app.allGood')
})

const lastUpdatedLabel = computed(() =>
  cluster.lastUpdated ? formatRelative(cluster.lastUpdated) : t('time.never')
)

const navTitle = (name) => t(`nav.${name}`)

onMounted(() => ui.loadConfig())

usePolling(() => cluster.refresh({ silent: Boolean(cluster.summary) }))

const refreshNow = async () => {
  try {
    await cluster.refresh({ silent: true })
    ui.notify(t('common.updated'), 'success', 2000)
  } catch (error) {
    ui.notifyError(error)
  }
}
</script>

<template>
  <v-app>
    <v-app-bar :elevation="2" density="comfortable">
      <v-app-bar-nav-icon
        v-if="mobile"
        :aria-label="t('app.openMenu')"
        @click="ui.drawer = !ui.drawer"
      />

      <router-link to="/" class="d-flex align-center text-decoration-none ms-2">
        <v-avatar size="32" rounded="lg" class="me-3">
          <v-img src="/favicon.svg" alt="" />
        </v-avatar>
        <span class="text-h6 font-weight-bold text-high-emphasis text-no-wrap d-none d-sm-inline">
          {{ t('app.title') }}
        </span>
      </router-link>

      <v-chip
        v-if="ui.demo"
        class="ms-3"
        size="small"
        color="warning"
        variant="tonal"
        prepend-icon="mdi-flask-outline"
      >
        {{ t('app.demo') }}
        <v-tooltip activator="parent" location="bottom">{{ t('app.demoTooltip') }}</v-tooltip>
      </v-chip>

      <v-spacer />

      <v-chip
        :color="healthColor"
        variant="tonal"
        size="small"
        class="me-2 d-none d-sm-flex"
        prepend-icon="mdi-heart-pulse"
      >
        {{ healthLabel }}
        <v-tooltip activator="parent" location="bottom">{{ t('app.healthTooltip') }}</v-tooltip>
      </v-chip>

      <v-btn
        icon
        :loading="cluster.refreshing || cluster.loading"
        :aria-label="t('app.refresh')"
        @click="refreshNow"
      >
        <v-icon>mdi-refresh</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ t('app.refreshedAt', { when: lastUpdatedLabel }) }}
        </v-tooltip>
      </v-btn>

      <!-- Selector de idioma -->
      <v-menu location="bottom end">
        <template #activator="{ props: activator }">
          <v-btn v-bind="activator" icon :aria-label="t('app.changeLanguage')">
            <v-icon>mdi-translate</v-icon>
            <v-tooltip activator="parent" location="bottom">{{ t('app.language') }}</v-tooltip>
          </v-btn>
        </template>
        <v-list density="compact" :selected="[ui.locale]">
          <v-list-item
            v-for="item in ui.availableLocales"
            :key="item.code"
            :value="item.code"
            :active="ui.locale === item.code"
            :title="item.name"
            @click="ui.setLocale(item.code)"
          >
            <template #prepend>
              <span class="text-caption font-weight-bold me-3 text-uppercase">{{ item.code }}</span>
            </template>
            <template #append>
              <v-icon v-if="ui.locale === item.code" icon="mdi-check" size="small" />
            </template>
          </v-list-item>
        </v-list>
      </v-menu>

      <v-btn icon :aria-label="ui.isDark ? t('app.toLight') : t('app.toDark')" @click="ui.toggleTheme()">
        <v-icon>{{ ui.isDark ? 'mdi-weather-sunny' : 'mdi-weather-night' }}</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ ui.isDark ? t('app.light') : t('app.dark') }}
        </v-tooltip>
      </v-btn>
    </v-app-bar>

    <v-navigation-drawer
      v-model="drawerModel"
      :rail="!mobile"
      :permanent="!mobile"
      :temporary="mobile"
      expand-on-hover
    >
      <v-list density="comfortable" nav>
        <v-list-item
          v-for="item in navigationItems"
          :key="item.name"
          :to="item.path"
          :prepend-icon="item.meta.icon"
          :title="navTitle(item.name)"
          :active="route.name === item.name"
        >
          <template v-if="item.name === 'dashboard' && alertCount" #append>
            <v-badge :content="alertCount" :color="criticalCount ? 'error' : 'warning'" inline />
          </template>
        </v-list-item>
      </v-list>

      <template #append>
        <v-list density="compact" nav>
          <v-list-item
            href="/metrics"
            target="_blank"
            rel="noopener"
            prepend-icon="mdi-fire"
            :title="t('app.exporterLink')"
          />
        </v-list>
      </template>
    </v-navigation-drawer>

    <v-main>
      <v-container fluid class="pa-4 pa-md-6 pb-16 pb-md-6">
        <router-view v-slot="{ Component }">
          <v-fade-transition mode="out-in">
            <component :is="Component" />
          </v-fade-transition>
        </router-view>
      </v-container>
    </v-main>

    <!-- En móvil la navegación principal va abajo, al alcance del pulgar. -->
    <v-bottom-navigation v-if="mobile" grow :elevation="4">
      <v-btn v-for="item in navigationItems" :key="item.name" :to="item.path">
        <v-badge
          v-if="item.name === 'dashboard' && alertCount"
          :content="alertCount"
          :color="criticalCount ? 'error' : 'warning'"
        >
          <v-icon>{{ item.meta.icon }}</v-icon>
        </v-badge>
        <v-icon v-else>{{ item.meta.icon }}</v-icon>
        <span class="text-caption">{{ navTitle(item.name) }}</span>
      </v-btn>
    </v-bottom-navigation>

    <v-snackbar
      v-model="toast.visible"
      :color="toast.color"
      :timeout="toast.timeout"
      location="bottom center"
    >
      {{ toast.text }}
      <template #actions>
        <v-btn variant="text" @click="ui.hideToast()">{{ t('app.close') }}</v-btn>
      </template>
    </v-snackbar>
  </v-app>
</template>
