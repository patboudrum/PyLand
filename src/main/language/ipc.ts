import { app, ipcMain } from 'electron'
import { createLanguageService, type LanguageService } from './pyrightService'
import { toUnpackedPath } from './serverPath'
import type { FileService } from '../files/fileService'
import type { PythonIpc } from '../python/ipc'
import {
  parseCompletionQuery,
  parseSuggestionId,
  type CompletionDetail,
  type CompletionSuggestion,
  type HoverInfo,
  type SignatureHelpInfo
} from '../../shared/language'

/** Branche l'aide à la saisie (autocomplétion) sur les canaux IPC. */
export function registerLanguageIpc(files: FileService, python: PythonIpc): LanguageService {
  const service = createLanguageService({
    // Le serveur Pyright tourne avec le Node intégré à Electron : l'élève n'a pas besoin d'installer Node.
    command: process.execPath,
    env: { ELECTRON_RUN_AS_NODE: '1' },
    serverScript: toUnpackedPath(require.resolve('pyright/langserver.index.js')),
    rootDir: files.defaultDir,
    librariesDir: python.librariesDir,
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

  ipcMain.handle('lang:resolve', async (_event, id: unknown): Promise<CompletionDetail | null> => {
    const parsed = parseSuggestionId(id)
    return parsed === null ? null : service.resolve(parsed)
  })

  ipcMain.handle('lang:hover', async (_event, query: unknown): Promise<HoverInfo | null> => {
    const parsed = parseCompletionQuery(query)
    if (!parsed) return null
    return service.hover({ ...parsed, documentPath: files.getDocumentPath() })
  })

  ipcMain.handle(
    'lang:signature',
    async (_event, query: unknown): Promise<SignatureHelpInfo | null> => {
      const parsed = parseCompletionQuery(query)
      if (!parsed) return null
      return service.signatureHelp({ ...parsed, documentPath: files.getDocumentPath() })
    }
  )

  // Ne jamais laisser le serveur tourner après la fermeture de PyLand.
  app.on('before-quit', () => service.stop())

  return service
}
