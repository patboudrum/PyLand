import type { OutputStream } from '../../shared/run'

export interface OutputBatcher {
  push: (stream: OutputStream, text: string) => void
  /** Envoie tout de suite ce qui est en attente (à appeler avant l'événement de fin). */
  flush: () => void
}

/** Délai de regroupement : assez court pour paraître « en direct », assez long pour alléger l'interface. */
export const BATCH_DELAY_MS = 30

/**
 * Regroupe la sortie du programme avant de l'envoyer à l'interface.
 * Un programme qui affiche 100 000 lignes produit des milliers de petits morceaux ;
 * les envoyer un par un par IPC figerait l'interface. Ici, tout ce qui arrive pendant
 * `delayMs` part en un seul envoi par flux, dans l'ordre d'arrivée.
 */
export function createOutputBatcher(
  send: (stream: OutputStream, text: string) => void,
  delayMs: number = BATCH_DELAY_MS
): OutputBatcher {
  let pending: { stream: OutputStream; text: string }[] = []
  let timer: ReturnType<typeof setTimeout> | null = null

  const flush = (): void => {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
    const batch = pending
    pending = []
    for (const { stream, text } of batch) send(stream, text)
  }

  return {
    push(stream, text) {
      const last = pending[pending.length - 1]
      if (last && last.stream === stream) last.text += text
      else pending.push({ stream, text })
      if (!timer) timer = setTimeout(flush, delayMs)
    },
    flush
  }
}
