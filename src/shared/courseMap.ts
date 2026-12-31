// Carte du parcours (étape 13A) : ce que montre la liste des leçons. Fonctions pures.
//
// Tout se déduit de la progression déjà enregistrée ; rien de nouveau n'est gardé. Aucune leçon
// n'est verrouillée : la carte situe l'élève, elle ne l'empêche jamais d'aller ailleurs.

import type { ChapterSummary, LessonSummary } from './lessons'
import type { LessonProgress } from './progress'

type Lessons = Readonly<Record<string, LessonProgress>>

export interface ChapterView {
  chapter: ChapterSummary
  passed: number
  total: number
  /** Toutes les leçons du chapitre sont réussies. */
  done: boolean
  /** Déplié tant que l'élève n'a pas choisi : terminé et sans la leçon ouverte → replié. */
  openByDefault: boolean
}

export interface CourseMap {
  passed: number
  total: number
  /** Leçon proposée par le bouton ; `null` quand tout est réussi. */
  next: LessonSummary | null
  /** L'élève n'a encore ouvert aucune leçon de la liste. */
  fresh: boolean
  chapters: ChapterView[]
}

/**
 * Leçon à proposer : celle où l'élève s'est arrêté si elle n'est pas réussie, sinon la première non
 * réussie **après** elle, sinon la première non réussie du parcours (il en a sauté).
 */
function nextLesson(
  all: readonly LessonSummary[],
  lessons: Lessons,
  lastLessonId: string | null
): LessonSummary | null {
  const last = all.findIndex((l) => l.id === lastLessonId)
  const toDo = (l: LessonSummary): boolean => !lessons[l.id]?.validated
  return all.slice(Math.max(last, 0)).find(toDo) ?? all.find(toDo) ?? null
}

/** `lastLessonId` : dernière leçon ouverte ; `currentId` : leçon ouverte en ce moment. */
export function buildCourseMap(
  chapters: readonly ChapterSummary[],
  lessons: Lessons,
  lastLessonId: string | null,
  currentId: string | null
): CourseMap {
  const all = chapters.flatMap((c) => c.lessons)
  const count = (list: readonly LessonSummary[]): number =>
    list.filter((l) => lessons[l.id]?.validated).length
  return {
    passed: count(all),
    total: all.length,
    next: nextLesson(all, lessons, currentId ?? lastLessonId),
    fresh: currentId === null && !all.some((l) => l.id in lessons),
    chapters: chapters.map((chapter) => {
      const passed = count(chapter.lessons)
      const total = chapter.lessons.length
      const done = total > 0 && passed === total
      const holdsCurrent = chapter.lessons.some((l) => l.id === currentId)
      return { chapter, passed, total, done, openByDefault: !done || holdsCurrent }
    })
  }
}

/** « 12 leçons réussies sur 45 » (en français, 0 est au singulier). */
export function describePassed(passed: number, total: number): string {
  return passed > 1
    ? `${passed} leçons réussies sur ${total}`
    : `${passed} leçon réussie sur ${total}`
}

/** « étape 2 sur 4 » pour un projet commencé et pas encore terminé, sinon `null`. */
export function describeStage(
  lesson: LessonSummary,
  progress: LessonProgress | undefined
): string | null {
  if (lesson.stageCount === null || !progress || progress.validated) return null
  const stage = Math.min((progress.stagesPassed ?? 0) + 1, lesson.stageCount)
  return `étape ${stage} sur ${lesson.stageCount}`
}
