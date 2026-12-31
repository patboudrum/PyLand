// Jours d'apprentissage (étape 13B). Fonctions pures.
//
// Un jour compte dès qu'une vérification réussit (une leçon ou une étape de projet, même déjà
// réussie). Le total ne baisse jamais. Quand une série s'arrête, on n'en parle plus : aucun reproche.
// Un jour est une date de l'ordinateur de l'élève, écrite « 2026-12-31 » (l'ordre du texte est donc
// celui du calendrier).

export const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** Le jour de `date`, à l'heure de l'ordinateur (pas en temps universel). */
export function localDay(date: Date): string {
  const two = (n: number): string => String(n).padStart(2, '0')
  const year = String(date.getFullYear()).padStart(4, '0')
  return `${year}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

/** La veille. Calcul en temps universel : un changement d'heure ne peut pas faire sauter un jour. */
function dayBefore(day: string): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() - 1)
  return date.toISOString().slice(0, 10)
}

export interface LearningDays {
  /** Jours de suite, jusqu'à aujourd'hui ou hier (la journée n'est pas finie). 0 : pas de série. */
  streak: number
  /** Nombre de jours en tout. */
  total: number
}

export function countLearningDays(days: readonly string[], today: string): LearningDays {
  const known = new Set(days)
  let day = known.has(today) ? today : dayBefore(today)
  let streak = 0
  while (known.has(day)) {
    streak++
    day = dayBefore(day)
  }
  return { streak, total: known.size }
}

/** Phrase de la carte du parcours, ou `null` tant qu'aucun jour ne compte. */
export function describeLearningDays({ streak, total }: LearningDays): string | null {
  if (total === 0) return null
  if (total === 1) return '1 jour d’apprentissage'
  if (streak < 2) return `${total} jours d’apprentissage`
  if (streak === total) return `${total} jours d’apprentissage de suite`
  return `${streak} jours de suite, ${total} jours d’apprentissage en tout`
}
