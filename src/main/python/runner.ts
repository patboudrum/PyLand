import { spawn } from 'child_process'
import { randomUUID } from 'crypto'
import { mkdir, rm, writeFile } from 'fs/promises'
import { join } from 'path'
import type { PythonDetection } from '../../shared/python'
import type { OutputStream, RunExitEvent } from '../../shared/run'

export type PythonOk = Extract<PythonDetection, { status: 'ok' }>

export interface RunEvents {
  onOutput: (stream: OutputStream, text: string) => void
  onExit: (event: Omit<RunExitEvent, 'runId'>) => void
}

export interface RunHandle {
  runId: string
  /** Arrête le programme (l'arrêt complet, avec ses sous-processus, arrive en 2B). */
  kill: () => void
}

export interface StartRunOptions {
  python: PythonOk
  code: string
  /** Dossier où créer le dossier temporaire de l'exécution. */
  baseDir: string
  events: RunEvents
}

/**
 * Écrit le code de l'élève dans un fichier temporaire et le lance avec Python,
 * dans un processus séparé. La sortie arrive en direct via `events`.
 */
export async function startRun({
  python,
  code,
  baseDir,
  events
}: StartRunOptions): Promise<RunHandle> {
  const runId = randomUUID()
  const runDir = join(baseDir, runId)
  const scriptPath = join(runDir, 'main.py')
  await mkdir(runDir, { recursive: true })
  await writeFile(scriptPath, code, 'utf8')

  // On lance directement l'exécutable de Python (et non le lanceur `py`) :
  // le processus qu'on contrôle est alors bien celui qui exécute le programme.
  // `-u` : sortie sans tampon, pour afficher les résultats en direct.
  const child = spawn(python.executable, ['-u', scriptPath], {
    cwd: runDir,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUNBUFFERED: '1' }
  })

  child.stdout.setEncoding('utf8')
  child.stderr.setEncoding('utf8')
  child.stdout.on('data', (text: string) => events.onOutput('stdout', text))
  child.stderr.on('data', (text: string) => events.onOutput('stderr', text))

  let finished = false
  const finish = (event: Omit<RunExitEvent, 'runId'>): void => {
    if (finished) return
    finished = true
    // Le dossier temporaire est supprimé une fois le programme terminé.
    rm(runDir, { recursive: true, force: true })
      .catch(() => undefined)
      .finally(() => events.onExit(event))
  }

  child.on('error', (error) => finish({ exitCode: null, signal: null, error: error.message }))
  // `close` (et non `exit`) : on attend d'avoir reçu toute la sortie.
  child.on('close', (exitCode, signal) => finish({ exitCode, signal }))

  return { runId, kill: () => void child.kill() }
}
