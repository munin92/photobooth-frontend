<template>
  <div v-if="state" class="print-status-badge row items-center no-wrap q-px-sm q-py-xs" :class="`print-status-${state}`">
    <q-spinner v-if="state === 'printing'" size="20px" color="white" />
    <q-icon v-else :name="icon" size="20px" color="white" />
    <span v-if="open > 0" class="q-ml-xs text-weight-bold">{{ open }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { usePrintQueueStore } from '@/stores/print-queue-store'
import { mediaPrintState, openPrints } from '@/util/print-status'

const props = defineProps<{ mediaitemId: string }>()
const printQueueStore = usePrintQueueStore()

const stats = computed(() => printQueueStore.statsFor(props.mediaitemId))
const state = computed(() => mediaPrintState(stats.value))
const open = computed(() => openPrints(stats.value))
const icon = computed(() => {
  switch (state.value) {
    case 'completed':
      return 'sym_o_check_circle'
    case 'failed':
      return 'sym_o_warning'
    default:
      return 'sym_o_print'
  }
})
</script>

<style lang="scss" scoped>
.print-status-badge {
  position: absolute;
  bottom: 8px;
  left: 8px;
  pointer-events: none;
  border-radius: 16px;
  color: white;
  backdrop-filter: blur(6px);
  background: rgb(0 0 0 / 55%);

  &.print-status-queued,
  &.print-status-printing {
    background: color-mix(in srgb, var(--q-info) 85%, transparent);
  }
  &.print-status-completed {
    background: color-mix(in srgb, var(--q-positive) 85%, transparent);
  }
  &.print-status-failed {
    background: color-mix(in srgb, var(--q-warning) 90%, transparent);
  }
}
</style>
