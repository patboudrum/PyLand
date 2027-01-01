import { spawn } from 'child_process'
import { randomUUID } from 'crypto'
import { mkdir, rm, writeFile } from 'fs/promises'
import { dirname, join } from 'path'
import type { PythonDetection } from '../../shared/python'
import { createNewlineNormalizer } from '../../shared/newlines'
import type { OutputStream, RunExitEvent } from '../../shared/run'
import { librariesEnv } from './libraries'

export type PythonOk = Extract<PythonDetection, { status: 'ok' }>

export interface RunEvents {
  onOutput: (stream: OutputStream, text: string) => void
  onExit: (event: Omit<RunExitEvent, 'runId'>) => void
}

export interface RunHandle {
  runId: string
  /** Chemin du programme lancé (reste dans le processus principal). */
  scriptPath: string
  /** Arrête le programme et tous les sous-processus qu'il a lancés. */
  kill: () => void
  /** Envoie du texte à l'entrée du programme (ce que lit `input()`). Renvoie false si impossible. */
  write: (text: string) => boolean
}

interface CommonRunOptions {
  python: PythonOk
  /**
   * Dossier courant du programme, là où `open("notes.txt")` cherche (dossier d'une leçon). Par défaut :
   * celui du programme. Il doit exister ; il n'est jamais supprimé.
   */
  workDir?: string
  /** Arguments de Python placés avant le programme (exécution pas à pas : le lanceur et ses options). */
  launcherArgs?: string[]
  /** Bibliothèques livrées avec PyLand, que le programme peut importer. */
  librariesDir?: string
  events: RunEvents
}

/** Programme sans fichier : le code est écrit dans un dossier temporaire, supprimé à la fin. */
interface TempRunOptions extends CommonRunOptions {
  code: string
  /** Dossier où créer le dossier temporaire de l'exécution. */
  baseDir: string
}

/**
 * Fichier enregistré de l'élève, lancé à sa vraie place (dossier courant = son dossier,
 * `import` entre fichiers possibles). Le fichier doit déjà contenir le code à exécuter ;
 * il n'est ni modifié ni supprimé.
 */
interface FileRunOptions extends CommonRunOptions {
  filePath: string
}

export type StartRunOptions = TempRunOptions | FileRunOptions

/**
 * Lance le programme de l'élève avec Python, dans un processus séparé.
 * La sortie arrive en direct via `events`.
 */
export async function startRun(options: StartRunOptions): Promise<RunHandle> {
  const { python, events } = options
  const runId = randomUUID()

  let scriptPath: string
  let programDir: string
  let tempDir: string | null = null
  if ('filePath' in options) {
    scriptPath = options.filePath
    programDir = dirname(options.filePath)
  } else {
    tempDir = join(options.baseDir, runId)
    scriptPath = join(tempDir, 'main.py')
    programDir = tempDir
    await mkdir(tempDir, { recursive: true })
    await writeFile(scriptPath, options.code, 'utf8')
  }

  // On lance directement l'exécutable de Python (et non le lanceur `py`) :
  // le processus qu'on contrôle est alors bien celui qui exécute le programme.
  // `-u` : sortie sans tampon, pour afficher les résultats en direct.
  const child = spawn(python.executable, ['-u', ...(options.launcherArgs ?? []), scriptPath], {
    cwd: options.workDir ?? programDir,
    windowsHide: true,
    // Hors Windows : le programme forme son propre groupe de processus,
    // ce qui permet d'arrêter d'un coup lui et ses enfants.
    detached: process.platform !== 'win32',
    stdio: ['pipe', 'pipe', 'pipe'],
    env: {
      ...process.env,
      ...librariesEnv(options.librariesDir),
      PYTHONIOENCODING: 'utf-8',
      PYTHONUNBUFFERED: '1',
      // Évite de remplir le dossier de l'élève de dossiers `__pycache__`.
      PYTHONDONTWRITEBYTECODE: '1'
    }
  })

  // Si le programme se termine (ou n'a pas d'entrée), écrire dans le tuyau échoue : sans gravité.
  child.stdin.on('error', () => undefined)
  child.stdout.setEncoding('utf8')
  child.stderr.setEncoding('utf8')
  // Sous Windows, Python écrit `\r\n` : on les ramène à `\n` (un normaliseur par flux,
  // car un `\r\n` peut être coupé entre deux morceaux).
  const normalizers = {
    stdout: createNewlineNormalizer(),
    stderr: createNewlineNormalizer()
  }
  const emit = (stream: OutputStream, text: string): void => {
    if (text) events.onOutput(stream, text)
  }
  child.stdout.on('data', (text: string) => emit('stdout', normalizers.stdout.push(text)))
  child.stderr.on('data', (text: string) => emit('stderr', normalizers.stderr.push(text)))

  let finished = false
  let stopped = false
  const finish = (event: Omit<RunExitEvent, 'runId'>): void => {
    if (finished) return
    finished = true
    // Le dossier temporaire (s'il y en a un) est supprimé une fois le programme terminé.
    // Le fichier de l'élève, lui, n'est jamais touché.
    const cleanup = tempDir ? rm(tempDir, { recursive: true, force: true }) : Promise.resolve()
    cleanup.catch(() => undefined).finally(() => events.onExit(event))
  }

  child.on('error', (error) => finish({ exitCode: null, signal: null, error: error.message }))
  // `close` (et non `exit`) : on attend d'avoir reçu toute la sortie.
  child.on('close', (exitCode, signal) => {
    emit('stdout', normalizers.stdout.flush())
    emit('stderr', normalizers.stderr.flush())
    finish({ exitCode, signal, ...(stopped && { stopped: true }) })
  })

  return {
    runId,
    scriptPath,
    write: (text) => {
      if (finished || stopped || !child.stdin.writable) return false
      child.stdin.write(text, 'utf8')
      return true
    },
    kill: () => {
      if (finished || stopped) return
      stopped = true
      killProcessTree(child.pid)
    }
  }
}

/**
 * Arrête un processus et tous ses descendants.
 * `child.kill()` ne suffit pas : sous Windows il laisse les sous-processus en vie.
 */
export function killProcessTree(pid: number | undefined): void {
  if (pid === undefined) return
  try {
    if (process.platform === 'win32') {
      // /T : tout l'arbre de processus, /F : arrêt forcé.
      spawn('taskkill', ['/PID', String(pid), '/T', '/F'], {
        windowsHide: true,
        stdio: 'ignore'
      }).on('error', () => undefined)
    } else {
      process.kill(-pid, 'SIGKILL') // PID négatif : tout le groupe
    }
  } catch {
    // Le processus est déjà terminé : rien à arrêter.
  }
}
