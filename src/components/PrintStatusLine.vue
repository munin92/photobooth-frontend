<template>
  <div v-if="state" class="print-status-line glass-pill row items-center no-wrap q-pl-md q-pr-sm q-py-xs q-mb-sm">
    <q-spinner v-if="state === 'printing'" size="20px" class="q-mr-sm" />
    <q-icon v-else :name="state === 'failed' ? 'sym_o_warning' : state === 'completed' ? 'sym_o_check_circle' : 'sym_o_print'" class="q-mr-sm" />
    <span class="print-status-text text-subtitle1">{{ text }}</span>
    <q-btn
      v-if="cancelable"
      flat
      rounded
      no-caps
      dense
      class="q-ml-sm print-status-cancel"
      icon="sym_o_cancel"
      :label="$t(state === 'printing' ? 'PRINT_STATUS_CANCEL_WAITING' : 'PRINT_STATUS_CANCEL')"
      :loading="canceling"
      @click.stop="cancel"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Notify } from 'quasar'
import { usePrintQueueStore } from '@/stores/print-queue-store'
import { mediaPrintState } from '@/util/print-status'

const props = defineProps<{ mediaitemId: string }>()
const { t } = useI18n()
const printQueueStore = usePrintQueueStore()
const canceling = ref(false)

onMounted(() => printQueueStore.acquire())
onBeforeUnmount(() => printQueueStore.release())

const stats = computed(() => printQueueStore.statsFor(props.mediaitemId))
const state = computed(() => mediaPrintState(stats.value))
// The printer finishes a job it already received, so only waiting jobs can be canceled.
const cancelable = computed(() => (stats.value?.queued ?? 0) > 0)

const completedSuffix = () =>
  stats.value && stats.value.completed > 0 ? `, ${t('PRINT_STATUS_COMPLETED_COUNT', { count: stats.value.completed })}` : ''

const text = computed(() => {
  const queued = stats.value?.queued ?? 0
  switch (state.value) {
    case 'printing':
      return queued > 0 ? t('PRINT_STATUS_PRINTING_MORE', { count: queued }) : t('PRINT_STATUS_PRINTING')
    case 'queued':
      return queued > 1 ? t('PRINT_STATUS_QUEUED_COUNT', { count: queued }) : t('PRINT_STATUS_QUEUED')
    case 'completed':
      return t('PRINT_STATUS_COMPLETED')
    case 'failed':
      return t('PRINT_STATUS_FAILED', { count: stats.value?.failed ?? 0 }) + completedSuffix()
    default:
      return ''
  }
})

async function cancel() {
  canceling.value = true
  try {
    const canceled = await printQueueStore.cancelMedia(props.mediaitemId)
    if (canceled === 0) Notify.create({ message: t('PRINT_STATUS_CANCEL_TOO_LATE'), color: 'info' })
  } finally {
    canceling.value = false
  }
}
</script>

<style lang="scss" scoped>
.glass-pill {
  border-radius: 24px;
  backdrop-filter: blur(10px);
  background: color-mix(in srgb, var(--q-dark-page) 60%, transparent);
  color: white;
}
</style>
