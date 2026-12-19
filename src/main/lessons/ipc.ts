import { app, ipcMain } from 'electron'
import { join } from 'path'
import type { ErrorExplainResult } from '../../shared/errorExplain'
import type { LessonCatalog, LessonGetResult } from '../../shared/lessons'
import { parsePythonError } from '../../shared/pythonError'
import type { VerifyStartResult } from '../../shared/verify'
import type { PythonIpc } from '../python/ipc'
import { explainError } from './errorExplainer'
import { createLessonReader } from './lessonReader'
import { createLessonVerifier } from './verifyService'

/** Nombre de caractères d'erreur examinés (la dernière erreur est toujours à la fin). */
const MAX_ERROR_TEXT = 100_000

/**
 * Dossier des leçons : `lecons/` à la racine du projet en développement,
 * dans les ressources de l'application une fois installée (voir `electron-builder.yml`).
 */
export function lessonsRoot(): string {
  return app.isPackaged ? join(process.resourcesPath, 'lecons') : join(app.getAppPath(), 'lecons')
}

/**
 * Branche la lecture des leçons sur les canaux IPC `lessons:list` et `lessons:get`,
 * et la vérification sur `lessons:verify` / `lessons:verify-cancel`.
 */
export function registerLessonsIpc(python: PythonIpc): void {
  const reader = createLessonReader(lessonsRoot())
  const verifier = createLessonVerifier({
    reader,
    ensurePytestEnv: python.ensurePytestEnv,
    baseDir: join(app.getPath('temp'), 'pyland-verify')
  })

  ipcMain.handle('lessons:list', (): Promise<LessonCatalog> => reader.list())

  ipcMain.handle('lessons:get', async (_event, id: unknown): Promise<LessonGetResult> => {
    return typeof id === 'string' && id.length <= 200
      ? reader.get(id)
      : { ok: false, message: 'Leçon introuvable.' }
  })

  // Le renderer ne donne que l'identifiant de la leçon et le code : `tests.py` reste ici.
  ipcMain.handle(
    'lessons:verify',
    (_event, id: unknown, code: unknown): Promise<VerifyStartResult> =>
      verifier.verify(id as string, code as string)
  )

  ipcMain.handle('lessons:verify-cancel', () => verifier.cancel())

  // Explication en français d'une erreur du programme de l'élève. Le renderer ne donne que le
  // texte d'erreur ; seule la fin compte (la dernière erreur), donc on borne sa taille.
  ipcMain.handle('errors:explain', async (_event, stderr: unknown): Promise<ErrorExplainResult> => {
    if (typeof stderr !== 'string') return { explained: false }
    const error = parsePythonError(stderr.slice(-MAX_ERROR_TEXT))
    if (!error) return { explained: false }
    return explainError(error, await reader.getErrorGuide())
  })

  // Ne jamais laisser une vérification tourner après la fermeture de PyLand.
  app.on('before-quit', () => verifier.cancel())
}
