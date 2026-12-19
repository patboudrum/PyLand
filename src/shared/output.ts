// Gestion de la sortie affichée dans la console : regroupement et limite de taille.

export interface OutputChunk {
  /** `stdin` : ce que l'élève a tapé (affiché en écho, car le programme ne le renvoie pas). */
  stream: 'stdout' | 'stderr' | 'stdin'
  text: string
}

/** Nombre maximal de caractères gardés dans la console. Au-delà, le début est supprimé. */
export const MAX_OUTPUT_CHARS = 200_000

/**
 * Ajoute du texte à la sortie : fusionne avec le dernier morceau s'il est du même flux
 * (une console qui garde un morceau par `print` devient très lente), et supprime le
 * début de la sortie si elle dépasse `maxChars`.
 * Ne modifie pas le tableau reçu.
 */
export function appendOutput(
  chunks: readonly OutputChunk[],
  added: OutputChunk,
  maxChars: number = MAX_OUTPUT_CHARS
): { chunks: OutputChunk[]; truncated: boolean } {
  const result = chunks.slice()
  const last = result[result.length - 1]
  if (last && last.stream === added.stream) {
    result[result.length - 1] = { stream: last.stream, text: last.text + added.text }
  } else {
    result.push(added)
  }

  let excess = result.reduce((total, c) => total + c.text.length, 0) - maxChars
  if (excess <= 0) return { chunks: result, truncated: false }

  while (excess > 0 && result.length > 0) {
    const first = result[0]
    if (first.text.length <= excess) {
      excess -= first.text.length
      result.shift()
    } else {
      result[0] = { stream: first.stream, text: first.text.slice(excess) }
      excess = 0
    }
  }
  return { chunks: result, truncated: true }
}
