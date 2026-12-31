import { app, ipcMain } from 'electron'
import { join } from 'path'
import { LESSON_ID_PATTERN } from '../../shared/lessons'
import { MODES, type AppMode } from '../../shared/mode'
import type { ProgressSnapshot } from '../../shared/progress'
import type { LessonReader } from '../lessons/lessonReader'
import { awardBadges } from './badgeKeeper'
import { createProgressService, type ProgressService } from './progressService'

/**
 * Progression de l'élève : base SQLite `progression.db` dans le dossier de données de l'application
 * (`%APPDATA%\pyland` sous Windows).
 *
 * Le renderer peut **lire** (`progress:get`), dire quelle leçon il vient d'ouvrir
 * (`progress:lesson-opened`), mémoriser le mode (`progress:set-mode`) et gérer le brouillon du code
 * d'une leçon (`progress:get-draft` / `save-draft` / `clear-draft`). Les réussites, indices et solutions vues sont notés ici, par le
 * processus principal, au moment où ils ont lieu : l'interface ne peut pas les fabriquer. Elle peut
 * seulement tout effacer (`progress:reset`), après confirmation de l'élève.
 */
export function registerProgressIpc(reader: Pick<LessonReader, 'list'>): ProgressService {
  const service = createProgressService({ dbPath: join(app.getPath('userData'), 'progression.db') })

  // Au lancement, les badges déjà mérités sont donnés sans annonce (progression d'avant les badges).
  // Un dossier de leçons illisible ne doit pas empêcher de lire la progression.
  const badgesReady = awardBadges(reader, service).catch(() => [])
  ipcMain.handle('progress:get', async (): Promise<ProgressSnapshot> => {
    await badgesReady
    return service.snapshot()
  })

  ipcMain.handle('progress:lesson-opened', (_event, id: unknown): void => {
    if (typeof id === 'string' && id.length <= 200 && LESSON_ID_PATTERN.test(id)) {
      service.recordOpened(id)
    }
  })

  ipcMain.handle('progress:set-mode', (_event, mode: unknown): void => {
    if (MODES.includes(mode as AppMode)) service.setMode(mode as AppMode)
  })

  // Brouillon du code de l'élève pour une leçon (étape 7C). Le service valide l'identifiant et la
  // taille ; le renderer ne donne jamais de chemin.
  const isId = (id: unknown): id is string =>
    typeof id === 'string' && id.length <= 200 && LESSON_ID_PATTERN.test(id)
  ipcMain.handle('progress:get-draft', (_event, id: unknown): string | null =>
    isId(id) ? service.getDraft(id) : null
  )
  ipcMain.handle('progress:save-draft', (_event, id: unknown, code: unknown): boolean =>
    isId(id) && typeof code === 'string' ? service.saveDraft(id, code) : false
  )
  ipcMain.handle('progress:clear-draft', (_event, id: unknown): void => {
    if (isId(id)) service.clearDraft(id)
  })

  ipcMain.handle('progress:reset', (): boolean => service.resetAll())

  app.on('before-quit', () => service.close())
  return service
}
