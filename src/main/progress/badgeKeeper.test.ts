import { mkdtemp, rm } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { createLessonReader } from '../lessons/lessonReader'
import { awardBadges } from './badgeKeeper'
import { createProgressService, type ProgressService } from './progressService'

let dir: string
const opened: ProgressService[] = []
const reader = createLessonReader(join(process.cwd(), 'lecons'))

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'pyland-badges-test-'))
})
afterAll(async () => {
  for (const service of opened) service.close()
  await rm(dir, { recursive: true, force: true })
})

const open = (name: string): ProgressService => {
  const service = createProgressService({ dbPath: join(dir, name) })
  opened.push(service)
  return service
}

// Avec les vraies leçons du dépôt : les chapitres et la leçon du pas à pas visés existent bien.
// Tout le parcours est relu sept fois : lent quand les autres tests occupent le disque.
it('donne tous les badges du parcours réel, une seule fois', async () => {
  const progress = open('a.db')
  const { chapters } = await reader.list()
  const pass = (from: number, to: number): void => {
    for (const chapter of chapters) {
      const number = Number.parseInt(chapter.id, 10)
      if (number >= from && number <= to)
        chapter.lessons.forEach((l) => progress.markValidated(l.id))
    }
  }
  expect(await awardBadges(reader, progress)).toEqual([])
  pass(1, 7)
  expect(await awardBadges(reader, progress)).toEqual(['premier-pas', 'bases-solides', 'detective'])
  expect(await awardBadges(reader, progress)).toEqual([])
  pass(8, 8)
  expect(await awardBadges(reader, progress)).toEqual(['batisseur'])
  pass(9, 15)
  expect(await awardBadges(reader, progress)).toEqual(['archiviste'])
  pass(16, 99)
  expect(await awardBadges(reader, progress)).toEqual(['parcours-complet'])
}, 30_000)

it('un badge reste acquis quand le parcours change', async () => {
  const progress = open('b.db')
  progress.recordBadge('parcours-complet')
  await awardBadges(reader, progress)
  expect(progress.snapshot().badges).toEqual(['parcours-complet'])
})

it('une réinitialisation pendant la lecture des leçons ne laisse aucun badge', async () => {
  const progress = open('c.db')
  progress.markValidated('01-bases/01-premier-print')
  const pending = awardBadges(reader, progress)
  progress.resetAll()
  expect(await pending).toEqual([])
  expect(progress.snapshot().badges).toEqual([])
})
