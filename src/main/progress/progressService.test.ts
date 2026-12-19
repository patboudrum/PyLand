import { DatabaseSync } from 'node:sqlite'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'fs/promises'
import { existsSync, mkdirSync, readdirSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, createProgressService, type ProgressService } from './progressService'

let base: string
let dir: string
let counter = 0
const opened: ProgressService[] = []

beforeAll(async () => {
  base = await mkdtemp(join(tmpdir(), 'pyland-progress-test-'))
})

afterAll(async () => {
  for (const service of opened) service.close()
  await rm(base, { recursive: true, force: true })
})

beforeEach(() => {
  dir = join(base, `d${++counter}`)
})

const dbPath = (): string => join(dir, 'progression.db')

function open(
  overrides: Partial<Parameters<typeof createProgressService>[0]> = {}
): ProgressService {
  const service = createProgressService({ dbPath: dbPath(), ...overrides })
  opened.push(service)
  return service
}

/** Ouvre, écrit, ferme, rouvre : ce qui est lu vient bien du fichier. */
function reopen(service: ProgressService): ProgressService {
  service.close()
  return open()
}

const A = '01-bases/01-premier-print'
const B = '01-bases/02-plusieurs-lignes'

describe('progression : création et enregistrement', () => {
  it('crée le fichier (et son dossier) avec le schéma à jour, et part de rien', () => {
    const service = open()
    expect(service.persistent).toBe(true)
    expect(service.snapshot()).toEqual({ lessons: {}, lastLessonId: null, warning: null })
    service.close()
    expect(existsSync(dbPath())).toBe(true)
    const raw = new DatabaseSync(dbPath())
    expect(
      (raw.prepare('PRAGMA user_version').get() as { user_version: number }).user_version
    ).toBe(MIGRATIONS.length)
    raw.close()
  })

  it('une leçon réussie est retrouvée après fermeture et réouverture', () => {
    const service = open()
    service.markValidated(A)
    expect(service.snapshot().lessons[A]).toEqual({
      validated: true,
      hintsUsed: 0,
      solutionViewed: false
    })
    expect(reopen(service).snapshot().lessons[A].validated).toBe(true)
  })

  it('noter deux fois une réussite ne change rien (la date de première réussite est gardée)', () => {
    let tick = 0
    const now = (): Date => new Date(Date.UTC(2026, 11, 19, 12, 0, tick++))
    const service = open({ now })
    service.markValidated(A)
    service.markValidated(A)
    service.close()
    const raw = new DatabaseSync(dbPath())
    const rows = raw.prepare('SELECT validated_at FROM lesson_progress').all() as {
      validated_at: string
    }[]
    expect(rows).toEqual([{ validated_at: '2026-12-19T12:00:00.000Z' }])
    raw.close()
  })

  it('garde le plus grand numéro d’indice, jamais moins', () => {
    const service = open()
    service.recordHint(A, 2)
    service.recordHint(A, 1)
    expect(service.snapshot().lessons[A].hintsUsed).toBe(2)
    const again = reopen(service)
    expect(again.snapshot().lessons[A].hintsUsed).toBe(2)
    again.recordHint(A, 3)
    expect(reopen(again).snapshot().lessons[A].hintsUsed).toBe(3)
  })

  it('note la solution vue sans effacer le reste, et les leçons restent indépendantes', () => {
    const service = open()
    service.recordHint(A, 3)
    service.markValidated(A)
    service.recordSolutionViewed(A)
    service.recordHint(B, 1)
    const again = reopen(service).snapshot()
    expect(again.lessons[A]).toEqual({ validated: true, hintsUsed: 3, solutionViewed: true })
    expect(again.lessons[B]).toEqual({ validated: false, hintsUsed: 1, solutionViewed: false })
  })

  it('retient la dernière leçon ouverte, d’une ouverture à l’autre', () => {
    const service = open()
    service.recordOpened(A)
    service.recordOpened(B)
    const again = reopen(service)
    expect(again.snapshot().lastLessonId).toBe(B)
    // Ouvrir une leçon ne la compte ni comme réussie ni comme aidée.
    expect(again.snapshot().lessons[B]).toEqual({
      validated: false,
      hintsUsed: 0,
      solutionViewed: false
    })
  })

  it('ignore les identifiants mal formés et les numéros d’indice absurdes (rien n’est écrit)', () => {
    const service = open()
    for (const bad of ['', '../x', '01-bases', '01-bases/../x', 'a/b', 'x'.repeat(300)]) {
      service.markValidated(bad)
      service.recordHint(bad, 1)
      service.recordSolutionViewed(bad)
      service.recordOpened(bad)
    }
    for (const bad of [0, -1, 1.5, NaN, 1000]) service.recordHint(A, bad)
    service.markValidated(undefined as unknown as string)
    expect(service.snapshot()).toEqual({ lessons: {}, lastLessonId: null, warning: null })
    service.close()
    const raw = new DatabaseSync(dbPath())
    expect(raw.prepare('SELECT COUNT(*) AS n FROM lesson_progress').get()).toEqual({ n: 0 })
    raw.close()
  })

  it('une leçon qui n’existe plus reste dans la base (rien n’est supprimé)', () => {
    const service = open()
    service.markValidated('09-ancien/01-disparue')
    expect(reopen(service).snapshot().lessons['09-ancien/01-disparue'].validated).toBe(true)
  })

  it('après close(), l’état en mémoire reste cohérent et rien ne plante', () => {
    const service = open()
    service.close()
    service.markValidated(A)
    expect(service.snapshot().lessons[A].validated).toBe(true)
    service.close()
  })
})

