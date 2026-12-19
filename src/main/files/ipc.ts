import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { join } from 'path'
import { createFileService, type FileDialogs } from './fileService'
import { MAX_FILE_LENGTH, type FileOpenResult, type FileSaveResult } from '../../shared/files'

const PYTHON_FILTERS = [
  { name: 'Programmes Python', extensions: ['py'] },
  { name: 'Tous les fichiers', extensions: ['*'] }
]

function parentWindow(): BrowserWindow | undefined {
  return BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
}

const electronDialogs: FileDialogs = {
  async chooseFileToOpen(defaultDir) {
    const options: Electron.OpenDialogOptions = {
      title: 'Ouvrir un programme',
      defaultPath: defaultDir,
      properties: ['openFile'],
      filters: PYTHON_FILTERS
    }
    const parent = parentWindow()
    const result = parent
      ? await dialog.showOpenDialog(parent, options)
      : await dialog.showOpenDialog(options)
    return result.canceled ? null : (result.filePaths[0] ?? null)
  },
  async chooseFileToSave(defaultPath) {
    const options: Electron.SaveDialogOptions = {
      title: 'Enregistrer le programme',
      defaultPath,
      filters: PYTHON_FILTERS
    }
    const parent = parentWindow()
    const result = parent
      ? await dialog.showSaveDialog(parent, options)
      : await dialog.showSaveDialog(options)
    return result.canceled ? null : (result.filePath ?? null)
  }
}

/** Branche l'ouverture et l'enregistrement de fichiers sur les canaux IPC. */
export function registerFilesIpc(): void {
  const service = createFileService({
    dialogs: electronDialogs,
    defaultDir: join(app.getPath('documents'), 'PyLand')
  })

  ipcMain.handle('file:open', (): Promise<FileOpenResult> => service.open())

  ipcMain.handle('file:save', async (_event, content: unknown): Promise<FileSaveResult> => {
    if (typeof content !== 'string' || content.length > MAX_FILE_LENGTH) {
      return { ok: false, reason: 'erreur', message: 'Contenu invalide ou trop long.' }
    }
    return service.save(content)
  })
}
