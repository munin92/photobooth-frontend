<template>
  <q-page-sticky v-if="problem" position="top" class="q-mt-lg">
    <div id="print-queue-problem" class="overlay-box problem row items-center no-wrap q-px-md q-py-sm">
      <q-icon name="sym_o_warning" size="md" class="q-mr-sm" />
      <div class="text-subtitle1 text-weight-medium">{{ t(`PRINT_PROBLEM_${problem.toUpperCase()}`) }}</div>
    </div>
  </q-page-sticky>

  <q-page-sticky :position="position" class="q-ma-lg">
    <div
      id="print-queue-overlay"
      class="overlay-box row items-center no-wrap q-gutter-x-sm q-px-md q-py-sm"
      :style="{ '--overlay-opacity': opacity }"
    >
      <q-icon name="sym_o_print" size="sm" />
      <div class="column">
        <div class="text-weight-medium">{{ t('PRINT_QUEUE_OVERLAY_QUEUED', { count: queueDepth }) }}</div>
        <div v-if="showPrinterStatus" class="text-caption" :class="statusColorClass">{{ statusText }}</div>
      </div>
    </div>
  </q-page-sticky>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { useConfigurationStore } from '@/stores/configuration-store'
import { usePrintQueueStore } from '@/stores/print-queue-store'

const { t } = useI18n()
const configurationStore = useConfigurationStore()
const printQueueStore = usePrintQueueStore()
const { configuration } = storeToRefs(configurationStore)
const { queueDepth, problem, status } = storeToRefs(printQueueStore)

onMounted(() => printQueueStore.acquire())
onBeforeUnmount(() => printQueueStore.release())

const position = computed(() => configuration.value.print_queue_overlay.position)
const opacity = computed(() => configuration.value.print_queue_overlay.opacity)
const showPrinterStatus = computed(() => configuration.value.print_queue_overlay.show_printer_status)
const printerStatus = computed(() => status.value?.printer.status ?? 'unknown')

const statusText = computed(() => {
  if (problem.value) return t('PRINT_QUEUE_OVERLAY_CHECK')
  switch (printerStatus.value) {
    case 'busy':
      return t('PRINT_QUEUE_OVERLAY_PRINTING')
    case 'ok':
      return t('PRINT_QUEUE_OVERLAY_IDLE')
    default:
      return t('PRINT_QUEUE_OVERLAY_UNKNOWN')
  }
})

const statusColorClass = computed(() => {
  if (problem.value) return 'text-red-3'
  switch (printerStatus.value) {
    case 'busy':
      return 'text-light-blue-3'
    case 'ok':
      return 'text-green-4'
    default:
      return 'text-grey-4'
  }
})
</script>

<style lang="scss" scoped>
#print-queue-overlay,
#print-queue-problem {
  pointer-events: none;
  user-select: none;
}

#print-queue-problem {
  max-width: min(60vw, 560px);

  // too narrow for button, warning and status box side by side
  @media (orientation: portrait) {
    margin-top: 130px;
  }
}

.overlay-box {
  border-radius: 8px;
  color: white;
  backdrop-filter: blur(10px);
  background: color-mix(in srgb, var(--q-dark-page) calc(var(--overlay-opacity) * 100%), transparent);

  &.problem {
    --overlay-opacity: 1;
    background: color-mix(in srgb, var(--q-negative) 90%, transparent);
  }
}
</style>
