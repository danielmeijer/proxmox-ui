import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import { md3 } from 'vuetify/blueprints'
import { aliases, mdi } from 'vuetify/iconsets/mdi'
import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'

// Paleta propia: azul de acento para el panel y semaforo de severidades
// (ok / aviso / crítico) compartido por tarjetas, gráficas y chips.
const shared = {
  success: '#2e9e5b',
  warning: '#e8a317',
  error: '#d1434a',
  info: '#3d8bfd'
}

const light = {
  dark: false,
  colors: {
    ...shared,
    background: '#f4f6fb',
    surface: '#ffffff',
    'surface-variant': '#e3e6ef',
    'on-surface-variant': '#44485a',
    primary: '#2f5fe0',
    'primary-darken-1': '#2449b4',
    secondary: '#6c4ed6',
    accent: '#00897b'
  }
}

const dark = {
  dark: true,
  colors: {
    ...shared,
    background: '#0f1116',
    surface: '#171a21',
    'surface-variant': '#242934',
    'on-surface-variant': '#c3c8d6',
    primary: '#6f93ff',
    'primary-darken-1': '#4f7cff',
    secondary: '#a98bff',
    accent: '#4db6ac'
  }
}

export const vuetify = createVuetify({
  blueprint: md3,
  components,
  directives,
  theme: {
    defaultTheme: 'dark',
    themes: { light, dark }
  },
  icons: { defaultSet: 'mdi', aliases, sets: { mdi } },
  defaults: {
    VCard: { rounded: 'lg' },
    VBtn: { rounded: 'lg' },
    VTextField: { variant: 'outlined', density: 'comfortable', hideDetails: 'auto' },
    VSelect: { variant: 'outlined', density: 'comfortable', hideDetails: 'auto' },
    VTextarea: { variant: 'outlined', density: 'comfortable', hideDetails: 'auto' },
    VChip: { rounded: 'md' }
  }
})

export default vuetify
