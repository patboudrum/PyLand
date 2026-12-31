// Progression de l'élève, enregistrée dans une base SQLite locale (`node:sqlite`, intégré à Node :
// aucune bibliothèque à compiler). Indépendant d'Electron : le chemin du fichier est injecté, ce qui
// permet de le tester avec de vrais fichiers.
//
// Principe : la progression ne doit **jamais** gêner l'IDE ni faire perdre le travail de l'élève.
//   - La lecture se fait toujours dans une copie en mémoire (`lessons`, `lastLessonId`), chargée à
//     l'ouverture. La base est écrite « au passage » : si une écriture échoue, l'élève garde sa
//     progression pour la session et reçoit un avertissement.
//   - Si la base ne peut pas être ouverte (dossier inaccessible, fichier d'une version plus
//     récente), PyLand fonctionne en mémoire seule, avec un avertissement, sans toucher au fichier.
//   - Si le fichier est abîmé, il est mis de côté (renommé) et une base neuve est créée.
// Le numéro de version du schéma est `PRAGMA user_version` ; chaque migration passe d'une version
// à la suivante, dans une transaction.

import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, renameSync, statSync } from 'fs'
import { basename, dirname } from 'path'
import { isBadgeId, type BadgeId } from '../../shared/badges'
import { DAY_PATTERN, localDay } from '../../shared/learningDays'
import { LESSON_ID_PATTERN } from '../../shared/lessons'
import { MODES, type AppMode } from '../../shared/mode'
import {
  MAX_DRAFT_LENGTH,
  NO_LESSON_PROGRESS,
  NO_STAGE_HELP,
  type LessonProgress,
  type ProgressSnapshot,
  type StageHelp
} from '../../shared/progress'

/**
 * Migrations du schéma : `MIGRATIONS[i]` fait passer de la version `i` à la version `i + 1`.
 * Ne jamais modifier une migration déjà livrée : en ajouter une.
 */
export const MIGRATIONS: readonly string[] = [
  `CREATE TABLE lesson_progress (
     lesson_id TEXT PRIMARY KEY,
     validated_at TEXT,
     hints_used INTEGER NOT NULL DEFAULT 0,
     solution_viewed INTEGER NOT NULL DEFAULT 0,
     last_opened_at TEXT
   );
   CREATE TABLE app_state (
     key TEXT PRIMARY KEY,
     value TEXT NOT NULL
   );`,
  // 7C : brouillon du code de l'élève, une ligne par leçon.
  `CREATE TABLE lesson_drafts (
     lesson_id TEXT PRIMARY KEY,
     code TEXT NOT NULL,
     saved_at TEXT NOT NULL
   );`,
  // 12A : étapes des projets guidés (réussite et aide ouverte), une ligne par étape.
  `CREATE TABLE lesson_stages (
     lesson_id TEXT NOT NULL,
     stage INTEGER NOT NULL,
     passed_at TEXT,
     hints_used INTEGER NOT NULL DEFAULT 0,
     solution_viewed INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (lesson_id, stage)
   );`,
  // 13B : jours d'apprentissage (date de l'ordinateur), une ligne par jour. Les dates de réussite
  // déjà connues sont reprises ; une date illisible est ignorée.
  `CREATE TABLE learning_days (
     day TEXT PRIMARY KEY
   );
   INSERT INTO learning_days (day)
     SELECT day FROM (
       SELECT date(validated_at, 'localtime') AS day FROM lesson_progress
       UNION
       SELECT date(passed_at, 'localtime') FROM lesson_stages
     ) WHERE day IS NOT NULL;`,
  // 13C : badges obtenus, et vérifications ratées avant la réussite d'une leçon.
  `ALTER TABLE lesson_progress ADD COLUMN failed_checks INTEGER NOT NULL DEFAULT 0;
   CREATE TABLE badges (
     badge_id TEXT PRIMARY KEY,
     earned_at TEXT NOT NULL
   );`
]

