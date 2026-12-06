import { defineStore } from 'pinia'
import { readState, writeState } from './persist.js'
import api from '@/services/api.js'
import { AVAILABLE_LOCALES, detectLocale, setLocale } from '@/services/i18n.js'

const prefersDark = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches

export const useUiStore = defineStore('ui', {
  state: () => ({
    // Sin preferencia guardada se toma el idioma del navegador.
    locale: setLocale(readState('locale', null) ?? detectLocale()),
    theme: readState('theme', prefersDark() ? 'dark' : 'light'),
    followSystemTheme: readState('followSystemTheme', false),
    density: readState('density', 'comfortable'),
    refreshSeconds: readState('refreshSeconds', 10),
    autoRefresh: readState('autoRefresh', true),
    defaultRange: readState('defaultRange', '7d'),
    guestView: readState('guestView', 'grid'),
    drawer: false,
    config: null,
    configError: null,
    toast: { visible: false, text: '', color: 'info', timeout: 4000 }
  }),

  getters: {
    isDark: (state) => state.theme === 'dark',
    availableLocales: () => AVAILABLE_LOCALES,
    bulkLimits: (state) => state.config?.bulk ?? { concurrency: 4, maxTargets: 100 },
    thresholds: (state) => state.config?.thresholds ?? { cpu: 80, memory: 80, disk: 80 },
    demo: (state) => Boolean(state.config?.demo),
    scriptsEnabled: (state) => state.config?.scriptsEnabled !== false,
    consoleEmbedded: (state) => Boolean(state.config?.consoleEmbedded)
  },

  actions: {
    async loadConfig() {
      try {
        this.config = await api.config()
        this.configError = null
        if (!readState('defaultRange', null)) this.defaultRange = this.config.defaultRange ?? '7d'
      } catch (error) {
        this.configError = error.message
      }
      return this.config
    },

    setLocale(code) {
      this.locale = setLocale(code)
      writeState('locale', this.locale)
      return this.locale
    },

    setTheme(theme) {
      this.theme = theme === 'dark' ? 'dark' : 'light'
      writeState('theme', this.theme)
    },

    toggleTheme() {
      this.followSystemTheme = false
      writeState('followSystemTheme', false)
      this.setTheme(this.isDark ? 'light' : 'dark')
    },

    setFollowSystemTheme(value) {
      this.followSystemTheme = Boolean(value)
      writeState('followSystemTheme', this.followSystemTheme)
      if (this.followSystemTheme) this.setTheme(prefersDark() ? 'dark' : 'light')
    },

    setRefresh({ seconds, enabled }) {
      if (seconds !== undefined) {
        this.refreshSeconds = Math.max(5, Number(seconds) || 10)
        writeState('refreshSeconds', this.refreshSeconds)
      }
      if (enabled !== undefined) {
        this.autoRefresh = Boolean(enabled)
        writeState('autoRefresh', this.autoRefresh)
      }
    },

    setDefaultRange(range) {
      this.defaultRange = range
      writeState('defaultRange', range)
    },

    setGuestView(mode) {
      this.guestView = mode === 'list' ? 'list' : 'grid'
      writeState('guestView', this.guestView)
    },

    setDensity(density) {
      this.density = density
      writeState('density', density)
    },

    notify(text, color = 'info', timeout = 4000) {
      this.toast = { visible: true, text, color, timeout }
    },

    notifyError(error) {
      this.notify(error?.message ?? String(error), 'error', 7000)
    },

    hideToast() {
      this.toast = { ...this.toast, visible: false }
    }
  }
})

export default useUiStore
