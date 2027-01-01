// Outils qui apparaissent avec les leçons (étape 11B). Fonctions pures, sans dépendance.
//
// Rien n'est enregistré pour un outil : son déblocage se déduit de la progression, qui retient déjà
// les leçons ouvertes et réussies. Il reste donc acquis, et « Réinitialiser » l'efface aussi.

import type { ChapterSummary } from './lessons'
import type { AppMode } from './mode'
import type { LessonProgress } from './progress'

/** Noms acceptés dans le champ `debloque` de `meta.yaml`. */
export const TOOLS = ['pas-a-pas', 'concepteur'] as const
export type ToolId = (typeof TOOLS)[number]

export function isToolId(value: unknown): value is ToolId {
  return TOOLS.includes(value as ToolId)
}

/**
 * L'élève a débloqué l'outil : il a ouvert une leçon qui le présente, ou réussi une leçon placée
 * après elle. Si aucune leçon ne le présente (absente ou illisible), il est débloqué : une panne ne
 * doit jamais cacher un outil.
 */
export function isToolUnlocked(
  tool: ToolId,
  chapters: readonly ChapterSummary[],
  progress: Readonly<Record<string, LessonProgress>>
): boolean {
  const lessons = chapters.flatMap((chapter) => chapter.lessons)
  const first = lessons.findIndex((lesson) => lesson.unlocks.includes(tool))
  if (first === -1) return true
  return lessons.some(
    (lesson, i) =>
      // Une leçon ouverte a une trace dans la progression, même si rien d'autre n'est noté.
      (lesson.unlocks.includes(tool) && progress[lesson.id] !== undefined) ||
      (i > first && progress[lesson.id]?.validated === true)
  )
}

/** En mode Créer, tous les outils sont visibles. `unlocked` : null tant qu'on ne le sait pas. */
export function isToolVisible(mode: AppMode, unlocked: boolean | null): boolean {
  return mode === 'creer' || unlocked === true
}
