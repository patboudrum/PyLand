// Règles d'affichage des leçons (fonctions pures, sans dépendance).

import type { LessonProblem } from './lessons'

/** Durée lisible : « 10 min », « 1 h », « 1 h 05 ». Vide si la durée est inconnue. */
export function formatDuration(minutes: number | null): string {
  if (minutes === null) return ''
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`
}

/** Résumé des problèmes du dossier des leçons : « 2 erreurs, 1 avertissement ». Vide s'il n'y en a pas. */
export function describeProblems(problems: LessonProblem[]): string {
  const errors = problems.filter((p) => p.level === 'erreur').length
  const warnings = problems.length - errors
  const parts: string[] = []
  if (errors > 0) parts.push(`${errors} ${errors > 1 ? 'erreurs' : 'erreur'}`)
  if (warnings > 0) parts.push(`${warnings} ${warnings > 1 ? 'avertissements' : 'avertissement'}`)
  return parts.join(', ')
}
