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

  it('débloque chaque outil dans ses leçons, et nulle part ailleurs', async () => {
    const catalog = await reader.list()
    const unlocking = catalog.chapters
      .flatMap((chapter) => chapter.lessons)
      .filter((lesson) => lesson.unlocks.length > 0)
      .map((lesson) => [lesson.id, lesson.unlocks])
    expect(unlocking).toEqual([
      ['05-boucles/04-pas-a-pas', ['pas-a-pas']],
      ['20-concepteur/01-dessiner-fenetre', ['concepteur']],
      ['20-concepteur/02-carnet-fenetre', ['concepteur']]
    ])
  })

  // Le lecteur relit tout le dossier à chaque leçon : la durée grandit avec leur nombre.
  it('permet de lire chaque leçon listée', async () => {
    const catalog = await reader.list()
    const ids = catalog.chapters.flatMap((chapter) => chapter.lessons.map((lesson) => lesson.id))
    // Quelques leçons à la fois : bien plus rapide quand les autres tests occupent le disque.
    const queue = [...ids]
    const readable: string[] = []
    const readNext = async (): Promise<void> => {
      for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
        if ((await reader.get(id)).ok) readable.push(id)
      }
    }
    await Promise.all(Array.from({ length: 6 }, readNext))
    expect(readable.sort()).toEqual([...ids].sort())
  }, 30_000)
})
