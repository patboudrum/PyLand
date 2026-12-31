import { execFile } from 'child_process'
import { readdir, readFile, rm, writeFile } from 'fs/promises'
import { join } from 'path'
import { explainVenvFailure, type PytestEnvFailureReason } from '../../shared/pytestEnv'
import type { PythonOk } from './runner'

/**
 * Environnement virtuel géré par PyLand : il contient pytest (correction des leçons) et debugpy
 * (exécution pas à pas), que l'ordinateur de l'élève n'a pas.
 * Créé au premier besoin avec le Python détecté, installé **sans internet** à partir des fichiers
 * d'installation (« wheels ») livrés avec PyLand. Le Python de l'élève n'est jamais modifié.
 */

export interface ExecResult {
  /** null si la commande n'a pas pu démarrer ou a été arrêtée. */
  exitCode: number | null
  stdout: string
  stderr: string
  timedOut: boolean
}

/** Lance une commande et attend sa fin (injectable pour les tests). */
export type Exec = (command: string, args: string[], timeoutMs: number) => Promise<ExecResult>

export const defaultExec: Exec = (command, args, timeoutMs) =>
  new Promise((resolve) => {
    execFile(
      command,
      args,
      {
        timeout: timeoutMs,
        windowsHide: true,
        maxBuffer: 10 * 1024 * 1024,
        env: {
          ...process.env,
          PYTHONIOENCODING: 'utf-8',
          PIP_DISABLE_PIP_VERSION_CHECK: '1',
          PYTHONDONTWRITEBYTECODE: '1'
        }
      },
      (error, stdout, stderr) => {
        const failure = error as (NodeJS.ErrnoException & { killed?: boolean }) | null
        const exitCode = !failure ? 0 : typeof failure.code === 'number' ? failure.code : null
        resolve({
          exitCode,
          stdout: String(stdout),
          stderr: failure && exitCode === null ? `${stderr}\n${failure.message}` : String(stderr),
          timedOut: Boolean(failure?.killed)
        })
      }
    )
  })

export type PytestEnvOutcome =
  | {
      ok: true
      /** Python de l'environnement virtuel (celui qui a pytest). */
      python: string
      pytestVersion: string
      /** Dossier qui contient debugpy (celui des bibliothèques de l'environnement). */
      libraryDir: string
      created: boolean
    }
  | { ok: false; reason: PytestEnvFailureReason; message: string; detail?: string }

export interface PytestEnvOptions {
  /** Dossier de l'environnement virtuel (propre à PyLand : il peut être supprimé et recréé). */
  venvDir: string
  /** Dossier des fichiers d'installation (`.whl`) de pytest et de ses dépendances. */
  wheelsDir: string
  platform?: string
  exec?: Exec
}

export interface PytestEnv {
  /** Prépare l'environnement s'il ne l'est pas déjà. Des appels simultanés partagent un seul travail. */
  ensure: (python: PythonOk) => Promise<PytestEnvOutcome>
}

const MARKER_FILE = 'pyland-env.json'
const MARKER_VERSION = 1
const VENV_TIMEOUT_MS = 120_000
const INSTALL_TIMEOUT_MS = 180_000
const PROBE_TIMEOUT_MS = 20_000
const DETAIL_MAX = 1500
const PROBE_CODE =
  'import os, pytest, debugpy; print(pytest.__version__); print(os.path.dirname(os.path.dirname(os.path.abspath(debugpy.__file__))))'

interface Marker {
  version: number
  /** Python de l'ordinateur qui a servi à créer l'environnement. */
  basePython: string
  pythonVersion: string
  /** Fichiers d'installation utilisés : une nouvelle version de PyLand peut en apporter d'autres. */
  wheels: string[]
}

export function venvPythonPath(venvDir: string, platform: string = process.platform): string {
  return platform === 'win32'
    ? join(venvDir, 'Scripts', 'python.exe')
    : join(venvDir, 'bin', 'python')
}

function tail(text: string): string {
  const trimmed = text.trim()
  return trimmed.length > DETAIL_MAX ? `…${trimmed.slice(-DETAIL_MAX)}` : trimmed
}

async function listWheels(dir: string): Promise<string[]> {
  try {
    return (await readdir(dir)).filter((name) => name.toLowerCase().endsWith('.whl')).sort()
  } catch {
    return []
  }
}

async function readMarker(venvDir: string): Promise<Marker | null> {
  try {
    const data: unknown = JSON.parse(await readFile(join(venvDir, MARKER_FILE), 'utf8'))
    if (typeof data !== 'object' || data === null) return null
    const m = data as Partial<Marker>
    if (
      m.version !== MARKER_VERSION ||
      typeof m.basePython !== 'string' ||
      typeof m.pythonVersion !== 'string' ||
      !Array.isArray(m.wheels)
    ) {
      return null
    }
    return m as Marker
  } catch {
    return null
  }
}

