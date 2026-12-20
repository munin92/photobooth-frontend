import type { MediaPrintStats, PrinterInfo } from '@/dto/generated'

export type PrinterProblem = 'unreachable' | 'paper' | 'tray' | 'ink' | 'jam' | 'stopped' | 'service'
export type MediaPrintState = 'printing' | 'queued' | 'completed' | 'failed'

const REASON_RE = /^(.+?)(?:-(error|warning|report))?$/

// CUPS printer-state-reasons: "-warning" variants are hints only, everything else blocks printing.
function blockingReasons(reasons: string[]): string[] {
  const result: string[] = []
  for (const reason of reasons) {
    const match = REASON_RE.exec(reason)
    if (match && match[2] !== 'warning' && reason !== 'none') result.push(match[1] ?? reason)
  }
  return result
}

export function printerProblem(printer: PrinterInfo | null | undefined): PrinterProblem | null {
  if (!printer) return null
  const reasons = blockingReasons(printer.reasons ?? [])
  const message = (printer.message ?? '').toLowerCase()

  if (reasons.includes('offline') || /unavailable|not responding/.test(message)) return 'unreachable'
  if (reasons.includes('media-jam')) return 'jam'
  if (reasons.includes('media-empty') || reasons.includes('media-needed')) return 'paper'
  if (reasons.includes('input-tray-missing')) return 'tray'
  if (reasons.includes('marker-supply-empty')) return 'ink'
  if (printer.status === 'disabled' || reasons.includes('paused') || reasons.includes('shutdown')) return 'stopped'
  return null
}

export function mediaPrintState(stats: MediaPrintStats | null | undefined): MediaPrintState | null {
  if (!stats) return null
  if (stats.printing) return 'printing'
  if (stats.queued > 0) return 'queued'
  if (stats.failed > 0) return 'failed'
  if (stats.completed > 0) return 'completed'
  return null
}

export function openPrints(stats: MediaPrintStats | null | undefined): number {
  return stats ? stats.queued + (stats.printing ? 1 : 0) : 0
}

export function isPrintAction(processing: { printer_name?: string; share_command?: string }): boolean {
  return !!processing.printer_name || /^\s*lpr?\b/.test(processing.share_command ?? '')
}