/** La base existe mais est d'une version de schéma que cette version de PyLand ne connaît pas. */
class NewerVersionError extends Error {}

/** SQLite signale un fichier qui n'est pas une base (26) ou une base abîmée (11). */
function isCorruption(error: unknown): boolean {
  const code = (error as { errcode?: unknown } | null)?.errcode
  return typeof code === 'number' && ((code & 0xff) === 11 || (code & 0xff) === 26)
}

const LAST_LESSON_KEY = 'last_lesson'
const MODE_KEY = 'mode'
/** Plus grand numéro d'indice (aligné sur `HINT_COUNT`) : protège contre une valeur absurde. */
const MAX_HINT_NUMBER = 99
/** Bien plus d'étapes qu'un projet n'en aura. */
const MAX_STAGE = 99

export interface ProgressServiceOptions {
  /** Fichier de la base (`…/progression.db`). Son dossier est créé au besoin. */
  dbPath: string
  /** Horloge (pour les tests). */
  now?: () => Date
  /** Remplace les migrations (pour tester l'évolution du schéma). */
  migrations?: readonly string[]
  /** Attente maximale d'une base occupée, en ms (2000 par défaut). */
  busyTimeoutMs?: number
}

export interface ProgressService {
  /** État actuel (toujours lu en mémoire : ne dépend pas de la base). */
  snapshot(): ProgressSnapshot
  /** Note une leçon comme réussie. Si elle l'est déjà, seul le jour d'apprentissage est noté. */
  markValidated(lessonId: string): void
  /**
   * Projet guidé : note que les `stage` premières étapes sont réussies. Vrai si c'est nouveau (faux
   * si cette étape, une étape plus loin ou tout le projet étaient déjà réussis). Le jour
   * d'apprentissage est noté dans tous les cas.
   */
  recordStagePassed(lessonId: string, stage: number): boolean
  /** Compte une vérification ratée. Sans effet si la leçon est déjà réussie. */
  recordFailedCheck(lessonId: string): void
  /** Note un badge, acquis pour de bon. Vrai si c'est nouveau. */
  recordBadge(id: BadgeId): boolean
  /** Note qu'un indice (1 à 3) a été ouvert, pour la leçon ou une étape. Le plus grand numéro est gardé. */
  recordHint(lessonId: string, number: number, stage?: number | null): void
  /** Note que la solution a été affichée, pour la leçon ou une étape. */
  recordSolutionViewed(lessonId: string, stage?: number | null): void
  /** Note la leçon ouverte (dernière leçon, date d'ouverture). */
  recordOpened(lessonId: string): void
  /** Mémorise le mode choisi (Apprendre / Créer). Une valeur inconnue est ignorée. */
  setMode(mode: AppMode): void
  /** Brouillon du code de l'élève pour une leçon (`null` : aucun). Jamais envoyé avec `snapshot()`. */
  getDraft(lessonId: string): string | null
  /** Enregistre le brouillon d'une leçon. Un texte trop long (plus de `MAX_DRAFT_LENGTH`) est refusé et renvoie false. */
  saveDraft(lessonId: string, code: string): boolean
  /** Supprime le brouillon d'une leçon (l'élève a recommencé, ou le code est revenu au départ). */
  clearDraft(lessonId: string): void
  /**
   * Efface la progression de toutes les leçons (réussites, indices, solutions vues, brouillons,
   * dernière leçon, jours d'apprentissage, badges). Le mode choisi est gardé. Définitif. Renvoie false si le fichier n'a pas pu être
   * écrit : rien n'est alors effacé.
   */
  resetAll(): boolean
  /** La progression est écrite dans le fichier (faux : mémoire seule). */
  readonly persistent: boolean
  /** Ferme la base. Les appels suivants ne sont plus enregistrés (la copie en mémoire reste à jour). */
  close(): void
}

interface LessonRow {
  lesson_id: string
  validated_at: string | null
  hints_used: number
  solution_viewed: number
  failed_checks: number
}

