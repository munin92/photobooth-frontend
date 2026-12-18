import { defineStore, acceptHMRUpdate } from 'pinia'
import { Notify } from 'quasar'
import { computed, ref } from 'vue'
import type { MediaPrintStats, PrintCancelAllResult, PrintCancelResult, PrintQueueStatus } from '@/dto/generated'
import { _fetch } from '@/util/fetch_api.js'
import { printerProblem } from '@/util/print-status'
import { useConfigurationStore } from '@/stores/configuration-store'

const DEFAULT_INTERVAL_MS = 2000
const MAX_FETCH_FAILURES = 3

export const usePrintQueueStore = defineStore('print-queue-store', () => {
  const configurationStore = useConfigurationStore()
  const status = ref<PrintQueueStatus | null>(null)
  let consumers = 0
  let timer: ReturnType<typeof setTimeout> | null = null
  const failedFetches = ref(0)
  let inflight = false

  const enabled = computed(() => configurationStore.configuration.print_queue_overlay?.enabled ?? false)
  const intervalMs = computed(() => configurationStore.configuration.print_queue_overlay?.poll_interval_ms || DEFAULT_INTERVAL_MS)
  const queueDepth = computed(() => status.value?.queue_depth ?? 0)
  const serviceDown = computed(() => failedFetches.value >= MAX_FETCH_FAILURES || status.value?.reachable === false)
  const problem = computed(() => (serviceDown.value ? 'service' : printerProblem(status.value?.printer)))

  function statsFor(mediaitemId: string): MediaPrintStats | undefined {
    return serviceDown.value ? undefined : status.value?.media?.[mediaitemId]
  }

  async function refresh() {
    if (!enabled.value || inflight) return
    inflight = true
    try {
      const response = await _fetch('/api/print/queue-status')
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`)
      status.value = (await response.json()) as PrintQueueStatus
      failedFetches.value = 0
    } catch (error) {
      failedFetches.value++
      console.warn('failed to fetch print queue status', error)
    } finally {
      inflight = false
    }
  }

  function schedule() {
    if (timer !== null || consumers === 0) return
    timer = setTimeout(async () => {
      timer = null
      if (!document.hidden) await refresh()
      schedule()
    }, intervalMs.value)
  }

  function onVisibilityChange() {
    if (!document.hidden && consumers > 0) void refresh()
  }

  // Views call acquire/release so only one poller runs, and only while something displays the status.
  function acquire() {
    consumers++
    if (consumers === 1) {
      document.addEventListener('visibilitychange', onVisibilityChange)
      void refresh()
      schedule()
    }
  }

  function release() {
    consumers = Math.max(0, consumers - 1)
    if (consumers === 0) {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      if (timer !== null) clearTimeout(timer)
      timer = null
    }
  }

  async function post<T>(url: string): Promise<T | null> {
    try {
      const response = await _fetch(url, { method: 'POST' })
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`)
      return (await response.json()) as T
    } catch (error) {
      console.error(error)
      Notify.create({ message: error instanceof Error ? error.message : String(error), caption: 'Request Error!', color: 'negative' })
      return null
    } finally {
      await refresh()
    }
  }

  async function cancelMedia(mediaitemId: string): Promise<number | null> {
    const result = await post<PrintCancelResult>(`/api/print/media/${encodeURIComponent(mediaitemId)}/cancel`)
    return result ? result.canceled : null
  }

  async function cancelAll(): Promise<number | null> {
    const result = await post<PrintCancelAllResult>('/api/admin/print/cancel-all')
    return result ? result.canceled : null
  }

  return { status, enabled, queueDepth, problem, statsFor, refresh, acquire, release, cancelMedia, cancelAll }
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(usePrintQueueStore, import.meta.hot))
}
