import { DatabaseSync } from 'node:sqlite'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'fs/promises'
import { existsSync, mkdirSync, readdirSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { BadgeId } from '../../shared/badges'
import { MAX_DRAFT_LENGTH } from '../../shared/progress'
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
    expect(service.snapshot()).toEqual({
      lessons: {},
      lastLessonId: null,
      mode: null,
      learningDays: [],
      badges: [],
      warning: null
    })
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
    expect(service.snapshot()).toEqual({
      lessons: {},
      lastLessonId: null,
      mode: null,
      learningDays: [],
      badges: [],
      warning: null
    })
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
  it('migre un ancien fichier (version 1, sans brouillons) vers la version actuelle sans rien perdre', () => {
    // Un fichier tel que l'écrivait PyLand 7B : schéma version 1, avec des données.
    mkdirSync(dir, { recursive: true })
    const old = new DatabaseSync(dbPath())
    old.exec(MIGRATIONS[0])
    old.exec('PRAGMA user_version = 1')
    old.exec(
      `INSERT INTO lesson_progress (lesson_id, validated_at, hints_used) VALUES ('${A}', '2026-12-19T10:00:00.000Z', 2);
       INSERT INTO app_state (key, value) VALUES ('last_lesson', '${B}');`
    )
    old.close()
    const raw1 = new DatabaseSync(dbPath())
    expect(() => raw1.prepare('SELECT * FROM lesson_drafts').all()).toThrow()
    raw1.close()

    const now = open()
    expect(now.snapshot().lessons[A]).toEqual({
      validated: true,
      hintsUsed: 2,
      solutionViewed: false
    })
    expect(now.snapshot().lastLessonId).toBe(B)
    expect(now.snapshot().warning).toBeNull()
    // La nouvelle table fonctionne.
    expect(now.saveDraft(A, 'x = 1\n')).toBe(true)
    expect(reopen(now).getDraft(A)).toBe('x = 1\n')
    now.close()

    const raw = new DatabaseSync(dbPath())
    expect(
      (raw.prepare('PRAGMA user_version').get() as { user_version: number }).user_version
    ).toBe(MIGRATIONS.length)
    raw.close()
  })

  it('une migration ajoutée plus tard se chaîne aux précédentes', () => {
    const first = open()
    first.markValidated(A)
    first.close()
    const migrations = [
      ...MIGRATIONS,
      'ALTER TABLE lesson_progress ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0;'
    ]
    const later = open({ migrations })
    expect(later.snapshot().lessons[A].validated).toBe(true)
    later.close()
    const raw = new DatabaseSync(dbPath())
    expect(
      (raw.prepare('PRAGMA user_version').get() as { user_version: number }).user_version
    ).toBe(MIGRATIONS.length + 1)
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
    // Le fichier n'a pas été déplacé et reste dans sa version, avec ses données et sans colonne à moitié ajoutée.
    const raw = new DatabaseSync(dbPath())
    expect(
      (raw.prepare('PRAGMA user_version').get() as { user_version: number }).user_version
    ).toBe(MIGRATIONS.length)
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

describe('progression : mode et brouillons (7C)', () => {
  it('mémorise le mode d’un lancement à l’autre, et ignore une valeur inconnue', () => {
    const service = open()
    expect(service.snapshot().mode).toBeNull()
    service.setMode('creer')
    service.setMode('nimporte' as 'creer')
    expect(service.snapshot().mode).toBe('creer')
    const again = reopen(service)
    expect(again.snapshot().mode).toBe('creer')
    again.setMode('apprendre')
    expect(reopen(again).snapshot().mode).toBe('apprendre')
  })

  it('un mode inconnu dans la base est ignoré à la lecture', () => {
    open().close()
    const raw = new DatabaseSync(dbPath())
    raw.exec("INSERT INTO app_state (key, value) VALUES ('mode', 'pirate')")
    raw.close()
    expect(open().snapshot().mode).toBeNull()
  })

  it('enregistre, relit, remplace et supprime le brouillon d’une leçon', () => {
    const service = open()
    expect(service.getDraft(A)).toBeNull()
    expect(service.saveDraft(A, 'print("a")\n')).toBe(true)
    expect(service.saveDraft(A, 'print("b")  # é\n')).toBe(true)
    expect(service.getDraft(A)).toBe('print("b")  # é\n')
    const again = reopen(service)
    expect(again.getDraft(A)).toBe('print("b")  # é\n')
    again.clearDraft(A)
    expect(again.getDraft(A)).toBeNull()
    expect(reopen(again).getDraft(A)).toBeNull()
  })

  it('un brouillon vide est un vrai brouillon (l’élève a tout effacé)', () => {
    const service = open()
    expect(service.saveDraft(A, '')).toBe(true)
    expect(reopen(service).getDraft(A)).toBe('')
  })

  it('les brouillons sont indépendants d’une leçon à l’autre et absents du résumé envoyé à l’interface', () => {
    const service = open()
    service.saveDraft(A, 'SECRET-A')
    service.saveDraft(B, 'SECRET-B')
    expect(JSON.stringify(service.snapshot())).not.toContain('SECRET')
    service.clearDraft(A)
    expect(service.getDraft(B)).toBe('SECRET-B')
  })

  it('refuse un brouillon trop long et un identifiant mal formé, sans rien écrire', () => {
    const service = open()
    expect(service.saveDraft(A, 'x'.repeat(MAX_DRAFT_LENGTH + 1))).toBe(false)
    expect(service.saveDraft('../x', 'a')).toBe(false)
    expect(service.saveDraft(A, 42 as unknown as string)).toBe(false)
    expect(service.getDraft('../x')).toBeNull()
    expect(service.getDraft(A)).toBeNull()
    expect(service.saveDraft(A, 'x'.repeat(MAX_DRAFT_LENGTH))).toBe(true)
    service.close()
    const raw = new DatabaseSync(dbPath())
    expect(raw.prepare('SELECT COUNT(*) AS n FROM lesson_drafts').get()).toEqual({ n: 1 })
    raw.close()
  })

  it('supprimer un brouillon qui n’existe pas ne fait rien', () => {
    const service = open()
    service.clearDraft(A)
    service.clearDraft('../x')
    expect(service.snapshot().warning).toBeNull()
  })

  it('en mémoire seule (dossier inaccessible), brouillon et mode fonctionnent pour la session', async () => {
    await writeFile(join(base, 'un-fichier-2'), 'x')
    const service = createProgressService({ dbPath: join(base, 'un-fichier-2', 'progression.db') })
    opened.push(service)
    expect(service.persistent).toBe(false)
    service.saveDraft(A, 'code')
    service.setMode('creer')
    expect(service.getDraft(A)).toBe('code')
    expect(service.snapshot().mode).toBe('creer')
  })

  it('une écriture impossible garde le brouillon pour la session et prévient', () => {
    const service = open({ busyTimeoutMs: 30 })
    service.saveDraft(A, 'avant')
    const other = new DatabaseSync(dbPath())
    other.exec('BEGIN EXCLUSIVE')
    service.saveDraft(A, 'pendant')
    other.exec('ROLLBACK')
    other.close()
    expect(service.getDraft(A)).toBe('pendant')
    expect(service.snapshot().warning).toContain('n’a pas pu être enregistrée')
    service.close()
    expect(open().getDraft(A)).toBe('avant')
  })

  it('un fichier abîmé ne laisse ni brouillon ni mode de l’ancienne base', async () => {
    const service = open()
    service.saveDraft(A, 'ancien')
    service.setMode('creer')
    service.close()
    await writeFile(dbPath(), 'pas une base '.repeat(100))
    const fresh = open()
    expect(fresh.getDraft(A)).toBeNull()
    expect(fresh.snapshot().mode).toBeNull()
  })
})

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

describe('progression : étapes des projets', () => {
  it('note chaque étape une seule fois et la retrouve après réouverture', () => {
    const service = open()
    expect(service.recordStagePassed(A, 1)).toBe(true)
    expect(service.recordStagePassed(A, 1)).toBe(false)
    expect(service.recordStagePassed(A, 3)).toBe(true) // plusieurs étapes d'un coup
    expect(service.recordStagePassed(A, 2)).toBe(false)
    expect(reopen(service).snapshot().lessons[A]).toEqual({
      validated: false,
      hintsUsed: 0,
      solutionViewed: false,
      stagesPassed: 3
    })
  })

  it('un projet déjà réussi n’a plus d’étape à annoncer', () => {
    const service = open()
    service.markValidated(A)
    expect(service.recordStagePassed(A, 1)).toBe(false)
  })

  it('garde l’aide de chaque étape à part de celle de la leçon', () => {
    const service = open()
    service.recordHint(A, 2, 1)
    service.recordHint(A, 1, 1) // le plus grand numéro est gardé
    service.recordSolutionViewed(A, 2)
    const expected = {
      validated: false,
      hintsUsed: 0,
      solutionViewed: false,
      stageHelp: {
        1: { hintsUsed: 2, solutionViewed: false },
        2: { hintsUsed: 0, solutionViewed: true }
      }
    }
    expect(service.snapshot().lessons[A]).toEqual(expected)
    expect(reopen(service).snapshot().lessons[A]).toEqual(expected)
  })

  it('ignore un numéro d’étape absurde', () => {
    const service = open()
    for (const stage of [0, -1, 1.5, 1000]) {
      expect(service.recordStagePassed(A, stage)).toBe(false)
      service.recordHint(A, 1, stage)
      service.recordSolutionViewed(A, stage)
    }
    expect(service.snapshot().lessons).toEqual({})
  })
})

describe('progression : jours d’apprentissage (13B)', () => {
  const at = (day: number, hour = 12): Date => new Date(2026, 11, day, hour, 30)

  it('note un jour par date, même pour une leçon ou une étape déjà réussie', () => {
    let date = at(29)
    const service = open({ now: () => date })
    service.markValidated(A)
    service.markValidated(B) // même jour : une seule ligne
    date = at(30, 23)
    service.markValidated(A) // déjà réussie
    date = at(31, 0)
    expect(service.recordStagePassed(A, 1)).toBe(false) // projet déjà réussi
    const expected = ['2026-12-29', '2026-12-30', '2026-12-31']
    expect(service.snapshot().learningDays).toEqual(expected)
    expect(reopen(service).snapshot().learningDays).toEqual(expected)
  })

  it('ouvrir une leçon ou demander de l’aide ne compte pas, un identifiant invalide non plus', () => {
    const service = open()
    service.recordOpened(A)
    service.recordHint(A, 1)
    service.recordSolutionViewed(A)
    service.markValidated('../x')
    service.recordStagePassed(A, 0)
    expect(service.snapshot().learningDays).toEqual([])
  })

  it('reprend les dates de réussite d’un fichier de la version 3, à l’heure de l’ordinateur', () => {
    mkdirSync(dir, { recursive: true })
    const old = new DatabaseSync(dbPath())
    for (const sql of MIGRATIONS.slice(0, 3)) old.exec(sql)
    old.exec('PRAGMA user_version = 3')
    const lesson = old.prepare(
      'INSERT INTO lesson_progress (lesson_id, validated_at) VALUES (?, ?)'
    )
    lesson.run(A, at(19, 0).toISOString()) // juste après minuit : la veille en temps universel
    lesson.run(B, at(19, 23).toISOString())
    lesson.run('01-bases/03-c', null)
    lesson.run('01-bases/04-d', 'illisible')
    old
      .prepare('INSERT INTO lesson_stages (lesson_id, stage, passed_at) VALUES (?, 1, ?)')
      .run('08-projet/01-a', at(21).toISOString())
    old.close()

    const service = open()
    expect(service.snapshot().warning).toBeNull()
    expect(service.snapshot().learningDays).toEqual(['2026-12-19', '2026-12-21'])
  })

  it('une valeur absurde dans la base est ignorée', () => {
    open().close()
    const raw = new DatabaseSync(dbPath())
    raw.exec("INSERT INTO learning_days (day) VALUES ('hier'), ('2026-12-30')")
    raw.close()
    expect(open().snapshot().learningDays).toEqual(['2026-12-30'])
  })
})

describe('progression : badges et essais ratés (13C)', () => {
  it('note un badge une seule fois et le retrouve ; un badge inconnu est ignoré', () => {
    const service = open()
    expect(service.recordBadge('batisseur')).toBe(true)
    expect(service.recordBadge('batisseur')).toBe(false)
    expect(service.recordBadge('inconnu' as BadgeId)).toBe(false)
    service.close()
    const raw = new DatabaseSync(dbPath())
    raw.exec("INSERT INTO badges VALUES ('futur', '2027-01-01T00:00:00.000Z')")
    raw.close()
    const again = open()
    expect(again.snapshot().badges).toEqual(['batisseur'])
    expect(again.recordBadge('batisseur')).toBe(false)
  })

  it('compte les essais ratés jusqu’à la réussite, sans toucher au reste', () => {
    const service = open()
    service.recordHint(A, 2)
    service.recordFailedCheck(A)
    const again = reopen(service)
    again.recordFailedCheck(A)
    again.markValidated(A)
    again.recordFailedCheck(A) // déjà réussie : ne compte plus
    again.recordFailedCheck('../x')
    const expected = {
      [A]: { validated: true, hintsUsed: 2, solutionViewed: false, failedChecks: 2 }
    }
    expect(again.snapshot().lessons).toEqual(expected)
    expect(reopen(again).snapshot().lessons).toEqual(expected)
  })
})

describe('progression : réinitialisation', () => {
  it('efface leçons, brouillons et dernière leçon, même après réouverture ; le mode reste', () => {
    const service = open()
    service.markValidated(A)
    service.recordHint(B, 2)
    service.recordSolutionViewed(B)
    service.recordOpened(B)
    service.saveDraft(A, 'x = 1\n')
    service.recordStagePassed(B, 2)
    service.recordHint(B, 1, 3)
    service.recordFailedCheck(B)
    service.recordBadge('premier-pas')
    service.setMode('creer')

    expect(service.resetAll()).toBe(true)

    const empty = {
      lessons: {},
      lastLessonId: null,
      mode: 'creer',
      learningDays: [],
      badges: [],
      warning: null
    }
    expect(service.snapshot()).toEqual(empty)
    expect(service.getDraft(A)).toBeNull()
    const again = reopen(service)
    expect(again.snapshot()).toEqual(empty)
    expect(again.getDraft(A)).toBeNull()
  })

  it('si le fichier est verrouillé, rien n’est effacé', () => {
    const service = open({ busyTimeoutMs: 30 })
    service.markValidated(A)
    service.saveDraft(A, 'x = 1\n')
    const other = new DatabaseSync(dbPath())
    other.exec('BEGIN EXCLUSIVE')
    expect(service.resetAll()).toBe(false)
    other.exec('ROLLBACK')
    other.close()

    expect(service.snapshot().lessons[A].validated).toBe(true)
    expect(service.getDraft(A)).toBe('x = 1\n')
    expect(reopen(service).snapshot().lessons[A].validated).toBe(true)
  })
})
