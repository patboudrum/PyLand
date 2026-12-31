import { spawn } from 'child_process'
import { realpathSync } from 'fs'
import { mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import type { StepPause, StepScope, StepVariable } from '../../../shared/stepper'
import { startRun, type RunEvents, type RunHandle, type StartRunOptions } from '../runner'
import { createDapClient, type DapClient } from './dapClient'
import launcherSource from './pyland_step.py?raw'

/**
 * Exécution pas à pas. Trois acteurs : PyLand, l'« adaptateur » de debugpy (un processus à part,
 * piloté par ses entrées et sorties), et le programme de l'élève, qui s'y connecte grâce à
 * `pyland_step.py`. Le programme reste lancé par `startRun` : console, `input()` et arrêt sont
 * exactement ceux du bouton Exécuter.
 */

export interface StepEvents extends RunEvents {
  /** Le programme est en pause devant une ligne ; `step()` ou `resume()` le fait repartir. */
  onPause: (pause: StepPause) => void
}

export type StartStepOptions = Omit<StartRunOptions, 'events' | 'launcherArgs'> &
  ({ code: string; baseDir: string } | { filePath: string }) & {
    /** Dossier qui contient debugpy (`libraryDir` de l'environnement de PyLand). */
    libraryDir: string
    /** Lignes où « Continuer » s'arrête (à partir de 1). */
    breakpoints?: number[]
    events: StepEvents
  }

export interface StepHandle extends RunHandle {
  /** Exécute la ligne, en entrant dans les fonctions de l'élève. false si le programme n'est pas en pause. */
  step: () => boolean
  /** Exécute la ligne sans entrer dans les fonctions qu'elle appelle. false s'il n'est pas en pause. */
  stepOver: () => boolean
  /** Continue jusqu'au prochain point d'arrêt, ou jusqu'au bout. false s'il n'est pas en pause. */
  resume: () => boolean
  /** Remplace les points d'arrêt, que le programme soit en pause ou non. */
  setBreakpoints: (lines: number[]) => void
}

const START_TIMEOUT_MS = 15_000
const ABORT_GRACE_MS = 500
const VARIABLES_TIMEOUT_MS = 3_000
const MAX_VARIABLES = 200
const MAX_VALUE_LENGTH = 1_000
const MAX_ATTRIBUTES = 50
/** Objets dont on lit le contenu, au plus, à chaque pause (une demande à debugpy pour chacun). */
const MAX_OBJECTS = 30
const FAILURE_MESSAGE = 'L’exécution pas à pas n’a pas fonctionné. Réessaie, ou utilise Exécuter.'

/** Variable telle que debugpy la décrit. */
interface DapVariable {
  name: string
  value: string
  type?: string
  /** Numéro à donner pour lire le contenu de la valeur ; 0 si elle n'en a pas. */
  variablesReference: number
}

/** Objet d'une classe écrite dans le programme de l'élève, et non dans une bibliothèque. */
const STUDENT_OBJECT = /^<__main__\.[\w.]+ object at 0x/

interface Frame {
  id: number
  name: string
  line: number
  source?: { path?: string }
}

/** Forme unique d'un chemin, pour comparer (raccourcis et liens résolus, majuscules sous Windows). */
function comparablePath(path: string): string {
  let real = path
  try {
    real = realpathSync.native(path)
  } catch {
    // Fichier virtuel (`<string>`) ou disparu : on compare le texte.
  }
  return process.platform === 'win32' ? real.toLowerCase() : real
}

/** Écrit un chemin tel quel dans une règle de debugpy, où `[`, `*` et `?` ont un sens spécial. */
function literalPattern(path: string): string {
  return path.replace(/[[*?]/g, '[$&]')
}

/** Attend une promesse au plus `ms` millisecondes. */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Délai dépassé.')), ms)
    promise.then(resolve, reject).finally(() => clearTimeout(timer))
  })
}

