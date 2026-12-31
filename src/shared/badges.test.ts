import { describe, expect, it } from 'vitest'
import { BADGES, deservedBadges, describeNewBadges, type BadgeId } from './badges'
import type { ChapterSummary, LessonCatalog } from './lessons'
import { NO_LESSON_PROGRESS, type LessonProgress } from './progress'

/** Un parcours réduit : une leçon par chapitre de 1 à 17, deux au chapitre 5, projet au chapitre 8. */
const chapters: ChapterSummary[] = Array.from({ length: 17 }, (_, i) => {
  const id = `${String(i + 1).padStart(2, '0')}-chapitre`
  const lesson = (name: string): ChapterSummary['lessons'][number] => ({
    id: `${id}/${name}`,
    title: name,
    durationMinutes: null,
    unlocks: name === '02-outil' ? ['pas-a-pas'] : [],
    stageCount: i + 1 === 8 ? 3 : null
  })
  const lessons = [lesson('01-a'), ...(i + 1 === 5 ? [lesson('02-outil')] : [])]
  return { id, title: id, description: '', lessons }
})
const catalog: LessonCatalog = { chapters, problems: [] }
const DONE: LessonProgress = { ...NO_LESSON_PROGRESS, validated: true }

const badges = (
  lessons: Record<string, LessonProgress>,
  days = 0,
  from: LessonCatalog = catalog
): BadgeId[] =>
  deservedBadges(from, { lessons, learningDays: Array.from({ length: days }, (_, i) => String(i)) })

const passed = (...numbers: number[]): Record<string, LessonProgress> =>
  Object.fromEntries(
    chapters
      .filter((_, i) => numbers.includes(i + 1))
      .flatMap((c) => c.lessons.map((l) => [l.id, DONE]))
  )
const ALL = chapters.map((_, i) => i + 1)

describe('badges mérités', () => {
  it('aucun au départ, ni pour une leçon seulement ouverte', () => {
    expect(badges({})).toEqual([])
    expect(badges({ '01-chapitre/01-a': NO_LESSON_PROGRESS })).toEqual([])
  })

  it('Premier pas à la première leçon', () => {
    expect(badges(passed(1))).toEqual(['premier-pas'])
  })

  it('Bases solides demande les sept premiers chapitres en entier', () => {
    expect(badges(passed(1, 2, 3, 4, 5, 6))).not.toContain('bases-solides')
    const incomplete = passed(1, 2, 3, 4, 5, 6, 7)
    delete incomplete['05-chapitre/01-a']
    expect(badges(incomplete)).not.toContain('bases-solides')
    expect(badges(passed(1, 2, 3, 4, 5, 6, 7))).toContain('bases-solides')
  })

  it('Bâtisseur au premier projet terminé, pas à une étape', () => {
    const id = '08-chapitre/01-a'
    expect(badges({ [id]: { ...NO_LESSON_PROGRESS, stagesPassed: 2 } })).toEqual([])
    expect(badges(passed(8))).toEqual(['premier-pas', 'batisseur'])
  })

  it('Détective avec la leçon du pas à pas', () => {
    expect(badges({ '05-chapitre/02-outil': DONE })).toContain('detective')
    expect(badges({ '05-chapitre/01-a': DONE })).not.toContain('detective')
  })

  it('Archiviste demande les fichiers et les bases de données', () => {
    expect(badges(passed(14))).not.toContain('archiviste')
    expect(badges(passed(14, 15))).toContain('archiviste')
  })

  it('Persévérant : au moins 5 essais ratés, puis la réussite', () => {
    const id = '01-chapitre/01-a'
    expect(badges({ [id]: { ...DONE, failedChecks: 4 } })).not.toContain('perseverant')
    expect(badges({ [id]: { ...NO_LESSON_PROGRESS, failedChecks: 9 } })).toEqual([])
    expect(badges({ [id]: { ...DONE, failedChecks: 5 } })).toContain('perseverant')
  })

  it('Régulier : 7 jours en tout', () => {
    expect(badges({}, 6)).toEqual([])
    expect(badges({}, 7)).toEqual(['regulier'])
  })

  it('Parcours complet : toutes les leçons ; l’aide ouverte ne change rien', () => {
    expect(badges(passed(...ALL.slice(1)))).not.toContain('parcours-complet')
    const helped = Object.fromEntries(
      Object.keys(passed(...ALL)).map((id) => [id, { ...DONE, hintsUsed: 3, solutionViewed: true }])
    )
    expect(badges(helped)).toContain('parcours-complet')
  })

  it('une leçon illisible ne fait pas gagner « toutes les leçons » ; une liste vide non plus', () => {
    const broken: LessonCatalog = {
      chapters,
      problems: [{ level: 'erreur', where: 'x', message: 'x' }]
    }
    expect(badges(passed(...ALL), 0, broken)).toEqual(['premier-pas', 'batisseur', 'detective'])
    expect(badges(passed(1), 0, { chapters: [], problems: [] })).toEqual(['premier-pas'])
  })
})

it('annonce en une ligne, dans l’ordre des badges', () => {
  expect(describeNewBadges([])).toBeNull()
  expect(describeNewBadges(['batisseur'])).toBe('Nouveau badge : Bâtisseur')
  expect(describeNewBadges(['regulier', 'premier-pas'])).toBe(
    'Nouveaux badges : Premier pas, Régulier'
  )
  expect(BADGES).toHaveLength(8)
})
