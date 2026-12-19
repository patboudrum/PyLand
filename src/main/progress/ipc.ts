import { app, ipcMain } from 'electron'
import { join } from 'path'
import { LESSON_ID_PATTERN } from '../../shared/lessons'
import type { ProgressSnapshot } from '../../shared/progress'
import { createProgressService, type ProgressService } from './progressService'

/**
 * Progression de l'élève : base SQLite `progression.db` dans le dossier de données de l'application
 * (`%APPDATA%\pyland` sous Windows).
 *
 * Le renderer peut seulement **lire** (`progress:get`) et dire quelle leçon il vient d'ouvrir
 * (`progress:lesson-opened`). Les réussites, indices et solutions vues sont notés ici, par le
 * processus principal, au moment où ils ont lieu : l'interface ne peut pas les fabriquer.
 */
export function registerProgressIpc(): ProgressService {
  const service = createProgressService({ dbPath: join(app.getPath('userData'), 'progression.db') })

  ipcMain.handle('progress:get', (): ProgressSnapshot => service.snapshot())

  ipcMain.handle('progress:lesson-opened', (_event, id: unknown): void => {
    if (typeof id === 'string' && id.length <= 200 && LESSON_ID_PATTERN.test(id)) {
      service.recordOpened(id)
    }
  })

  app.on('before-quit', () => service.close())
  return service
}
