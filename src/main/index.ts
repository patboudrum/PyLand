import { app, shell, BrowserWindow } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { guardWindowClose, registerFilesIpc } from './files/ipc'
import { registerLanguageIpc } from './language/ipc'
import { registerLessonsIpc } from './lessons/ipc'
import { registerProgressIpc } from './progress/ipc'
import { registerPythonIpc } from './python/ipc'

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1100,
    height: 720,
    show: false,
    title: 'PyLand',
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      // Sécurité : le renderer n'a aucun accès direct à Node.
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  guardWindowClose(mainWindow)

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  // Les liens externes s'ouvrent dans le navigateur, jamais dans l'application.
  mainWindow.webContents.setWindowOpenHandler((details) => {
    if (details.url.startsWith('https://')) shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // En développement : serveur Vite (rechargement à chaud). Sinon : fichier compilé.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('org.pyland.app')

  // F12 ouvre les outils de développement en dev ; Ctrl+R est ignoré en production.
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  const files = registerFilesIpc()
  const python = registerPythonIpc(files)
  const language = registerLanguageIpc(files, python)
  const progress = registerProgressIpc()
  registerLessonsIpc(python, progress)

  createWindow()

  // Le serveur d'autocomplétion démarre à l'avance : la première suggestion arrive alors sans attente.
  void language.warmUp(files.getDocumentPath())

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
