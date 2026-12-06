import { createRouter, createWebHistory } from 'vue-router'
import { t } from '@/services/i18n.js'

const routes = [
  {
    path: '/',
    name: 'dashboard',
    component: () => import('@/views/DashboardView.vue'),
    meta: { titleKey: 'nav.dashboard', icon: 'mdi-view-dashboard' }
  },
  {
    path: '/cluster',
    name: 'cluster',
    component: () => import('@/views/ClusterView.vue'),
    meta: { titleKey: 'nav.cluster', icon: 'mdi-server-network' }
  },
  {
    path: '/guests/:node/:type/:vmid',
    name: 'guest',
    component: () => import('@/views/GuestView.vue'),
    props: true,
    meta: { titleKey: 'nav.guest', icon: 'mdi-desktop-tower' }
  },
  {
    path: '/nodes/:node',
    name: 'node',
    component: () => import('@/views/NodeView.vue'),
    props: true,
    meta: { titleKey: 'nav.node', icon: 'mdi-server' }
  },
  {
    path: '/scripts',
    name: 'scripts',
    component: () => import('@/views/ScriptsView.vue'),
    meta: { titleKey: 'nav.scripts', icon: 'mdi-script-text-play' }
  },
  {
    // `/metrics` lo ocupa el exporter en el backend: la pantalla vive aparte.
    path: '/exporter',
    name: 'metrics',
    component: () => import('@/views/MetricsView.vue'),
    meta: { titleKey: 'nav.metrics', icon: 'mdi-chart-line' }
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('@/views/SettingsView.vue'),
    meta: { titleKey: 'nav.settings', icon: 'mdi-cog' }
  },
  { path: '/:pathMatch(.*)*', redirect: '/' }
]

export const navigationItems = routes.filter(
  (route) => route.meta?.titleKey && !route.path.includes(':')
)

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 }
})

// El titulo del documento sigue al idioma activo.
router.afterEach((to) => {
  document.title = to.meta?.titleKey ? `${t(to.meta.titleKey)} · Proxmox UI` : 'Proxmox UI'
})

export default router
