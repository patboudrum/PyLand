// Badges (étape 13C). Fonctions pures.
//
// Un badge se gagne au moment d'une réussite, dans le processus principal, puis reste acquis pour de
// bon : ajouter des leçons plus tard ne le retire pas. Demander de l'aide n'en fait jamais perdre.

import type { ChapterSummary, LessonCatalog, LessonSummary } from './lessons'
import type { ProgressSnapshot } from './progress'

/** Essais ratés avant la réussite, pour « Persévérant ». */
export const PERSEVERANCE_CHECKS = 5
/** Jours d'apprentissage en tout, pour « Régulier ». */
export const REGULAR_DAYS = 7

/** Les badges, dans l'ordre d'affichage. Ne jamais changer un `id` : il est enregistré. */
export const BADGES = [
  { id: 'premier-pas', name: 'Premier pas', goal: 'Réussir une première leçon' },
  {
    id: 'bases-solides',
    name: 'Bases solides',
    goal: 'Réussir toutes les leçons des chapitres 1 à 7'
  },
  { id: 'batisseur', name: 'Bâtisseur', goal: 'Terminer un premier projet' },
  { id: 'detective', name: 'Détective', goal: 'Réussir la leçon du pas à pas' },
  {
    id: 'archiviste',
    name: 'Archiviste',
    goal: 'Réussir toutes les leçons sur les fichiers et les bases de données'
  },
  {
    id: 'perseverant',
    name: 'Persévérant',
    goal: `Réussir une leçon après au moins ${PERSEVERANCE_CHECKS} essais ratés`
  },
  { id: 'regulier', name: 'Régulier', goal: `Apprendre ${REGULAR_DAYS} jours en tout` },
  { id: 'parcours-complet', name: 'Parcours complet', goal: 'Réussir toutes les leçons' }
] as const

export type BadgeId = (typeof BADGES)[number]['id']

export function isBadgeId(value: unknown): value is BadgeId {
  return BADGES.some((badge) => badge.id === value)
}

const BASICS = [1, 2, 3, 4, 5, 6, 7]
const ARCHIVES = [14, 15]

const chapterNumber = (chapter: ChapterSummary): number => Number.parseInt(chapter.id, 10)

/** Badges mérités d'après la progression, déjà enregistrés ou non. */
export function deservedBadges(
  catalog: LessonCatalog,
  progress: Pick<ProgressSnapshot, 'lessons' | 'learningDays'>
): BadgeId[] {
  const { chapters } = catalog
  const { lessons, learningDays } = progress
  const all = chapters.flatMap((c) => c.lessons)
  const passed = (l: LessonSummary): boolean => lessons[l.id]?.validated === true
  const validated = Object.values(lessons).filter((l) => l.validated)
  // Une leçon illisible est absente de la liste : on ne peut alors pas dire « toutes les leçons ».
  const complete = catalog.problems.every((p) => p.level !== 'erreur')
  const allPassed = (list: readonly LessonSummary[]): boolean =>
    complete && list.length > 0 && list.every(passed)
  const chaptersPassed = (numbers: readonly number[]): boolean =>
    numbers.every((n) =>
      allPassed(chapters.filter((c) => chapterNumber(c) === n).flatMap((c) => c.lessons))
    )

  const deserved: Record<BadgeId, boolean> = {
    'premier-pas': validated.length > 0,
    'bases-solides': chaptersPassed(BASICS),
    batisseur: all.some((l) => l.stageCount !== null && passed(l)),
    detective: all.some((l) => l.unlocks.includes('pas-a-pas') && passed(l)),
    archiviste: chaptersPassed(ARCHIVES),
    perseverant: validated.some((l) => (l.failedChecks ?? 0) >= PERSEVERANCE_CHECKS),
    regulier: learningDays.length >= REGULAR_DAYS,
    'parcours-complet': allPassed(all)
  }
  return BADGES.map((b) => b.id).filter((id) => deserved[id])
}

/** « Nouveau badge : Bâtisseur », ou `null` s'il n'y en a pas. */
export function describeNewBadges(ids: readonly BadgeId[]): string | null {
  const names = BADGES.filter((b) => ids.includes(b.id)).map((b) => b.name)
  if (names.length === 0) return null
  return `${names.length > 1 ? 'Nouveaux badges' : 'Nouveau badge'} : ${names.join(', ')}`
}