describe('progression : évolution du schéma', () => {
  it('migre un ancien fichier vers la version suivante sans rien perdre', () => {
    const v1 = open()
    v1.markValidated(A)
    v1.recordHint(A, 2)
    v1.recordOpened(B)
    v1.close()

    const migrations = [
      ...MIGRATIONS,
      'ALTER TABLE lesson_progress ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0;'
    ]
    const v2 = open({ migrations })
    expect(v2.snapshot().lessons[A]).toEqual({
      validated: true,
      hintsUsed: 2,
      solutionViewed: false
    })
    expect(v2.snapshot().lastLessonId).toBe(B)
    expect(v2.snapshot().warning).toBeNull()
    v2.close()

    const raw = new DatabaseSync(dbPath())
    expect(
      (raw.prepare('PRAGMA user_version').get() as { user_version: number }).user_version
    ).toBe(2)
    expect(() => raw.prepare('SELECT attempts FROM lesson_progress').all()).not.toThrow()
    raw.close()
  })

  it('une migration qui échoue est annulée entièrement : la base reste dans l’ancienne version, utilisable en mémoire', () => {
    const v1 = open()
    v1.markValidated(A)
    v1.close()
    const broken = [
      ...MIGRATIONS,
      'ALTER TABLE lesson_progress ADD COLUMN ok INTEGER; ALTER TABLE table_inconnue ADD COLUMN x;'
    ]
    const service = open({ migrations: broken })
    expect(service.persistent).toBe(false)
    expect(service.snapshot().warning).toContain('ne peut pas être enregistrée')
    service.close()
    // Le fichier n'a pas été déplacé et reste en version 1, avec ses données et sans colonne à moitié ajoutée.
    const raw = new DatabaseSync(dbPath())
    expect(
      (raw.prepare('PRAGMA user_version').get() as { user_version: number }).user_version
    ).toBe(1)
    expect(raw.prepare('SELECT lesson_id FROM lesson_progress').all()).toHaveLength(1)
    expect(() => raw.prepare('SELECT ok FROM lesson_progress').all()).toThrow()
    raw.close()
    expect(readdirSyncNames()).toEqual(['progression.db'])
  })

  it('un fichier d’une version plus récente n’est pas touché : mémoire seule, avec avertissement', async () => {
    const first = open()
    first.markValidated(A)
    first.close()
    const raw = new DatabaseSync(dbPath())
    raw.exec('PRAGMA user_version = 99')
    raw.close()
    const before = await readFile(dbPath())

    const service = open()
    expect(service.persistent).toBe(false)
    expect(service.snapshot().warning).toContain('version plus récente')
    // Elle fonctionne quand même pour la session.
    service.markValidated(B)
    expect(service.snapshot().lessons[B].validated).toBe(true)
    service.close()

    expect(await readFile(dbPath())).toEqual(before)
    expect(readdirSyncNames()).toEqual(['progression.db'])
  })
})

/** Noms des fichiers du dossier de la base du test en cours. */
function readdirSyncNames(): string[] {
  return readdirSync(dir).sort()
}