interface StageRow {
  lesson_id: string
  stage: number
  passed_at: string | null
  hints_used: number
  solution_viewed: number
}

/** Raison d'une erreur de base, courte et sans jargon inutile. */
function describeError(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error)
  return text.replace(/\s+/g, ' ').slice(0, 160)
}

export function createProgressService(options: ProgressServiceOptions): ProgressService {
  const now = options.now ?? ((): Date => new Date())
  const migrations = options.migrations ?? MIGRATIONS
  const latestVersion = migrations.length

  const lessons = new Map<string, LessonProgress>()
  let lastLessonId: string | null = null
  let mode: AppMode | null = null
  const drafts = new Map<string, string>()
  const days = new Set<string>()
  const badges = new Set<BadgeId>()
  let warning: string | null = null
  let db: DatabaseSync | null = null

  /** Garde le premier avertissement : c'est la cause, les suivants n'en sont que des suites. */
  const warn = (message: string): void => {
    warning ??= message
  }

  function migrate(database: DatabaseSync, from: number): void {
    for (let version = from; version < latestVersion; version++) {
      database.exec('BEGIN')
      try {
        database.exec(migrations[version])
        database.exec(`PRAGMA user_version = ${version + 1}`)
        database.exec('COMMIT')
      } catch (error) {
        try {
          database.exec('ROLLBACK')
        } catch {
          // la transaction a déjà disparu avec l'erreur
        }
        throw error
      }
    }
  }

  function rememberStagePassed(lessonId: string, stage: number): void {
    const known = lessons.get(lessonId) ?? NO_LESSON_PROGRESS
    const stagesPassed = Math.max(known.stagesPassed ?? 0, stage)
    lessons.set(lessonId, { ...known, stagesPassed })
  }

  function rememberStageHelp(lessonId: string, stage: number, help: StageHelp): void {
    const known = lessons.get(lessonId) ?? NO_LESSON_PROGRESS
    lessons.set(lessonId, { ...known, stageHelp: { ...known.stageHelp, [stage]: help } })
  }

  function loadInto(database: DatabaseSync): void {
    const rows = database
      .prepare(
        'SELECT lesson_id, validated_at, hints_used, solution_viewed, failed_checks FROM lesson_progress'
      )
      .all() as unknown as LessonRow[]
    for (const row of rows) {
      const failedChecks = Number(row.failed_checks) || 0
      lessons.set(row.lesson_id, {
        validated: row.validated_at !== null,
        hintsUsed: Math.max(0, Math.min(MAX_HINT_NUMBER, Number(row.hints_used) || 0)),
        solutionViewed: Number(row.solution_viewed) === 1,
        ...(failedChecks > 0 ? { failedChecks } : {})
      })
    }
    const stageRows = database
      .prepare('SELECT lesson_id, stage, passed_at, hints_used, solution_viewed FROM lesson_stages')
      .all() as unknown as StageRow[]
    for (const row of stageRows) {
      const hintsUsed = Math.max(0, Math.min(MAX_HINT_NUMBER, Number(row.hints_used) || 0))
      const solutionViewed = Number(row.solution_viewed) === 1
      if (row.passed_at !== null) rememberStagePassed(row.lesson_id, row.stage)
      if (hintsUsed > 0 || solutionViewed) {
        rememberStageHelp(row.lesson_id, row.stage, { hintsUsed, solutionViewed })
      }
    }
    const last = database
      .prepare('SELECT value FROM app_state WHERE key = ?')
      .get(LAST_LESSON_KEY) as { value: string } | undefined
    lastLessonId = last && LESSON_ID_PATTERN.test(last.value) ? last.value : null
    const savedMode = database
      .prepare('SELECT value FROM app_state WHERE key = ?')
      .get(MODE_KEY) as { value: string } | undefined
    mode = MODES.find((m) => m === savedMode?.value) ?? null
    const draftRows = database
      .prepare('SELECT lesson_id, code FROM lesson_drafts')
      .all() as unknown as { lesson_id: string; code: string }[]
    for (const row of draftRows) {
      if (typeof row.code === 'string' && row.code.length <= MAX_DRAFT_LENGTH) {
        drafts.set(row.lesson_id, row.code)
      }
    }
    const dayRows = database.prepare('SELECT day FROM learning_days').all() as unknown as {
      day: string
    }[]
    for (const row of dayRows) if (DAY_PATTERN.test(row.day)) days.add(row.day)
    const badgeRows = database.prepare('SELECT badge_id FROM badges').all() as unknown as {
      badge_id: string
    }[]
    for (const row of badgeRows) if (isBadgeId(row.badge_id)) badges.add(row.badge_id)
  }

  /** Ouvre la base, la met à jour et la charge. Renvoie `null` si elle est inutilisable (avertissement posé). */
  function openDatabase(): DatabaseSync | null {
    try {
      mkdirSync(dirname(options.dbPath), { recursive: true })
    } catch (error) {
      warn(
        `La progression ne peut pas être enregistrée sur cet ordinateur (${describeError(error)}). ` +
          'Elle sera perdue à la fermeture de PyLand.'
      )
      return null
    }

    const attempt = (): DatabaseSync => {
      const database = new DatabaseSync(options.dbPath)
      try {
        database.exec(`PRAGMA busy_timeout = ${Math.max(0, options.busyTimeoutMs ?? 2000)}`)
        const row = database.prepare('PRAGMA user_version').get() as { user_version: number }
        if (row.user_version > latestVersion) {
          database.close()
          throw new NewerVersionError()
        }
        migrate(database, row.user_version)
        loadInto(database)
        return database
      } catch (error) {
        try {
          database.close()
        } catch {
          // déjà fermée
        }
        throw error
      }
    }

    try {
      return attempt()
    } catch (error) {
      if (error instanceof NewerVersionError) {
        warn(
          'Le fichier de progression a été créé par une version plus récente de PyLand. ' +
            'Il n’est pas modifié : cette session ne sera pas enregistrée.'
        )
        return null
      }
      lessons.clear()
      lastLessonId = null
      mode = null
      drafts.clear()
      days.clear()
      badges.clear()
      const unusable = (reason: unknown): null => {
        warn(
          `La progression ne peut pas être enregistrée sur cet ordinateur (${describeError(reason)}). ` +
            'Elle sera perdue à la fermeture de PyLand.'
        )
        return null
      }
      // Seul un fichier réellement abîmé est mis de côté. Pour toute autre panne (accès refusé,
      // disque plein, dossier à la place du fichier...), le fichier n'est pas touché : mémoire seule.
      if (!isCorruption(error)) return unusable(error)
      // Fichier abîmé : on le met de côté (jamais supprimé) et on repart d'une base neuve.
      const aside = `${options.dbPath}.abime-${now().toISOString().replace(/[:.]/g, '-')}`
      try {
        if (!statSync(options.dbPath).isFile()) return unusable(error)
        renameSync(options.dbPath, aside)
      } catch (renameError) {
        return unusable(renameError)
      }
      try {
        const fresh = attempt()
        warn(
          `Le fichier de progression était abîmé : PyLand en a créé un nouveau. L’ancien est gardé sous le nom « ${basename(aside)} ».`
        )
        return fresh
      } catch (retryError) {
        return unusable(retryError)
      }
    }
  }

  db = openDatabase()

  /** Écrit dans la base ; un échec ne perd rien (la copie en mémoire est à jour) mais est signalé. */
  function write(sql: string, ...params: (string | number)[]): void {
    if (db === null) return
    try {
      db.prepare(sql).run(...params)
    } catch (error) {
      warn(
        `Ta progression n’a pas pu être enregistrée (${describeError(error)}). ` +
          'Elle est gardée jusqu’à la fermeture de PyLand.'
      )
    }
  }

  /** Une vérification vient de réussir à `date` : ce jour compte comme jour d'apprentissage. */
  function recordDay(date: Date): void {
    const today = localDay(date)
    if (days.has(today)) return
    days.add(today)
    write('INSERT OR IGNORE INTO learning_days (day) VALUES (?)', today)
  }

  const valid = (lessonId: unknown): lessonId is string =>
    typeof lessonId === 'string' && lessonId.length <= 200 && LESSON_ID_PATTERN.test(lessonId)

  const validStage = (stage: number): boolean =>
    Number.isInteger(stage) && stage >= 1 && stage <= MAX_STAGE

  const entry = (lessonId: string): LessonProgress => lessons.get(lessonId) ?? NO_LESSON_PROGRESS

  return {
    get persistent() {
      return db !== null
    },

    snapshot() {
      return {
        lessons: Object.fromEntries(lessons),
        lastLessonId,
        mode,
        learningDays: [...days].sort(),
        badges: [...badges],
        warning
      }
    },

    markValidated(lessonId) {
      if (!valid(lessonId)) return
      const date = now()
      recordDay(date)
      if (entry(lessonId).validated) return
      lessons.set(lessonId, { ...entry(lessonId), validated: true })
      write(
        `INSERT INTO lesson_progress (lesson_id, validated_at) VALUES (?, ?)
         ON CONFLICT(lesson_id) DO UPDATE SET validated_at = COALESCE(validated_at, excluded.validated_at)`,
        lessonId,
        date.toISOString()
      )
    },

    recordStagePassed(lessonId, stage) {
      if (!valid(lessonId) || !validStage(stage)) return false
      const date = now()
      recordDay(date)
      const known = entry(lessonId)
      if (known.validated || (known.stagesPassed ?? 0) >= stage) return false
      rememberStagePassed(lessonId, stage)
      write(
        `INSERT INTO lesson_stages (lesson_id, stage, passed_at) VALUES (?, ?, ?)
         ON CONFLICT(lesson_id, stage) DO UPDATE SET passed_at = COALESCE(passed_at, excluded.passed_at)`,
        lessonId,
        stage,
        date.toISOString()
      )
      return true
    },

    recordFailedCheck(lessonId) {
      if (!valid(lessonId) || entry(lessonId).validated) return
      const failedChecks = (entry(lessonId).failedChecks ?? 0) + 1
      lessons.set(lessonId, { ...entry(lessonId), failedChecks })
      write(
        `INSERT INTO lesson_progress (lesson_id, failed_checks) VALUES (?, ?)
         ON CONFLICT(lesson_id) DO UPDATE SET failed_checks = excluded.failed_checks`,
        lessonId,
        failedChecks
      )
    },

    recordBadge(id) {
      if (!isBadgeId(id) || badges.has(id)) return false
      badges.add(id)
      write(
        'INSERT OR IGNORE INTO badges (badge_id, earned_at) VALUES (?, ?)',
        id,
        now().toISOString()
      )
      return true
    },

    recordHint(lessonId, number, stage = null) {
      if (!valid(lessonId) || !Number.isInteger(number) || number < 1 || number > MAX_HINT_NUMBER) {
        return
      }
      if (stage !== null) {
        const help = entry(lessonId).stageHelp?.[stage] ?? NO_STAGE_HELP
        if (!validStage(stage) || help.hintsUsed >= number) return
        rememberStageHelp(lessonId, stage, { ...help, hintsUsed: number })
        write(
          `INSERT INTO lesson_stages (lesson_id, stage, hints_used) VALUES (?, ?, ?)
           ON CONFLICT(lesson_id, stage) DO UPDATE SET hints_used = MAX(hints_used, excluded.hints_used)`,
          lessonId,
          stage,
          number
        )
        return
      }
      if (entry(lessonId).hintsUsed >= number) return
      lessons.set(lessonId, { ...entry(lessonId), hintsUsed: number })
      write(
        `INSERT INTO lesson_progress (lesson_id, hints_used) VALUES (?, ?)
         ON CONFLICT(lesson_id) DO UPDATE SET hints_used = MAX(hints_used, excluded.hints_used)`,
        lessonId,
        number
      )
    },

    recordSolutionViewed(lessonId, stage = null) {
      if (!valid(lessonId)) return
      if (stage !== null) {
        const help = entry(lessonId).stageHelp?.[stage] ?? NO_STAGE_HELP
        if (!validStage(stage) || help.solutionViewed) return
        rememberStageHelp(lessonId, stage, { ...help, solutionViewed: true })
        write(
          `INSERT INTO lesson_stages (lesson_id, stage, solution_viewed) VALUES (?, ?, 1)
           ON CONFLICT(lesson_id, stage) DO UPDATE SET solution_viewed = 1`,
          lessonId,
          stage
        )
        return
      }
      if (entry(lessonId).solutionViewed) return
      lessons.set(lessonId, { ...entry(lessonId), solutionViewed: true })
      write(
        `INSERT INTO lesson_progress (lesson_id, solution_viewed) VALUES (?, 1)
         ON CONFLICT(lesson_id) DO UPDATE SET solution_viewed = 1`,
        lessonId
      )
    },

    recordOpened(lessonId) {
      if (!valid(lessonId)) return
      lastLessonId = lessonId
      if (!lessons.has(lessonId)) lessons.set(lessonId, NO_LESSON_PROGRESS)
      write(
        `INSERT INTO lesson_progress (lesson_id, last_opened_at) VALUES (?, ?)
         ON CONFLICT(lesson_id) DO UPDATE SET last_opened_at = excluded.last_opened_at`,
        lessonId,
        now().toISOString()
      )
      write(
        `INSERT INTO app_state (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        LAST_LESSON_KEY,
        lessonId
      )
    },

    setMode(newMode) {
      if (!MODES.includes(newMode) || mode === newMode) return
      mode = newMode
      write(
        `INSERT INTO app_state (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        MODE_KEY,
        newMode
      )
    },

    getDraft(lessonId) {
      return valid(lessonId) ? (drafts.get(lessonId) ?? null) : null
    },

    saveDraft(lessonId, code) {
      if (!valid(lessonId) || typeof code !== 'string' || code.length > MAX_DRAFT_LENGTH) {
        return false
      }
      if (drafts.get(lessonId) === code) return true
      drafts.set(lessonId, code)
      write(
        `INSERT INTO lesson_drafts (lesson_id, code, saved_at) VALUES (?, ?, ?)
         ON CONFLICT(lesson_id) DO UPDATE SET code = excluded.code, saved_at = excluded.saved_at`,
        lessonId,
        code,
        now().toISOString()
      )
      return true
    },

    clearDraft(lessonId) {
      if (!valid(lessonId) || !drafts.delete(lessonId)) return
      write('DELETE FROM lesson_drafts WHERE lesson_id = ?', lessonId)
    },

    resetAll() {
      if (db !== null) {
        try {
          db.exec('BEGIN')
          db.exec('DELETE FROM lesson_progress')
          db.exec('DELETE FROM lesson_drafts')
          db.exec('DELETE FROM lesson_stages')
          db.exec('DELETE FROM learning_days')
          db.exec('DELETE FROM badges')
          db.prepare('DELETE FROM app_state WHERE key = ?').run(LAST_LESSON_KEY)
          db.exec('COMMIT')
        } catch {
          try {
            db.exec('ROLLBACK')
          } catch {
            // aucune transaction en cours
          }
          return false
        }
      }
      lessons.clear()
      drafts.clear()
      days.clear()
      badges.clear()
      lastLessonId = null
      return true
    },

    close() {
      if (db === null) return
      try {
        db.close()
      } catch {
        // déjà fermée
      }
      db = null
    }
  }
}
