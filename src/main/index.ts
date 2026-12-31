import { app, shell, BrowserWindow } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { guardWindowClose, registerFilesIpc } from './files/ipc'
import { registerLanguageIpc } from './language/ipc'
import { lessonsRoot, registerLessonsIpc } from './lessons/ipc'
import { createLessonFolders } from './lessons/lessonFolders'
import { createLessonReader } from './lessons/lessonReader'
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

  // Outil de test (jamais actif dans l'application installée) : un autre dossier « Documents ».
  const testDocuments = process.env['PYLAND_DOCUMENTS_DIR']
  if (!app.isPackaged && testDocuments) app.setPath('documents', testDocuments)

  const files = registerFilesIpc()
  const reader = createLessonReader(lessonsRoot())
  const folders = createLessonFolders({
    reader,
    baseDir: join(app.getPath('documents'), 'PyLand', 'Leçons')
  })
  const python = registerPythonIpc(files, folders)
  const language = registerLanguageIpc(files, python)
  const progress = registerProgressIpc(reader)
  registerLessonsIpc(reader, folders, python, progress)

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
