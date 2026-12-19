import { app, ipcMain } from 'electron'
import { join } from 'path'
import type { LessonCatalog, LessonGetResult } from '../../shared/lessons'
import type { VerifyStartResult } from '../../shared/verify'
import type { PythonIpc } from '../python/ipc'
import { createLessonReader } from './lessonReader'
import { createLessonVerifier } from './verifyService'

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

  // Ne jamais laisser une vérification tourner après la fermeture de PyLand.
  app.on('before-quit', () => verifier.cancel())
}
