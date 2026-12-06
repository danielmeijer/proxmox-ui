import { defineStore } from 'pinia'
import api from '@/services/api.js'

/** Estado compartido del cluster: resumen, inventario y acciones de energía. */
export const useClusterStore = defineStore('cluster', {
  state: () => ({
    summary: null,
    guests: [],
    nodes: [],
    storages: [],
    loading: false,
    refreshing: false,
    error: null,
    lastUpdated: null,
    pendingActions: {},
    filters: { search: '', node: null, status: null, tag: null }
  }),

  getters: {
    alerts: (state) => state.summary?.alerts ?? [],
    criticalAlerts: (state) =>
      (state.summary?.alerts ?? []).filter((alert) => alert.severity === 'critical'),
    health: (state) => state.summary?.health ?? 'unknown',
    availableTags: (state) => [...new Set(state.guests.flatMap((guest) => guest.tags))].sort(),
    nodeNames: (state) => state.nodes.map((node) => node.name),

    filteredGuests: (state) => {
      const needle = state.filters.search.trim().toLowerCase()
      return state.guests
        .filter((guest) => !guest.template)
        .filter((guest) => (state.filters.node ? guest.node === state.filters.node : true))
        .filter((guest) => (state.filters.status ? guest.status === state.filters.status : true))
        .filter((guest) => (state.filters.tag ? guest.tags.includes(state.filters.tag) : true))
        .filter((guest) =>
          needle ? `${guest.name} ${guest.vmid} ${guest.tags.join(' ')}`.toLowerCase().includes(needle) : true
        )
    },

    isBusy: (state) => (guest) => Boolean(state.pendingActions[`${guest.type}/${guest.vmid}`])
  },

  actions: {
    async refresh({ silent = false } = {}) {
      if (silent) this.refreshing = true
      else this.loading = true
      try {
        const [summary, inventory] = await Promise.all([api.summary(), api.inventory()])
        this.summary = summary
        this.nodes = inventory.nodes
        this.guests = inventory.guests
        this.storages = inventory.storages
        this.lastUpdated = new Date()
        this.error = null
      } catch (error) {
        this.error = error.message
        throw error
      } finally {
        this.loading = false
        this.refreshing = false
      }
    },

    setFilter(patch) {
      this.filters = { ...this.filters, ...patch }
    },

    resetFilters() {
      this.filters = { search: '', node: null, status: null, tag: null }
    },

    /**
     * Lanza una acción de energía y refresca el inventario.
     * Proxmox tarda unos segundos en reflejar el nuevo estado, de ahi la espera.
     */
    async power(guest, action) {
      const key = `${guest.type}/${guest.vmid}`
      this.pendingActions = { ...this.pendingActions, [key]: action }
      try {
        const result = await api.power(guest, action)
        await new Promise((done) => setTimeout(done, 1500))
        await this.refresh({ silent: true })
        return result
      } finally {
        const { [key]: _removed, ...rest } = this.pendingActions
        this.pendingActions = rest
      }
    }
  }
})

export default useClusterStore
