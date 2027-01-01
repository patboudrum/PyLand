import { app, ipcMain, shell } from 'electron'
import { join } from 'path'
import type { ErrorExplainResult } from '../../shared/errorExplain'
import {
  HINT_COUNT,
  LESSON_ID_PATTERN,
  type HintResult,
  type LessonFolderActionResult,
  type LessonCatalog,
  type LessonGetResult,
  type SolutionResult
} from '../../shared/lessons'
import { parsePythonError } from '../../shared/pythonError'
import { MAX_ERROR_TEXT } from '../../shared/runError'
import type { VerifyStartResult } from '../../shared/verify'
import type { PythonIpc } from '../python/ipc'
import { awardBadges } from '../progress/badgeKeeper'
import type { ProgressService } from '../progress/progressService'
import { explainError } from './errorExplainer'
import type { LessonFolders } from './lessonFolders'
import type { LessonReader } from './lessonReader'
import { createLessonVerifier } from './verifyService'

/**
 * Dossier des leçons : `lecons/` à la racine du projet en développement,
 * dans les ressources de l'application une fois installée (voir `electron-builder.yml`).
 */
export function lessonsRoot(): string {
  if (app.isPackaged) return join(process.resourcesPath, 'lecons')
  // Outil de test (jamais actif dans l'application installée) : un autre dossier de leçons.
  return process.env['PYLAND_LESSONS_DIR'] || join(app.getAppPath(), 'lecons')
}

/** Étape d'un projet guidé reçue de l'interface (null : leçon ordinaire). */
const isStage = (value: unknown): value is number | null =>
  value === null || (Number.isInteger(value) && (value as number) >= 1)

/**
 * Branche la lecture des leçons sur les canaux IPC `lessons:list` et `lessons:get`,
 * et la vérification sur `lessons:verify` / `lessons:verify-cancel`.
 */
export function registerLessonsIpc(
  reader: LessonReader,
  folders: LessonFolders,
  python: PythonIpc,
  progress: ProgressService
): void {
  const verifier = createLessonVerifier({
    reader,
    ensurePytestEnv: python.ensurePytestEnv,
    librariesDir: python.librariesDir,
    baseDir: join(app.getPath('temp'), 'pyland-verify'),
    onValidated: (lessonId) => progress.markValidated(lessonId),
    onStagePassed: (lessonId, stage) => progress.recordStagePassed(lessonId, stage),
    onFailed: (lessonId) => progress.recordFailedCheck(lessonId),
    awardBadges: () => awardBadges(reader, progress)
  })

  ipcMain.handle('lessons:list', (): Promise<LessonCatalog> => reader.list())

  ipcMain.handle('lessons:get', async (_event, id: unknown): Promise<LessonGetResult> => {
    return typeof id === 'string' && id.length <= 200
      ? reader.get(id)
      : { ok: false, message: 'Leçon introuvable.' }
  })

  // Dossier d'une leçon : l'interface ne donne que l'identifiant et ne reçoit jamais le chemin.
  ipcMain.handle(
    'lessons:open-folder',
    async (_event, id: unknown): Promise<LessonFolderActionResult> => {
      if (typeof id !== 'string') return { ok: false, message: 'Leçon introuvable.' }
      const folder = await folders.prepare(id)
      if (!folder.ok) return folder
      if (folder.path === null) return { ok: false, message: 'Cette leçon n’a pas de dossier.' }
      const failure = await shell.openPath(folder.path) // texte vide : réussi
      return failure === ''
        ? { ok: true }
        : { ok: false, message: 'Impossible d’ouvrir le dossier de la leçon.' }
    }
  )

  ipcMain.handle(
    'lessons:restore-files',
    async (_event, id: unknown): Promise<LessonFolderActionResult> => {
      if (typeof id !== 'string') return { ok: false, message: 'Leçon introuvable.' }
      const folder = await folders.restore(id)
      return folder.ok ? { ok: true } : folder
    }
  )

  // Un indice ou la solution ne part que sur demande explicite, un à la fois : le texte des
  // indices et `solution.py` ne voyagent jamais avec la leçon. Le renderer ne donne que
  // l'identifiant (jamais un chemin) et le numéro de l'indice.
  ipcMain.handle(
    'lessons:hint',
    async (_event, id: unknown, number: unknown, stage: unknown): Promise<HintResult> => {
      if (typeof id !== 'string' || id.length > 200) {
        return { ok: false, message: 'Leçon introuvable.' }
      }
      if (
        typeof number !== 'number' ||
        !Number.isInteger(number) ||
        number < 1 ||
        number > HINT_COUNT ||
        !isStage(stage)
      ) {
        return { ok: false, message: 'Cet indice n’existe pas.' }
      }
      const hint = await reader.getHint(id, number, stage)
      if (hint.ok) progress.recordHint(id, number, stage) // noté ici, pas par l'interface
      return hint
    }
  )

  ipcMain.handle(
    'lessons:solution',
    async (_event, id: unknown, stage: unknown): Promise<SolutionResult> => {
      if (typeof id !== 'string' || id.length > 200 || !isStage(stage))
        return { ok: false, message: 'Leçon introuvable.' }
      const solution = await reader.getSolution(id, stage)
      if (solution.ok) progress.recordSolutionViewed(id, stage)
      return solution
    }
  )

  // Le renderer ne donne que l'identifiant de la leçon et le code : `tests.py` reste ici.
  ipcMain.handle(
    'lessons:verify',
    (_event, id: unknown, code: unknown): Promise<VerifyStartResult> =>
      verifier.verify(id as string, code as string)
  )

  ipcMain.handle('lessons:verify-cancel', () => verifier.cancel())

  // Explication en français d'une erreur du programme de l'élève. Le renderer ne donne que le
  // texte d'erreur (seule la fin compte : la dernière erreur, donc on borne sa taille) et
  // l'identifiant de la leçon ouverte, pour que l'explication propose la bonne leçon à revoir.
  ipcMain.handle(
    'errors:explain',
    async (_event, stderr: unknown, lessonId: unknown): Promise<ErrorExplainResult> => {
      if (typeof stderr !== 'string') return { explained: false }
      const error = parsePythonError(stderr.slice(-MAX_ERROR_TEXT))
      if (!error) return { explained: false }
      const current =
        typeof lessonId === 'string' && LESSON_ID_PATTERN.test(lessonId) ? lessonId : null
      const [guide, lessons] = await Promise.all([
        reader.getErrorGuide(),
        reader.getErrorLessons(current)
      ])
      return explainError(error, guide, lessons)
    }
  )

  // Ne jamais laisser une vérification tourner après la fermeture de PyLand.
  app.on('before-quit', () => verifier.cancel())
}