describe('progression : pannes', () => {
  it('un fichier abîmé est mis de côté, jamais supprimé, et une base neuve est créée', async () => {
    const first = open()
    first.markValidated(A)
    first.close()
    await writeFile(dbPath(), 'ceci n’est pas une base de données '.repeat(50))
    const garbage = await readFile(dbPath())

    const service = open()
    expect(service.persistent).toBe(true)
    expect(service.snapshot().warning).toContain('abîmé')
    expect(service.snapshot().lessons).toEqual({})

    const names = await readdir(dir)
    const aside = names.find((n) => n.startsWith('progression.db.abime-'))
    expect(aside).toBeDefined()
    expect(service.snapshot().warning).toContain(aside)
    expect(await readFile(join(dir, aside!))).toEqual(garbage)

    // La nouvelle base fonctionne et se souvient.
    service.markValidated(B)
    const again = reopen(service)
    expect(again.snapshot().lessons[B].validated).toBe(true)
    expect(again.snapshot().warning).toBeNull()
  })

  it('un fichier vide ou tronqué est traité comme une base neuve ou abîmée, sans planter', async () => {
    mkdirSync(dir, { recursive: true })
    await writeFile(dbPath(), '')
    const empty = open()
    expect(empty.persistent).toBe(true)
    empty.markValidated(A)
    const reread = reopen(empty)
    expect(reread.snapshot().lessons[A].validated).toBe(true)
    reread.close() // sous Windows, un fichier ouvert ne peut pas être remplacé ni déplacé

    await writeFile(dbPath(), 'abc')
    const short = open()
    expect(short.persistent).toBe(true)
    expect(short.snapshot().warning).toContain('abîmé')
  })

  it('un dossier impossible à créer : mémoire seule, avertissement, aucune exception', async () => {
    await writeFile(join(base, 'un-fichier'), 'x')
    // Le « dossier » de la base est en réalité un fichier.
    const service = createProgressService({ dbPath: join(base, 'un-fichier', 'progression.db') })
    opened.push(service)
    expect(service.persistent).toBe(false)
    expect(service.snapshot().warning).toContain('ne peut pas être enregistrée')
    service.markValidated(A)
    service.recordHint(A, 1)
    service.recordOpened(A)
    expect(service.snapshot().lessons[A]).toMatchObject({ validated: true, hintsUsed: 1 })
  })

  it('un dossier à la place du fichier de base n’est pas déplacé : mémoire seule', async () => {
    mkdirSync(dbPath(), { recursive: true })
    const service = open()
    expect(service.persistent).toBe(false)
    expect(service.snapshot().warning).toContain('ne peut pas être enregistrée')
    expect(readdirSyncNames()).toEqual(['progression.db'])
  })

  it('une écriture impossible (base verrouillée par un autre programme) ne perd rien et prévient', () => {
    const service = open({ busyTimeoutMs: 30 })
    service.markValidated(A)

    // Un autre programme tient la base verrouillée.
    const other = new DatabaseSync(dbPath())
    other.exec('BEGIN EXCLUSIVE')
    service.recordHint(A, 2)
    service.markValidated(B)
    other.exec('ROLLBACK')
    other.close()

    // Pour la session, tout est là.
    expect(service.snapshot().lessons[A]).toMatchObject({ validated: true, hintsUsed: 2 })
    expect(service.snapshot().lessons[B].validated).toBe(true)
    expect(service.snapshot().warning).toContain('n’a pas pu être enregistrée')

    // Le fichier garde ce qui avait été écrit avant la panne, et pas le reste.
    service.close()
    const again = open().snapshot()
    expect(again.lessons[A].validated).toBe(true)
    expect(again.lessons[A].hintsUsed).toBe(0)
    expect(again.lessons[B]).toBeUndefined()
  })

  it('une valeur absurde dans la base (nombre d’indices, dernière leçon) est assainie à la lecture', () => {
    const first = open()
    first.close()
    const raw = new DatabaseSync(dbPath())
    raw.exec(
      `INSERT INTO lesson_progress (lesson_id, hints_used, solution_viewed) VALUES ('${A}', 123456, 7);
       INSERT INTO app_state (key, value) VALUES ('last_lesson', '../../etc/passwd');`
    )
    raw.close()
    const snapshot = open().snapshot()
    expect(snapshot.lessons[A]).toEqual({ validated: false, hintsUsed: 99, solutionViewed: false })
    expect(snapshot.lastLessonId).toBeNull()
  })
})
