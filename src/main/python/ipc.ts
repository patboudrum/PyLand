import { app, ipcMain } from 'electron'
import { join } from 'path'
import { detectPython } from './detector'
import { createPytestEnv, type PytestEnvOutcome } from './pytestEnv'
import type { FileService } from '../files/fileService'
import type { LessonFolders } from '../lessons/lessonFolders'
import { createErrorPathRewriter, createPathMapper } from './errorPaths'
import { createOutputBatcher } from './outputBatcher'
import { resolveRunTarget } from './runTarget'
import { startRun, type PythonOk, type RunEvents, type RunHandle } from './runner'
import { startStepping, type StepHandle } from './stepper/stepper'
import type { PythonDetection } from '../../shared/python'
import type { PytestEnvResult } from '../../shared/pytestEnv'
import type { StepPauseEvent } from '../../shared/stepper'
import { parseBreakpoints } from '../../shared/stepDisplay'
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
  /** Dossier des bibliothèques livrées avec PyLand (CustomTkinter). */
  librariesDir: string
}

/** Dossier livré avec PyLand : à la racine en développement, dans les ressources une fois installée. */
function shippedDir(name: 'wheels' | 'bibliotheques'): string {
  return join(app.isPackaged ? process.resourcesPath : app.getAppPath(), name)
}

export function registerPythonIpc(
  files: FileService,
  folders: Pick<LessonFolders, 'prepare'>
): PythonIpc {
  const librariesDir = shippedDir('bibliotheques')
  let lastOk: PythonOk | null = null
  let current: RunHandle | null = null
  let busy = false
  /** Le programme en cours, s'il est exécuté pas à pas. */
  let stepping: StepHandle | null = null
  /** Points d'arrêt du pas à pas ; ils peuvent changer pendant sa préparation. */
  let breakpoints: number[] = []
  /** Demande d'arrêt reçue avant que le programme ne soit lancé (préparation du pas à pas). */
  let stopRequested = false
  let onStopRequested: () => void = () => undefined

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
    wheelsDir: shippedDir('wheels')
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

  /** Lance le programme de l'élève, normalement ou pas à pas. */
  const launch = async (
    sender: Electron.WebContents,
    code: unknown,
    lessonId: unknown,
    stepByStep: boolean
  ): Promise<RunStartResult> => {
    if (typeof code !== 'string' || code.length > MAX_CODE_LENGTH) {
      return { ok: false, reason: 'erreur', message: 'Code invalide ou trop long.' }
    }
    // Un seul programme à la fois. `busy` est levé avant toute attente, pour refuser
    // un second lancement même si deux clics arrivent presque en même temps.
    if (busy) return { ok: false, reason: 'deja-en-cours' }
    busy = true
    stopRequested = false
    const cancelled = new Promise<null>((resolve) => {
      onStopRequested = () => resolve(null)
    })

    try {
      if (!lastOk) await detect()
      if (!lastOk) {
        busy = false
        return { ok: false, reason: 'python-absent' }
      }

      // Pas à pas : debugpy vient de l'environnement de PyLand. Sa première préparation prend
      // plusieurs secondes ; l'élève peut l'interrompre (elle se termine alors sans lui).
      let libraryDir = ''
      if (stepByStep) {
        const env = await Promise.race([ensurePytestEnv(), cancelled])
        if (env === null) {
          busy = false
          return { ok: false, reason: 'annule' }
        }
        if (!env.ok) {
          busy = false
          return { ok: false, reason: 'erreur', message: env.message }
        }
        libraryDir = env.libraryDir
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

      const send = (
        channel: string,
        payload: RunOutputEvent | RunExitEvent | StepPauseEvent
      ): void => {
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
        send('python:output', { runId, stream, text, programName })
      )
      const events: RunEvents = {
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
          stepping = null
          busy = false
          send('python:exit', { runId, ...exit, programName })
        }
      }
      const options = {
        python: lastOk,
        librariesDir,
        ...(workDir !== null && { workDir }),
        ...(target.kind === 'file' ? { filePath: target.path } : { code, baseDir: runsDir })
      }
      let handle: RunHandle
      if (stepByStep) {
        const stepHandle = await startStepping({
          ...options,
          libraryDir,
          breakpoints,
          events: {
            ...events,
            onPause: (pause) => {
              batcher.flush() // ce que la ligne précédente a affiché, avant la pause
              send('python:pause', { runId, ...pause })
            }
          }
        })
        handle = stepHandle
        if (!exited) stepping = stepHandle
        stepHandle.setBreakpoints(breakpoints)
      } else {
        handle = await startRun({ ...options, events })
      }
      runId = handle.runId
      if (!exited) current = handle
      if (stopRequested) handle.kill()
      return { ok: true, runId, ...(target.kind === 'file' && { file: { name: target.name } }) }
    } catch (error) {
      current = null
      stepping = null
      busy = false
      const message = error instanceof Error ? error.message : String(error)
      return { ok: false, reason: 'erreur', message }
    }
  }

  ipcMain.handle('python:run', (event, code: unknown, lessonId: unknown) =>
    launch(event.sender, code, lessonId, false)
  )
  ipcMain.handle(
    'python:run-steps',
    (event, code: unknown, lessonId: unknown, lines: unknown): Promise<RunStartResult> => {
      if (!busy) breakpoints = parseBreakpoints(lines) ?? []
      return launch(event.sender, code, lessonId, true)
    }
  )
  ipcMain.handle('python:set-breakpoints', (_event, lines: unknown): void => {
    const parsed = parseBreakpoints(lines)
    if (!parsed) return
    breakpoints = parsed
    stepping?.setBreakpoints(parsed)
  })
  // Pas à pas : exécuter la ligne (en entrant ou non dans les fonctions), ou continuer. false si le programme n'est pas en pause.
  ipcMain.handle('python:step', (): boolean => stepping?.step() ?? false)
  ipcMain.handle('python:step-over', (): boolean => stepping?.stepOver() ?? false)
  ipcMain.handle('python:resume', (): boolean => stepping?.resume() ?? false)

  ipcMain.handle('python:input', (_event, text: unknown): boolean => {
    if (typeof text !== 'string' || text.length > MAX_INPUT_LENGTH) return false
    return current?.write(text) ?? false
  })

  ipcMain.handle('python:stop', () => {
    if (busy) {
      stopRequested = true
      onStopRequested()
    }
    current?.kill()
  })

  // Ne jamais laisser un programme d'élève tourner après la fermeture de PyLand.
  app.on('before-quit', () => current?.kill())

  return { ensurePython, ensurePytestEnv, librariesDir }
}
