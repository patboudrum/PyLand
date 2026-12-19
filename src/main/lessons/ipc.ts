import { app, ipcMain } from 'electron'
import { join } from 'path'
import type { LessonCatalog, LessonGetResult } from '../../shared/lessons'
import { createLessonReader } from './lessonReader'

/**
 * Dossier des leçons : `lecons/` à la racine du projet en développement,
 * dans les ressources de l'application une fois installée (voir `electron-builder.yml`).
 */
export function lessonsRoot(): string {
  return app.isPackaged ? join(process.resourcesPath, 'lecons') : join(app.getAppPath(), 'lecons')
}

/** Branche la lecture des leçons sur les canaux IPC `lessons:list` et `lessons:get`. */
export function registerLessonsIpc(): void {
  const reader = createLessonReader(lessonsRoot())

  ipcMain.handle('lessons:list', (): Promise<LessonCatalog> => reader.list())

  ipcMain.handle('lessons:get', async (_event, id: unknown): Promise<LessonGetResult> => {
    return typeof id === 'string' && id.length <= 200
      ? reader.get(id)
      : { ok: false, message: 'Leçon introuvable.' }
  })
}
