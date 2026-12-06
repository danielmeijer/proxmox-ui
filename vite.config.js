import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

// El backend sirve la API, el exporter y la consola; en desarrollo Vite hace de
// pasarela hacia el para que el origen sea el mismo que en produccion.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiTarget = env.DEV_API_TARGET || `http://127.0.0.1:${env.PORT || 8080}`

  return {
    plugins: [vue()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
    },
    server: {
      port: Number(env.DEV_PORT) || 5173,
      proxy: {
        '/api': { target: apiTarget, changeOrigin: true, ws: true, secure: false },
        '/metrics': { target: apiTarget, changeOrigin: true, secure: false }
      }
    },
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          manualChunks: {
            vuetify: ['vuetify'],
            charts: ['chart.js'],
            console: ['@novnc/novnc']
          }
        }
      }
    }
  }
})
