// La plus petite modification qui fait passer d'un texte à un autre (fonction pure).
//
// Le concepteur ne change que quelques lignes : remplacer tout le texte de l'éditeur ferait perdre
// les points d'arrêt et la position du curseur.

export interface TextChange {
  /** Partie remplacée dans l'ancien texte : [start, end[. */
  start: number
  end: number
  text: string
}

/** Vrai si la coupure sépare deux moitiés qui vont ensemble (emoji, retour à la ligne Windows). */
function splitsPair(text: string, at: number): boolean {
  const pair = text.slice(at - 1, at + 1)
  return at > 0 && (pair === '\r\n' || /^[\ud800-\udbff][\udc00-\udfff]$/.test(pair))
}

/** null si les deux textes sont identiques. */
export function textChange(before: string, after: string): TextChange | null {
  if (before === after) return null
  const shortest = Math.min(before.length, after.length)
  let start = 0
  while (start < shortest && before[start] === after[start]) start += 1
  while (splitsPair(before, start) || splitsPair(after, start)) start -= 1
  let tail = 0
  while (
    tail < shortest - start &&
    before[before.length - 1 - tail] === after[after.length - 1 - tail]
  )
    tail += 1
  while (
    tail > 0 &&
    (splitsPair(before, before.length - tail) || splitsPair(after, after.length - tail))
  )
    tail -= 1
  return { start, end: before.length - tail, text: after.slice(start, after.length - tail) }
}
