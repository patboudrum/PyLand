import { execFile } from 'child_process'
import { existsSync } from 'fs'
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { promisify } from 'util'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { detectPython } from './detector'
import {
  createPytestEnv,
  defaultExec,
  venvPythonPath,
  type Exec,
  type ExecResult
} from './pytestEnv'
import type { PythonOk } from './runner'
import { explainVenvFailure } from '../../shared/pytestEnv'

const execFileAsync = promisify(execFile)

// Les vrais fichiers d'installation, téléchargés par `npm run fetch:wheels`.
const realWheelsDir = join(process.cwd(), 'wheels')
const hasRealWheels = existsSync(realWheelsDir)

// Les tests « réels » créent de vrais environnements virtuels avec un vrai Python (sans internet).
const detection = await detectPython(process.platform)
const python = detection.status === 'ok' ? detection : null

const fakePython: PythonOk = {
  status: 'ok',
  command: 'python',
  args: [],
  version: '3.13.1',
  executable: 'C:\\fake\\python.exe',
  tkinter: true
}

let base: string
let dirCounter = 0

beforeAll(async () => {
  base = await mkdtemp(join(tmpdir(), 'pyland-pytestenv-'))
})

afterAll(async () => {
  await rm(base, { recursive: true, force: true })
})

async function freshDir(name: string): Promise<string> {
  const dir = join(base, `${name}-${++dirCounter}`)
  await mkdir(dir, { recursive: true })
  return dir
}

/** Dossier de fichiers d'installation factice : contient un « pytest » vide, de quoi passer le premier contrôle. */
async function fakeWheelsDir(): Promise<string> {
  const dir = await freshDir('fakewheels')
  await writeFile(join(dir, 'pytest-9.0.0-py3-none-any.whl'), '')
  await writeFile(join(dir, 'debugpy-1.8.0-py2.py3-none-any.whl'), '')
  return dir
}

const ok = (stdout = ''): ExecResult => ({ exitCode: 0, stdout, stderr: '', timedOut: false })

describe('explainVenvFailure', () => {
  it('reconnaît python3-venv manquant sous Linux et donne la commande', () => {
    const stderr =
      'The virtual environment was not created successfully because ensurepip is not available. On Debian/Ubuntu systems, you need to install the python3-venv package'
    const result = explainVenvFailure(stderr, 'linux')
    expect(result.reason).toBe('venv-indisponible')
    expect(result.message).toContain('sudo apt install python3-venv')
  })

  it('reconnaît ensurepip manquant ailleurs, sans commande Linux', () => {
    const result = explainVenvFailure('No module named ensurepip is not available', 'win32')
    expect(result.reason).toBe('venv-indisponible')
    expect(result.message).not.toContain('apt')
  })

  it('donne un message général pour un autre échec', () => {
    const result = explainVenvFailure('OSError: [Errno 28] No space left on device', 'win32')
    expect(result.reason).toBe('echec')
    expect(result.message).toContain('disque')
  })
})

describe('venvPythonPath', () => {
  it('suit la disposition de chaque système', () => {
    expect(venvPythonPath('/d', 'win32')).toMatch(/Scripts[\\/]python\.exe$/)
    expect(venvPythonPath('/d', 'linux')).toMatch(/bin[\\/]python$/)
  })
})

