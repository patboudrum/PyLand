import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { join } from 'path'
import { createCloseGuard } from './closeGuard'
import { createFileService, type FileDialogs, type FileService } from './fileService'
import {
  MAX_FILE_LENGTH,
  type FileOpenResult,
  type FileSaveResult,
  type UnsavedChoice
} from '../../shared/files'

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

const closeGuard = createCloseGuard()

/**
 * Retarde la fermeture de la fenêtre quand le document a des modifications non enregistrées :
 * l'interface pose alors la question à l'élève (événement `window:close-requested`).
 */
export function guardWindowClose(window: BrowserWindow): void {
  const id = window.webContents.id
  window.on('close', (event) => {
    if (!closeGuard.shouldBlock(id)) return
    event.preventDefault()
    window.webContents.send('window:close-requested')
  })
  window.on('closed', () => closeGuard.forget(id))
}

/** Branche les fichiers (ouvrir, enregistrer, nouveau) et la confirmation sur les canaux IPC. */
export function registerFilesIpc(): FileService {
  const service = createFileService({
    dialogs: electronDialogs,
    defaultDir: join(app.getPath('documents'), 'PyLand')
  })

  function validContent(content: unknown): content is string {
    return typeof content === 'string' && content.length <= MAX_FILE_LENGTH
  }
  const invalidContent: FileSaveResult = {
    ok: false,
    reason: 'erreur',
    message: 'Contenu invalide ou trop long.'
  }

  ipcMain.handle('file:open', (): Promise<FileOpenResult> => service.open())

  ipcMain.handle('file:save', async (_event, content: unknown): Promise<FileSaveResult> => {
    return validContent(content) ? service.save(content) : invalidContent
  })

  ipcMain.handle('file:save-as', async (_event, content: unknown): Promise<FileSaveResult> => {
    return validContent(content) ? service.saveAs(content) : invalidContent
  })

  ipcMain.handle('file:new', (): void => service.newDocument())

  ipcMain.handle('file:confirm-unsaved', async (event, name: unknown): Promise<UnsavedChoice> => {
    const label = typeof name === 'string' ? name.slice(0, 100) : 'ce programme'
    const options: Electron.MessageBoxOptions = {
      type: 'warning',
      title: 'PyLand',
      message: `Enregistrer les modifications de « ${label} » ?`,
      detail: 'Si tu ne les enregistres pas, elles seront perdues.',
      buttons: ['Enregistrer', 'Ne pas enregistrer', 'Annuler'],
      defaultId: 0,
      cancelId: 2,
      noLink: true
    }
    const parent = BrowserWindow.fromWebContents(event.sender)
    const { response } = parent
      ? await dialog.showMessageBox(parent, options)
      : await dialog.showMessageBox(options)
    return response === 0 ? 'enregistrer' : response === 1 ? 'ne-pas-enregistrer' : 'annuler'
  })

  // L'interface signale si le document est modifié (pour retarder la fermeture de la fenêtre)...
  ipcMain.handle('window:set-dirty', (event, dirty: unknown): void => {
    closeGuard.setDirty(event.sender.id, dirty === true)
  })

  // ... et confirme la fermeture une fois la question réglée.
  ipcMain.handle('window:close-confirmed', (event): void => {
    closeGuard.confirm(event.sender.id)
    BrowserWindow.fromWebContents(event.sender)?.close()
  })

  return service
}
