import { app, ipcMain } from 'electron'
import { join } from 'path'
import { detectPython } from './detector'
import { createPytestEnv, type PytestEnvOutcome } from './pytestEnv'
import type { FileService } from '../files/fileService'
import type { LessonFolders } from '../lessons/lessonFolders'
import { createErrorPathRewriter, createPathMapper } from './errorPaths'
import { createOutputBatcher } from './outputBatcher'
import { resolveRunTarget } from './runTarget'
import { startRun, type PythonOk, type RunHandle } from './runner'
import type { PythonDetection } from '../../shared/python'
import type { PytestEnvResult } from '../../shared/pytestEnv'
import {
  UNNAMED_PROGRAM_NAME,
  type RunExitEvent,
  type RunOutputEvent,
  type RunStartResult
} from '../../shared/run'

const MAX_CODE_LENGTH = 1_000_000
const MAX_INPUT_LENGTH = 100_000

/** Branche la détection de Python et l'exécution de code sur les canaux IPC. */
export interface PythonIpc {
  /** Le Python détecté (lance la détection si elle n'a pas encore eu lieu). null s'il n'y en a pas. */
  ensurePython: () => Promise<PythonOk | null>
  /** Prépare l'environnement de pytest (le crée au premier besoin). */
  ensurePytestEnv: () => Promise<PytestEnvOutcome>
}

/** Fichiers d'installation de pytest : `wheels/` à la racine en développement, dans les ressources une fois installée. */
function wheelsRoot(): string {
  return app.isPackaged ? join(process.resourcesPath, 'wheels') : join(app.getAppPath(), 'wheels')
}

export function registerPythonIpc(
  files: FileService,
  folders: Pick<LessonFolders, 'prepare'>
): PythonIpc {
  let lastOk: PythonOk | null = null
  let current: RunHandle | null = null
  let busy = false

  async function detect(): Promise<PythonDetection> {
    // Outil de test (jamais actif dans l'application installée) : simule l'absence de Python.
    if (!app.isPackaged && process.env['PYLAND_SIMULATE_NO_PYTHON'] === '1') {
      return { status: 'absent' }
    }
    const detection = await detectPython(process.platform)
    lastOk = detection.status === 'ok' ? detection : null
    return detection
  }

  async function ensurePython(): Promise<PythonOk | null> {
    if (!lastOk) await detect()
    return lastOk
  }

  // L'environnement de pytest vit dans le dossier de données de PyLand, jamais chez l'élève.
  const pytestEnv = createPytestEnv({
    venvDir: join(app.getPath('userData'), 'pytest-env'),
    wheelsDir: wheelsRoot()
  })

  async function ensurePytestEnv(): Promise<PytestEnvOutcome> {
    const python = await ensurePython()
    if (!python) {
      return {
        ok: false,
        reason: 'python-absent',
        message: 'Python est introuvable : la correction automatique en a besoin.'
      }
    }
    return pytestEnv.ensure(python)
  }

  ipcMain.handle('python:detect', () => detect())

  // Le chemin du Python de l'environnement reste dans le processus principal.
  ipcMain.handle('pytest:ensure', async (): Promise<PytestEnvResult> => {
    const outcome = await ensurePytestEnv()
    return outcome.ok
      ? { ok: true, pytestVersion: outcome.pytestVersion, created: outcome.created }
      : outcome
  })

  ipcMain.handle(
    'python:run',
    async (event, code: unknown, lessonId: unknown): Promise<RunStartResult> => {
      if (typeof code !== 'string' || code.length > MAX_CODE_LENGTH) {
        return { ok: false, reason: 'erreur', message: 'Code invalide ou trop long.' }
      }
      // Un seul programme à la fois. `busy` est levé avant toute attente, pour refuser
      // un second lancement même si deux clics arrivent presque en même temps.
      if (busy) return { ok: false, reason: 'deja-en-cours' }
      busy = true

      try {
        if (!lastOk) await detect()
        if (!lastOk) {
          busy = false
          return { ok: false, reason: 'python-absent' }
        }

        // Document enregistré : on l'enregistre puis on lance le fichier à sa vraie place.
        // Document sans nom : fichier temporaire.
        const target = await resolveRunTarget(files, code)
        if (target.kind === 'error') {
          busy = false
          return { ok: false, reason: 'erreur', message: target.message }
        }

        // Leçon avec un dossier durable : le programme y lit et y écrit ses fichiers. Le renderer ne
        // donne qu'un identifiant, cherché parmi les leçons existantes.
        let workDir: string | null = null
        if (typeof lessonId === 'string') {
          const folder = await folders.prepare(lessonId)
          if (!folder.ok) {
            busy = false
            return {
              ok: false,
              reason: 'erreur',
              message: `Le programme n'a pas été lancé : ${folder.message}`
            }
          }
          workDir = folder.path
        }

        const sender = event.sender
        const send = (channel: string, payload: RunOutputEvent | RunExitEvent): void => {
          if (!sender.isDestroyed()) sender.send(channel, payload)
        }

        const runsDir = join(app.getPath('temp'), 'pyland-runs')
        // Dans les messages d'erreur de Python, le chemin du fichier devient son nom, ou « ton programme ».
        const programName = target.kind === 'file' ? target.name : UNNAMED_PROGRAM_NAME
        const rewriter = createErrorPathRewriter(
          createPathMapper(
            target.kind === 'file'
              ? { kind: 'file', path: target.path, name: target.name }
              : { kind: 'temp', baseDir: runsDir }
          )
        )

        let runId = ''
        let exited = false
        // La sortie est regroupée (quelques dizaines de ms) pour ne pas saturer l'interface.
        const batcher = createOutputBatcher((stream, text) =>
          send('python:output', { runId, stream, text })
        )
        const handle = await startRun({
          python: lastOk,
          ...(workDir !== null && { workDir }),
          ...(target.kind === 'file' ? { filePath: target.path } : { code, baseDir: runsDir }),
          events: {
            onOutput: (stream, text) => {
              if (stream === 'stderr') {
                const shown = rewriter.push(text)
                if (shown) batcher.push(stream, shown)
              } else batcher.push(stream, text)
            },
            onExit: (exit) => {
              const rest = rewriter.flush()
              if (rest) batcher.push('stderr', rest)
              batcher.flush() // la sortie doit arriver avant l'événement de fin
              exited = true
              current = null
              busy = false
              send('python:exit', { runId, ...exit, programName })
            }
          }
        })
        runId = handle.runId
        if (!exited) current = handle
        return { ok: true, runId, ...(target.kind === 'file' && { file: { name: target.name } }) }
      } catch (error) {
        current = null
        busy = false
        return { ok: false, reason: 'erreur', message: String(error) }
      }
    }
  )

  ipcMain.handle('python:input', (_event, text: unknown): boolean => {
    if (typeof text !== 'string' || text.length > MAX_INPUT_LENGTH) return false
    return current?.write(text) ?? false
  })

  ipcMain.handle('python:stop', () => {
    current?.kill()
  })

  // Ne jamais laisser un programme d'élève tourner après la fermeture de PyLand.
  app.on('before-quit', () => current?.kill())

  return { ensurePython, ensurePytestEnv }
}