describe('createPytestEnv (échecs simulés, sans Python)', () => {
  it('signale des fichiers d’installation absents, sans rien lancer', async () => {
    const calls: string[][] = []
    const exec: Exec = async (_c, args) => {
      calls.push(args)
      return ok()
    }
    const env = createPytestEnv({
      venvDir: join(await freshDir('venv'), 'env'),
      wheelsDir: join(base, 'nexiste-pas'),
      exec
    })
    const result = await env.ensure(fakePython)
    expect(result).toMatchObject({ ok: false, reason: 'wheels-absentes' })
    expect(calls).toHaveLength(0)
  })

  it('signale des fichiers d’installation sans pytest', async () => {
    const dir = await freshDir('wheels-vides')
    await writeFile(join(dir, 'colorama-0.4.6-py2.py3-none-any.whl'), '')
    const env = createPytestEnv({ venvDir: join(await freshDir('v'), 'env'), wheelsDir: dir })
    expect(await env.ensure(fakePython)).toMatchObject({ ok: false, reason: 'wheels-absentes' })
  })

  it('signale debugpy absent (dossier wheels/ d’une ancienne version)', async () => {
    const dir = await freshDir('wheels-anciennes')
    await writeFile(join(dir, 'pytest-9.0.0-py3-none-any.whl'), '')
    const env = createPytestEnv({ venvDir: join(await freshDir('v'), 'env'), wheelsDir: dir })
    const result = await env.ensure(fakePython)
    expect(result).toMatchObject({ ok: false, reason: 'wheels-absentes' })
    expect(!result.ok && result.message).toContain('debugpy')
  })

  it('explique « python3-venv manquant » et ne laisse rien derrière lui', async () => {
    const venvDir = join(await freshDir('v'), 'env')
    const exec: Exec = async (_c, args) => {
      if (args.includes('venv')) {
        // Python a eu le temps de créer un début de dossier avant d'échouer.
        await mkdir(venvDir, { recursive: true })
        await writeFile(join(venvDir, 'pyvenv.cfg'), '')
        return {
          exitCode: 1,
          stdout: '',
          stderr: 'ensurepip is not available. install the python3-venv package',
          timedOut: false
        }
      }
      return ok()
    }
    const env = createPytestEnv({
      venvDir,
      wheelsDir: await fakeWheelsDir(),
      platform: 'linux',
      exec
    })
    const result = await env.ensure(fakePython)
    expect(result).toMatchObject({ ok: false, reason: 'venv-indisponible' })
    expect(!result.ok && result.message).toContain('sudo apt install python3-venv')
    expect(existsSync(venvDir)).toBe(false)
  })

  it('signale un délai dépassé à la création et à l’installation', async () => {
    const timeout: ExecResult = { exitCode: null, stdout: '', stderr: '', timedOut: true }
    const wheelsDir = await fakeWheelsDir()

    const slowVenv = createPytestEnv({
      venvDir: join(await freshDir('v'), 'env'),
      wheelsDir,
      exec: async () => timeout
    })
    const first = await slowVenv.ensure(fakePython)
    expect(first).toMatchObject({ ok: false, reason: 'echec' })
    expect(!first.ok && first.message).toContain('trop de temps')

    const slowPip = createPytestEnv({
      venvDir: join(await freshDir('v'), 'env'),
      wheelsDir,
      exec: async (_c, args) => (args.includes('pip') ? timeout : ok())
    })
    const second = await slowPip.ensure(fakePython)
    expect(second).toMatchObject({ ok: false, reason: 'echec' })
    expect(!second.ok && second.message).toContain('trop de temps')
  })

  it('signale l’échec de l’installation avec le détail technique', async () => {
    const env = createPytestEnv({
      venvDir: join(await freshDir('v'), 'env'),
      wheelsDir: await fakeWheelsDir(),
      exec: async (_c, args) =>
        args.includes('pip')
          ? { exitCode: 1, stdout: '', stderr: 'ERROR: No matching distribution', timedOut: false }
          : ok()
    })
    const result = await env.ensure(fakePython)
    expect(result).toMatchObject({ ok: false, reason: 'echec' })
    expect(!result.ok && result.detail).toContain('No matching distribution')
  })

  it('réessaie depuis zéro après un échec', async () => {
    let failing = true
    const venvDir = join(await freshDir('v'), 'env')
    const exec: Exec = async (_c, args) => {
      if (args.includes('venv')) {
        if (failing) return { exitCode: 1, stdout: '', stderr: 'boom', timedOut: false }
        await mkdir(venvDir, { recursive: true })
      }
      return ok('9.0.0\nC:\\env\\site-packages\n')
    }
    const env = createPytestEnv({
      venvDir,
      wheelsDir: await fakeWheelsDir(),
      exec
    })
    expect((await env.ensure(fakePython)).ok).toBe(false)
    failing = false
    expect((await env.ensure(fakePython)).ok).toBe(true) // l'échec n'est pas mémorisé
  })

  it('refuse de supprimer un dossier qui n’est pas un environnement', async () => {
    const venvDir = await freshDir('precieux')
    await writeFile(join(venvDir, 'mes-notes.txt'), 'à garder')
    const env = createPytestEnv({
      venvDir,
      wheelsDir: await fakeWheelsDir(),
      exec: async () => ok('9.0.0\nC:\\env\\site-packages\n')
    })
    const result = await env.ensure(fakePython)
    expect(result).toMatchObject({ ok: false, reason: 'echec' })
    expect(await readdir(venvDir)).toEqual(['mes-notes.txt'])
  })

  it('partage un seul travail entre deux demandes simultanées', async () => {
    let venvCalls = 0
    const venvDir = join(await freshDir('v'), 'env')
    const exec: Exec = async (_c, args) => {
      if (args.includes('venv')) {
        venvCalls++
        await mkdir(venvDir, { recursive: true })
      }
      await new Promise((r) => setTimeout(r, 30))
      return ok('9.0.0\nC:\\env\\site-packages\n')
    }
    const env = createPytestEnv({
      venvDir,
      wheelsDir: await fakeWheelsDir(),
      exec
    })
    const [a, b] = await Promise.all([env.ensure(fakePython), env.ensure(fakePython)])
    expect(a.ok && b.ok).toBe(true)
    expect(venvCalls).toBe(1)
  })
})

