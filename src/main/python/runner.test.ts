import { mkdtemp, readdir, rm } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { detectPython } from './detector'
import { startRun, type PythonOk } from './runner'
import type { OutputStream, RunExitEvent } from '../../shared/run'

// Ces tests lancent un vrai Python : ils sont ignorés si aucun Python compatible n'est installé.
const detection = await detectPython(process.platform)
const python = detection.status === 'ok' ? detection : null

interface Result {
  stdout: string
  stderr: string
  exit: Omit<RunExitEvent, 'runId'>
}

async function run(code: string, py: PythonOk): Promise<Result> {
  return new Promise((resolve, reject) => {
    let stdout = ''
    let stderr = ''
    startRun({
      python: py,
      code,
      baseDir,
      events: {
        onOutput: (stream: OutputStream, text: string) => {
          if (stream === 'stdout') stdout += text
          else stderr += text
        },
        onExit: (exit) => resolve({ stdout, stderr, exit })
      }
    }).catch(reject)
  })
}

let baseDir: string

beforeAll(async () => {
  baseDir = await mkdtemp(join(tmpdir(), 'pyland-test-'))
})

afterAll(async () => {
  await rm(baseDir, { recursive: true, force: true })
})

describe.skipIf(!python)('startRun (avec un vrai Python)', () => {
  it('renvoie la sortie standard et un code de sortie 0', async () => {
    const r = await run('print("Bonjour PyLand")', python!)
    expect(r.stdout.trim()).toBe('Bonjour PyLand')
    expect(r.stderr).toBe('')
    expect(r.exit.exitCode).toBe(0)
  })

  it('renvoie les erreurs sur le canal stderr avec un code de sortie 1', async () => {
    const r = await run('print(variable_inconnue)', python!)
    expect(r.exit.exitCode).toBe(1)
    expect(r.stderr).toContain('NameError')
    expect(r.stderr).toContain('variable_inconnue')
  })

  it('renvoie une SyntaxError pour du code mal écrit', async () => {
    const r = await run('print("oups"', python!)
    expect(r.exit.exitCode).toBe(1)
    expect(r.stderr).toContain('SyntaxError')
  })

  it('gère les caractères accentués et les emoji', async () => {
    const r = await run('print("Élève à Noël ✓ 🐍")', python!)
    expect(r.stdout.trim()).toBe('Élève à Noël ✓ 🐍')
  })

  it('affiche la sortie en direct, avant la fin du programme', async () => {
    const times: number[] = []
    const start = Date.now()
    await new Promise<void>((resolve, reject) => {
      startRun({
        python: python!,
        code: 'import time\nprint("un")\ntime.sleep(1)\nprint("deux")',
        baseDir,
        events: {
          onOutput: () => times.push(Date.now() - start),
          onExit: () => resolve()
        }
      }).catch(reject)
    })
    expect(times.length).toBeGreaterThanOrEqual(2)
    expect(times[1] - times[0]).toBeGreaterThan(500)
  })

  it('ne bloque pas sur input() : la lecture échoue avec EOFError', async () => {
    const r = await run('nom = input("Nom ? ")', python!)
    expect(r.exit.exitCode).toBe(1)
    expect(r.stderr).toContain('EOFError')
  })

  it('exécute un programme sans erreur ni sortie', async () => {
    const r = await run('x = 1 + 1', python!)
    expect(r.stdout).toBe('')
    expect(r.exit.exitCode).toBe(0)
  })

  it('peut être interrompu avec kill()', async () => {
    const exit = await new Promise<Omit<RunExitEvent, 'runId'>>((resolve, reject) => {
      startRun({
        python: python!,
        code: 'while True:\n    pass',
        baseDir,
        events: { onOutput: () => undefined, onExit: resolve }
      })
        .then((handle) => setTimeout(() => handle.kill(), 300))
        .catch(reject)
    })
    expect(exit.exitCode === 0).toBe(false)
  })

  it('supprime le dossier temporaire après l’exécution', async () => {
    await run('print(1)', python!)
    expect(await readdir(baseDir)).toEqual([])
  })
})

describe('startRun (Python introuvable)', () => {
  it('signale l’erreur au lieu de planter', async () => {
    const fake: PythonOk = {
      status: 'ok',
      command: 'python',
      args: [],
      version: '3.13.0',
      executable: join(tmpdir(), 'ce-python-nexiste-pas.exe'),
      tkinter: true
    }
    const r = await run('print(1)', fake)
    expect(r.exit.error).toBeTruthy()
    expect(r.exit.exitCode).toBeNull()
  })
})
