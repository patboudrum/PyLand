import { app, BrowserWindow, ipcMain } from 'electron'
import { join, parse } from 'path'
import { createCloseGuard } from './closeGuard'
import { createFileDialogHost } from './fileDialogHost'
import { createFileService, type FileService } from './fileService'
import { createFolderBrowser, listWindowsDrives, type PlaceDef } from './folderBrowser'
import { MAX_FILE_LENGTH, type FileOpenResult, type FileSaveResult } from '../../shared/files'
import type {
  FileDialogConfirmResult,
  FileDialogRequest,
  FolderAction,
  FolderView
} from '../../shared/fileDialog'

function parentWindow(): BrowserWindow | undefined {
  return BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
}

/** Raccourcis de la boîte « Ouvrir / Enregistrer » : le dossier de PyLand, puis les dossiers usuels. */
function createPlaces(defaultDir: string): PlaceDef[] {
  const places: PlaceDef[] = [
    { id: 'pyland', label: 'Mes programmes', path: defaultDir },
    { id: 'documents', label: 'Documents', path: app.getPath('documents') },
    { id: 'bureau', label: 'Bureau', path: app.getPath('desktop') },
    { id: 'accueil', label: 'Dossier personnel', path: app.getPath('home') }
  ]
  if (process.platform !== 'win32') {
    places.push({ id: 'racine', label: 'Ordinateur', path: parse(app.getPath('home')).root })
  }
  return places
}

/** Envoie la demande à l'interface, et la retire si la fenêtre est rechargée ou fermée. */
function notifyRenderer(request: FileDialogRequest, cancel: () => void): (() => void) | null {
  const window = parentWindow()
  if (!window || window.isDestroyed()) return null
  const contents = window.webContents
  contents.send('file-dialog:open', request)
  contents.once('did-start-loading', cancel)
  window.once('closed', cancel)
  return () => {
    window.removeListener('closed', cancel)
    if (!contents.isDestroyed()) contents.removeListener('did-start-loading', cancel)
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
  const defaultDir = join(app.getPath('documents'), 'PyLand')
  const dialogHost = createFileDialogHost({
    browser: createFolderBrowser({
      places: createPlaces(defaultDir),
      listDrives: process.platform === 'win32' ? listWindowsDrives : undefined,
      fallbackDir: app.getPath('documents')
    }),
    notify: notifyRenderer
  })
  const service = createFileService({ dialogs: dialogHost, defaultDir })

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

  // Boîte « Ouvrir / Enregistrer » dessinée dans l'interface : elle ne donne que des ordres
  // (entrer dans un dossier du dossier affiché, raccourci, nom de fichier), jamais de chemin.
  ipcMain.handle('file-dialog:view', (): Promise<FolderView | null> => dialogHost.view())

  ipcMain.handle('file-dialog:navigate', (_event, action: unknown): Promise<FolderView | null> => {
    const valid = parseFolderAction(action)
    return valid ? dialogHost.navigate(valid) : dialogHost.view()
  })

  ipcMain.handle(
    'file-dialog:confirm',
    async (_event, name: unknown, overwrite: unknown): Promise<FileDialogConfirmResult> => {
      if (typeof name !== 'string' || name.length > 300) {
        return { ok: false, reason: 'invalide', message: 'Ce nom de fichier n’est pas valide.' }
      }
      return dialogHost.confirm(name, overwrite === true)
    }
  )

  ipcMain.handle('file-dialog:cancel', (): void => dialogHost.cancel())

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

function parseFolderAction(action: unknown): FolderAction | null {
  if (typeof action !== 'object' || action === null) return null
  const { kind, name, id } = action as Record<string, unknown>
  if (kind === 'up') return { kind: 'up' }
  if (kind === 'enter' && typeof name === 'string' && name.length <= 300) return { kind, name }
  if (kind === 'place' && typeof id === 'string' && id.length <= 50) return { kind, id }
  return null
}
