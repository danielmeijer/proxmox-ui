import { onBeforeUnmount, onMounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useUiStore } from '@/stores/ui.js'

/**
 * Refresco periódico que se detiene cuando la pestaña no está visible,
 * para no castigar la API de Proxmox ni la batería del móvil.
 *
 * @param {() => Promise<unknown>} task
 * @param {{immediate?: boolean}} [options]
 */
export function usePolling(task, { immediate = true } = {}) {
  const ui = useUiStore()
  const { autoRefresh, refreshSeconds } = storeToRefs(ui)
  let timer = null
  let busy = false

  // `force` salta la comprobacion de visibilidad: la carga inicial debe
  // ocurrir aunque la pestaña se haya abierto en segundo plano.
  const tick = async ({ force = false } = {}) => {
    if (busy || (!force && document.hidden)) return
    busy = true
    try {
      await task()
    } catch {
      /* el error ya queda registrado en el store correspondiente */
    } finally {
      busy = false
    }
  }

  const stop = () => {
    if (timer) clearInterval(timer)
    timer = null
  }

  const start = () => {
    stop()
    if (!autoRefresh.value) return
    timer = setInterval(() => tick(), Math.max(5, refreshSeconds.value) * 1000)
  }

  const onVisibility = () => {
    if (document.hidden) stop()
    else {
      tick()
      start()
    }
  }

  onMounted(() => {
    if (immediate) tick({ force: true })
    start()
    document.addEventListener('visibilitychange', onVisibility)
  })

  onBeforeUnmount(() => {
    stop()
    document.removeEventListener('visibilitychange', onVisibility)
  })

  watch([autoRefresh, refreshSeconds], start)

  return { start, stop, tick }
}

export default usePolling
