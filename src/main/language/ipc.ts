import { app, ipcMain } from 'electron'
import { createLanguageService, type LanguageService } from './pyrightService'
import { toUnpackedPath } from './serverPath'
import type { FileService } from '../files/fileService'
import type { PythonIpc } from '../python/ipc'
import { parseCompletionQuery, type CompletionSuggestion } from '../../shared/language'

/** Branche l'aide à la saisie (autocomplétion) sur les canaux IPC. */
export function registerLanguageIpc(files: FileService, python: PythonIpc): LanguageService {
  const service = createLanguageService({
    // Le serveur Pyright tourne avec le Node intégré à Electron : l'élève n'a pas besoin d'installer Node.
    command: process.execPath,
    env: { ELECTRON_RUN_AS_NODE: '1' },
    serverScript: toUnpackedPath(require.resolve('pyright/langserver.index.js')),
    rootDir: files.defaultDir,
    getPythonPath: async () => (await python.ensurePython())?.executable ?? null
  })

  ipcMain.handle(
    'lang:complete',
    async (_event, query: unknown): Promise<CompletionSuggestion[]> => {
      const parsed = parseCompletionQuery(query)
      if (!parsed) return []
      return service.complete({ ...parsed, documentPath: files.getDocumentPath() })
    }
  )

  // Ne jamais laisser le serveur tourner après la fermeture de PyLand.
  app.on('before-quit', () => service.stop())

  return service
}
