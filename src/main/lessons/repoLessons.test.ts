import { join } from 'path'
import { describe, expect, it } from 'vitest'
import { createLessonReader } from './lessonReader'

// Les leçons livrées avec PyLand (dossier `lecons/` du dépôt) doivent toutes être valides.
describe('dossier lecons/ du dépôt', () => {
  const reader = createLessonReader(join(__dirname, '..', '..', '..', 'lecons'))

  it('ne contient aucun problème', async () => {
    const catalog = await reader.list()
    expect(catalog.problems).toEqual([])
    expect(catalog.chapters.length).toBeGreaterThan(0)
  })

  it('débloque le pas à pas dans sa leçon, et nulle part ailleurs', async () => {
    const catalog = await reader.list()
    const unlocking = catalog.chapters
      .flatMap((chapter) => chapter.lessons)
      .filter((lesson) => lesson.unlocks.length > 0)
      .map((lesson) => [lesson.id, lesson.unlocks])
    expect(unlocking).toEqual([['05-boucles/04-pas-a-pas', ['pas-a-pas']]])
  })

  // Le lecteur relit tout le dossier à chaque leçon : la durée grandit avec leur nombre.
  it('permet de lire chaque leçon listée', async () => {
    const catalog = await reader.list()
    for (const chapter of catalog.chapters) {
      for (const lesson of chapter.lessons) {
        const result = await reader.get(lesson.id)
        expect(result.ok, lesson.id).toBe(true)
      }
    }
  }, 30_000)
})
