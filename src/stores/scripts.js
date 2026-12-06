import { defineStore } from 'pinia'
import api from '@/services/api.js'

export const useScriptsStore = defineStore('scripts', {
  state: () => ({
    items: [],
    runs: [],
    loading: false,
    running: {},
    lastRun: null,
    error: null
  }),

  getters: {
    byId: (state) => (id) => state.items.find((script) => script.id === id) ?? null,
    isRunning: (state) => (scriptId, vmid) => Boolean(state.running[`${scriptId}:${vmid}`])
  },

  actions: {
    async load() {
      this.loading = true
      try {
        this.items = await api.scripts()
        this.error = null
      } catch (error) {
        this.error = error.message
      } finally {
        this.loading = false
      }
    },

    async loadRuns(query = {}) {
      this.runs = await api.runs(query)
      return this.runs
    },

    async save(script) {
      const saved = script.id ? await api.updateScript(script.id, script) : await api.createScript(script)
      await this.load()
      return saved
    },

    async remove(id) {
      await api.deleteScript(id)
      await this.load()
    },

    /** Ejecuta un script sobre un invitado; el backend devuelve el acta completa. */
    async run(guest, scriptId) {
      const key = `${scriptId}:${guest.vmid}`
      this.running = { ...this.running, [key]: true }
      try {
        const run = await api.runScript(guest, scriptId)
        this.lastRun = run
        this.runs = [run, ...this.runs].slice(0, 50)
        return run
      } finally {
        const { [key]: _removed, ...rest } = this.running
        this.running = rest
      }
    }
  }
})

export default useScriptsStore