export async function startStepping(options: StartStepOptions): Promise<StepHandle> {
  const { libraryDir, events, ...runOptions } = options

  // Lanceur seul dans son dossier : aucun autre fichier ne peut y masquer un module de Python.
  const launcherDir = await mkdtemp(join(tmpdir(), 'pyland-step-'))
  const adapter = spawn(options.python.executable, [join(libraryDir, 'debugpy', 'adapter')], {
    windowsHide: true,
    stdio: ['pipe', 'pipe', 'ignore'],
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' }
  })

  let run: RunHandle | null = null
  let finished = false
  let sessionEnded = false
  let failure: string | null = null
  /** Fil d'exécution en pause ; null tant que le programme tourne. */
  let pausedThread: number | null = null
  let enteredProgram = false
  let programPath = ''
  let breakpoints = options.breakpoints ?? []
  let connected = false

  const cleanUp = (): void => {
    client.close()
    adapter.kill()
    rm(launcherDir, { recursive: true, force: true }).catch(() => undefined)
  }

  /**
   * Panne de debugpy : on arrête le programme, plutôt que de le laisser courir hors de contrôle.
   * Quand un programme se termine, une demande en cours peut échouer juste avant l'annonce de sa
   * fin : on attend donc un instant pour ne pas prendre une fin normale pour une panne.
   */
  const abort = (reason: unknown): void => {
    setTimeout(() => {
      if (finished || sessionEnded || failure !== null) return
      failure = `${FAILURE_MESSAGE} (${reason instanceof Error ? reason.message : String(reason)})`
      run?.kill()
    }, ABORT_GRACE_MS)
  }

  const waiting = new Map<string, (body: unknown) => void>()
  const nextEvent = (name: string): Promise<unknown> =>
    new Promise((resolve) => waiting.set(name, resolve))

  const client: DapClient = createDapClient(adapter.stdout, adapter.stdin, (event, body) => {
    waiting.get(event)?.(body)
    if (event === 'terminated' || event === 'exited') sessionEnded = true
    if (event === 'stopped') {
      const { threadId } = body as { threadId: number }
      onStopped(threadId).catch(abort)
    }
  })

  const adapterLost = new Promise<never>((_resolve, reject) => {
    const lose = (reason: string): void => {
      client.close()
      reject(new Error(reason))
      abort(reason)
    }
    adapter.on('error', (error) => lose(error.message))
    adapter.on('close', () => lose('debugpy s’est arrêté'))
  })
  adapterLost.catch(() => undefined)

  const move = (command: 'stepIn' | 'next' | 'stepOut' | 'continue', threadId: number): void => {
    client.request(command, { threadId }).catch(abort)
  }

  async function readContent(variablesReference: number, max: number): Promise<DapVariable[]> {
    const { variables } = (await client.request(
      'variables',
      { variablesReference },
      VARIABLES_TIMEOUT_MS
    )) as { variables: DapVariable[] }
    return variables
      .filter((v) => v.type !== 'module') // `import random` n'est pas une variable pour l'élève
      .slice(0, max)
  }

  const toStepVariable = ({ name, value, type }: DapVariable): StepVariable => ({
    name,
    value: value.length > MAX_VALUE_LENGTH ? `${value.slice(0, MAX_VALUE_LENGTH)}…` : value,
    type: type ?? ''
  })

  async function readVariables(frame: Frame): Promise<StepVariable[] | null> {
    try {
      const { scopes } = (await client.request(
        'scopes',
        { frameId: frame.id },
        VARIABLES_TIMEOUT_MS
      )) as { scopes: { variablesReference: number }[] }
      if (scopes.length === 0) return []
      const variables = await readContent(scopes[0].variablesReference, MAX_VARIABLES)
      const objects = new Set(
        variables.filter((v) => STUDENT_OBJECT.test(v.value)).slice(0, MAX_OBJECTS)
      )
      return await Promise.all(
        variables.map(async (variable) => {
          const shown = toStepVariable(variable)
          if (!objects.has(variable)) return shown
          const content = await readContent(variable.variablesReference, MAX_ATTRIBUTES)
          return { ...shown, attributes: content.map(toStepVariable) }
        })
      )
    } catch {
      return null
    }
  }

  async function onStopped(threadId: number): Promise<void> {
    const { stackFrames } = (await client.request('stackTrace', { threadId })) as {
      stackFrames: Frame[]
    }
    const inProgram = (frame: Frame): boolean =>
      frame.source?.path !== undefined && comparablePath(frame.source.path) === programPath
    const top = stackFrames[0]

    if (!top || !inProgram(top)) {
      if (!enteredProgram)
        move('stepIn', threadId) // encore dans le lanceur : on entre
      else if (stackFrames.some(inProgram))
        move('stepOut', threadId) // autre fichier de l'élève
      else move('continue', threadId) // le programme est fini
      return
    }

    enteredProgram = true
    const frames = [top]
    if (top.name !== '<module>') {
      const main = stackFrames.find((frame) => frame.name === '<module>' && inProgram(frame))
      if (main) frames.push(main)
    }
    const scopes: StepScope[] = []
    for (const frame of frames) {
      scopes.push({
        functionName: frame.name === '<module>' ? null : frame.name,
        variables: await readVariables(frame)
      })
    }
    if (finished || failure !== null) return
    pausedThread = threadId
    events.onPause({ line: top.line, scopes })
  }

  const sendBreakpoints = (lines: number[]): Promise<unknown> =>
    client
      .request('setBreakpoints', {
        source: { path: run!.scriptPath },
        breakpoints: lines.map((line) => ({ line }))
      })
      .catch(() => undefined) // sans points d'arrêt, le pas à pas reste utilisable

  try {
    const launcherPath = join(launcherDir, 'pyland_step.py')
    await writeFile(launcherPath, launcherSource, 'utf8')

    // Sans fichier, le programme est écrit seul dans un sous-dossier de `baseDir`.
    const programPattern =
      'filePath' in options
        ? literalPattern(options.filePath)
        : join(literalPattern(options.baseDir), '**')

    const serverReady = nextEvent('debugpyWaitingForServer')
    const programConnected = nextEvent('initialized')
    await Promise.race([client.request('initialize', { adapterID: 'pyland' }), adapterLost])
    // La réponse à `attach` n'arrive qu'une fois le programme connecté : on ne l'attend pas ici.
    client
      .request(
        'attach',
        {
          listen: { host: '127.0.0.1', port: 0 }, // port libre choisi par le système
          justMyCode: true, // ne jamais entrer dans le code de Python ou des bibliothèques
          // Ni dans un autre fichier de l'élève : l'éditeur n'en montre qu'un à la fois.
          rules: [
            { path: literalPattern(launcherPath), include: true },
            { path: programPattern, include: true },
            { path: '**', include: false }
          ],
          subProcess: false,
          redirectOutput: false,
          variablePresentation: {
            special: 'hide',
            function: 'hide',
            class: 'hide',
            protected: 'inline'
          }
        },
        START_TIMEOUT_MS * 2
      )
      .catch(abort)
    const server = (await withTimeout(
      Promise.race([serverReady, adapterLost]),
      START_TIMEOUT_MS
    )) as { host: string; port: number }

    run = await startRun({
      ...runOptions,
      launcherArgs: [
        '-Xfrozen_modules=off', // évite un avertissement de debugpy dans la console
        launcherPath,
        libraryDir,
        server.host,
        String(server.port)
      ],
      events: {
        onOutput: events.onOutput,
        onExit: (exit) => {
          finished = true
          pausedThread = null
          cleanUp()
          if (exit.error) failure ??= `${FAILURE_MESSAGE} (${exit.error})`
          events.onExit(failure === null ? exit : { exitCode: null, signal: null, error: failure })
        }
      }
    } as StartRunOptions)
    programPath = comparablePath(run.scriptPath)

    // Le programme démarre pendant que l'appelant reçoit déjà de quoi l'arrêter.
    withTimeout(Promise.race([programConnected, adapterLost]), START_TIMEOUT_MS)
      .then(() => {
        // Relu ici : ils ont pu changer pendant le démarrage.
        connected = true
        return breakpoints.length > 0 ? sendBreakpoints(breakpoints) : undefined
      })
      .then(() => client.request('configurationDone'))
      .catch(abort)
  } catch (error) {
    cleanUp()
    throw new Error(
      `${FAILURE_MESSAGE} (${error instanceof Error ? error.message : String(error)})`,
      { cause: error }
    )
  }

  const go = (command: 'stepIn' | 'next' | 'continue'): boolean => {
    if (pausedThread === null || finished) return false
    const threadId = pausedThread
    pausedThread = null
    move(command, threadId)
    return true
  }

  const handle = run
  return {
    ...handle,
    kill: () => {
      sessionEnded = true // arrêt voulu : ce qui échoue ensuite n'est pas une panne
      handle.kill()
    },
    step: () => go('stepIn'),
    stepOver: () => go('next'),
    resume: () => go('continue'),
    setBreakpoints: (lines) => {
      breakpoints = lines
      if (connected && !finished) void sendBreakpoints(lines)
    }
  }
}