describe.skipIf(!python || !hasRealWheels)(
  'createPytestEnv (vrai Python, vrai pytest, sans internet)',
  () => {
    const realPython = python as PythonOk
    let venvDir: string
    let venvCalls = 0
    let pipCalls = 0

    /** Comme l'exécution réelle, en comptant les créations et installations. */
    const countingExec: Exec = (command, args, timeoutMs) => {
      if (args.includes('venv')) venvCalls++
      if (args.includes('pip') && args.includes('install')) pipCalls++
      return defaultExec(command, args, timeoutMs)
    }
    const makeEnv = (): ReturnType<typeof createPytestEnv> =>
      createPytestEnv({ venvDir, wheelsDir: realWheelsDir, exec: countingExec })

    beforeAll(async () => {
      venvDir = join(await freshDir('real'), 'pytest-env')
    })

    it('crée l’environnement, y installe pytest, et pytest y fait tourner un test', async () => {
      const result = await makeEnv().ensure(realPython)
      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.created).toBe(true)
      expect(result.pytestVersion).toMatch(/^\d+\.\d+/)
      expect(result.python).toBe(venvPythonPath(venvDir))
      expect(existsSync(join(result.libraryDir, 'debugpy', 'adapter'))).toBe(true)

      // Un vrai test pytest, lancé avec le Python de l'environnement.
      const dir = await freshDir('essai')
      // Sans ce fichier, pytest remonte et parcourt tout le dossier temporaire : il échoue si un autre
      // test y supprime un dossier au même moment. (Le vérificateur de leçons en pose un aussi.)
      await writeFile(join(dir, 'pytest.ini'), '[pytest]\n')
      await writeFile(join(dir, 'test_exemple.py'), 'def test_ok():\n    assert 1 + 1 == 2\n')
      const run = await execFileAsync(result.python, ['-m', 'pytest', '-q', dir], {
        env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' }
      })
      expect(run.stdout).toContain('1 passed')
    }, 180_000)

    it('réutilise l’environnement existant sans rien recréer', async () => {
      const venvBefore = venvCalls
      const pipBefore = pipCalls
      const started = Date.now()
      const result = await makeEnv().ensure(realPython)
      expect(result).toMatchObject({ ok: true, created: false })
      expect(venvCalls).toBe(venvBefore)
      expect(pipCalls).toBe(pipBefore)
      expect(Date.now() - started).toBeLessThan(10_000)
    }, 30_000)

    it('recrée l’environnement si pytest en a disparu, en partageant le travail entre appels simultanés', async () => {
      // On casse l'environnement : le marqueur est intact, mais pytest n'y est plus.
      await execFileAsync(venvPythonPath(venvDir), ['-m', 'pip', 'uninstall', '-y', 'pytest'])
      const venvBefore = venvCalls

      const env = makeEnv()
      const [a, b] = await Promise.all([env.ensure(realPython), env.ensure(realPython)])
      expect(a).toMatchObject({ ok: true, created: true })
      expect(b).toMatchObject({ ok: true, created: true })
      expect(venvCalls - venvBefore).toBe(1)
    }, 240_000)

    it('recrée l’environnement quand le Python de l’ordinateur change', async () => {
      const venvBefore = venvCalls
      const otherVersion: PythonOk = { ...realPython, version: '0.0.0' } // comme après une mise à jour de Python
      const result = await makeEnv().ensure(otherVersion)
      expect(result).toMatchObject({ ok: true, created: true })
      expect(venvCalls - venvBefore).toBe(1)
    }, 180_000)
  }
)
