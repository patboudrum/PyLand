// Normalisation des fins de ligne de la sortie d'un programme.

export interface NewlineNormalizer {
  /** Convertit les `\r\n` en `\n`. Un `\r` en toute fin de texte est gardé pour le prochain morceau. */
  push: (text: string) => string
  /** À appeler à la fin du programme : rend le `\r` éventuellement gardé. */
  flush: () => string
}

/**
 * Sous Windows, Python écrit `\r\n` à chaque `print`. La sortie arrive par morceaux
 * de taille quelconque : un `\r` peut être à la fin d'un morceau et son `\n` au début
 * du suivant, d'où l'état conservé entre deux appels. Un `\r` isolé (barre de
 * progression, par exemple) est laissé tel quel.
 */
export function createNewlineNormalizer(): NewlineNormalizer {
  let pendingCR = false

  return {
    push(text) {
      let result = (pendingCR ? '\r' : '') + text
      pendingCR = result.endsWith('\r')
      if (pendingCR) result = result.slice(0, -1)
      return result.replace(/\r\n/g, '\n')
    },
    flush() {
      const rest = pendingCR ? '\r' : ''
      pendingCR = false
      return rest
    }
  }
}
