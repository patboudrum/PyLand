import { describe, expect, it } from 'vitest'
import { buildCourseMap, describePassed, describeStage } from './courseMap'
import type { ChapterSummary, LessonSummary } from './lessons'
import { NO_LESSON_PROGRESS, type LessonProgress } from './progress'

const lesson = (id: string, stageCount: number | null = null): LessonSummary => ({
  id,
  title: id,
  durationMinutes: null,
  unlocks: [],
  stageCount
})
const chapter = (id: string, ...names: string[]): ChapterSummary => ({
  id,
  title: id,
  description: '',
  lessons: names.map((n) => lesson(`${id}/${n}`))
})
const CHAPTERS = [chapter('01-a', '01-x', '02-y'), chapter('02-b', '01-x', '02-y')]
const [A1, A2, B1, B2] = CHAPTERS.flatMap((c) => c.lessons.map((l) => l.id))
const passed = (...ids: string[]): Record<string, LessonProgress> =>
  Object.fromEntries(ids.map((id) => [id, { ...NO_LESSON_PROGRESS, validated: true }]))
const map = (
  lessons: Record<string, LessonProgress>,
  last: string | null = null,
  current: string | null = null
): ReturnType<typeof buildCourseMap> => buildCourseMap(CHAPTERS, lessons, last, current)

describe('buildCourseMap', () => {
  it('compte les leçons réussies, en tout et par chapitre', () => {
    const result = map(passed(A1, A2, B1))
    expect([result.passed, result.total]).toEqual([3, 4])
    expect(result.chapters.map((c) => [c.passed, c.total, c.done])).toEqual([
      [2, 2, true],
      [1, 2, false]
    ])
  })

  it('ignore une leçon réussie qui n’existe plus', () => {
    expect(map(passed('09-vieux/01-x')).passed).toBe(0)
  })

  it('propose la première leçon au tout début', () => {
    expect(map({})).toMatchObject({ fresh: true, next: { id: A1 } })
    expect(map({ [A1]: NO_LESSON_PROGRESS }, A1).fresh).toBe(false)
  })

  it('propose la leçon où l’élève s’est arrêté, puis la suivante non réussie', () => {
    expect(map({ [B1]: NO_LESSON_PROGRESS }, B1).next?.id).toBe(B1)
    expect(map(passed(A1, A2), A1).next?.id).toBe(B1)
    expect(map(passed(A1), B2, A1).next?.id).toBe(A2) // la leçon ouverte passe avant la dernière notée
  })

  it('revient à une leçon sautée quand il n’y a plus rien après', () => {
    expect(map(passed(A1, B1, B2), B2).next?.id).toBe(A2)
  })

  it('ne propose plus rien quand tout est réussi', () => {
    expect(map(passed(A1, A2, B1, B2), B2).next).toBeNull()
  })

  it('part du début si la dernière leçon n’existe plus', () => {
    expect(map(passed(A1), '09-vieux/01-x').next?.id).toBe(A2)
  })

  it('replie les chapitres terminés, sauf celui de la leçon ouverte', () => {
    const folded = (current: string | null): boolean[] =>
      map(passed(A1, A2), null, current).chapters.map((c) => !c.openByDefault)
    expect(folded(null)).toEqual([true, false])
    expect(folded(B1)).toEqual([true, false])
    expect(folded(A1)).toEqual([false, false])
  })
})

describe('textes', () => {
  it('accorde le nombre de leçons', () => {
    expect([0, 1, 2].map((n) => describePassed(n, 45))).toEqual([
      '0 leçon réussie sur 45',
      '1 leçon réussie sur 45',
      '2 leçons réussies sur 45'
    ])
  })

  it('donne l’étape d’un projet commencé seulement', () => {
    const project = lesson('08-p/01-x', 3)
    expect(describeStage(project, undefined)).toBeNull()
    expect(describeStage(project, NO_LESSON_PROGRESS)).toBe('étape 1 sur 3')
    expect(describeStage(project, { ...NO_LESSON_PROGRESS, stagesPassed: 2 })).toBe('étape 3 sur 3')
    // Un projet raccourci depuis : jamais « étape 5 sur 3 ».
    expect(describeStage(project, { ...NO_LESSON_PROGRESS, stagesPassed: 4 })).toBe('étape 3 sur 3')
    expect(describeStage(project, { ...NO_LESSON_PROGRESS, validated: true })).toBeNull()
    expect(describeStage(lesson('01-a/01-x'), NO_LESSON_PROGRESS)).toBeNull()
  })
})