export function createPytestEnv(options: PytestEnvOptions): PytestEnv {
  const { venvDir, wheelsDir } = options
  const platform = options.platform ?? process.platform
  const exec = options.exec ?? defaultExec
  const venvPython = venvPythonPath(venvDir, platform)
  let pending: Promise<PytestEnvOutcome> | null = null

  const fail = (
    reason: PytestEnvFailureReason,
    message: string,
    detail?: string
  ): PytestEnvOutcome => ({ ok: false, reason, message, ...(detail ? { detail } : {}) })

  /** Importe pytest et debugpy : prouve que l'environnement fonctionne vraiment. */
  async function probe(): Promise<{ pytestVersion: string; libraryDir: string } | null> {
    const result = await exec(venvPython, ['-c', PROBE_CODE], PROBE_TIMEOUT_MS)
    const [pytestVersion, libraryDir] = result.stdout.trim().split(/\r?\n/)
    return result.exitCode === 0 && pytestVersion && libraryDir
      ? { pytestVersion, libraryDir }
      : null
  }

  /**
   * Supprime l'ancien environnement. On ne supprime qu'un dossier qui ressemble à un environnement
   * virtuel (ou qui est vide) : jamais un dossier quelconque.
   */
  async function removeOldEnv(): Promise<string | null> {
    let entries: string[]
    try {
      entries = await readdir(venvDir)
    } catch {
      return null // n'existe pas
    }
    if (entries.length === 0) return null
    if (!entries.includes('pyvenv.cfg') && !entries.includes(MARKER_FILE)) {
      return `Le dossier « ${venvDir} » existe déjà et n’est pas un environnement PyLand : je n’y touche pas.`
    }
    try {
      await rm(venvDir, { recursive: true, force: true })
      return null
    } catch (error) {
      return `Impossible de supprimer l’ancien environnement : ${String(error)}`
    }
  }

  async function discard(): Promise<void> {
    await rm(venvDir, { recursive: true, force: true }).catch(() => undefined)
  }

  async function doEnsure(python: PythonOk): Promise<PytestEnvOutcome> {
    const wheels = await listWheels(wheelsDir)
    const missing = ['pytest', 'debugpy'].find(
      (tool) => !wheels.some((name) => name.toLowerCase().startsWith(`${tool}-`))
    )
    if (missing) {
      return fail(
        'wheels-absentes',
        `Les fichiers d’installation de ${missing} manquent dans PyLand. Réinstalle PyLand pour réparer.`,
        `Aucun fichier ${missing}-*.whl dans ${wheelsDir}. En développement : npm run fetch:wheels.`
      )
    }

    // Déjà prêt ? Le marqueur doit correspondre au Python et aux fichiers d'installation actuels,
    // et pytest doit répondre (le Python de départ a pu être désinstallé entre-temps).
    const marker = await readMarker(venvDir)
    if (
      marker &&
      marker.basePython === python.executable &&
      marker.pythonVersion === python.version &&
      marker.wheels.join('|') === wheels.join('|')
    ) {
      const probed = await probe()
      if (probed) return { ok: true, python: venvPython, ...probed, created: false }
    }

    const removalError = await removeOldEnv()
    if (removalError) return fail('echec', removalError)

    const creation = await exec(python.executable, ['-m', 'venv', venvDir], VENV_TIMEOUT_MS)
    if (creation.exitCode !== 0) {
      await discard()
      if (creation.timedOut) {
        return fail(
          'echec',
          'La préparation de la correction automatique a pris trop de temps. Réessaie.'
        )
      }
      const { reason, message } = explainVenvFailure(creation.stderr, platform)
      return fail(reason, message, tail(creation.stderr))
    }

    // `--no-index` : pip n'utilise que nos fichiers, il ne contacte jamais internet.
    const installation = await exec(
      venvPython,
      [
        '-m',
        'pip',
        'install',
        '--no-index',
        '--find-links',
        wheelsDir,
        '--disable-pip-version-check',
        '--no-warn-script-location',
        'pytest',
        'debugpy'
      ],
      INSTALL_TIMEOUT_MS
    )
    if (installation.exitCode !== 0) {
      await discard()
      return fail(
        'echec',
        installation.timedOut
          ? 'L’installation des outils de PyLand a pris trop de temps. Réessaie.'
          : 'Impossible d’installer les outils de PyLand dans l’environnement de PyLand. Réessaie ; si le problème continue, réinstalle PyLand.',
        tail(installation.stderr)
      )
    }

    const probed = await probe()
    if (!probed) {
      await discard()
      return fail('echec', 'Les outils de PyLand sont installés mais ne démarrent pas. Réessaie.')
    }

    const newMarker: Marker = {
      version: MARKER_VERSION,
      basePython: python.executable,
      pythonVersion: python.version,
      wheels
    }
    try {
      await writeFile(join(venvDir, MARKER_FILE), JSON.stringify(newMarker, null, 2), 'utf8')
    } catch (error) {
      await discard()
      return fail(
        'echec',
        'Impossible d’écrire dans le dossier de données de PyLand.',
        String(error)
      )
    }
    return { ok: true, python: venvPython, ...probed, created: true }
  }

  return {
    ensure(python) {
      // Un seul travail à la fois : deux demandes simultanées attendent le même résultat.
      pending ??= doEnsure(python)
        .catch((error: unknown) => fail('echec', 'Erreur inattendue.', String(error)))
        .finally(() => {
          pending = null
        })
      return pending
    }
  }
}
