import { execFile } from 'child_process'
import { PYTHON_MIN_VERSION, type PythonDetection } from '../../shared/python'

export interface RunResult {
  stdout: string
  exitCode: number
}

/** Lance une commande. Renvoie null si elle n'a pas pu démarrer ou a dépassé le délai. */
export type CommandRunner = (command: string, args: string[]) => Promise<RunResult | null>

interface Candidate {
  command: string
  args: string[]
}

/** Commandes à essayer, dans l'ordre. Sous Windows, `py` est le lanceur officiel. */
export function getCandidates(platform: string): Candidate[] {
  if (platform === 'win32') {
    return [
      { command: 'py', args: ['-3'] },
      { command: 'python', args: [] },
      { command: 'python3', args: [] }
    ]
  }
  return [
    { command: 'python3', args: [] },
    { command: 'python', args: [] }
  ]
}

const PROBE_SCRIPT =
  'import sys, json; print(json.dumps({"version": list(sys.version_info[:3]), "executable": sys.executable}))'

export const defaultRunner: CommandRunner = (command, args) =>
  new Promise((resolve) => {
    execFile(
      command,
      args,
      {
        timeout: 5000,
        windowsHide: true,
        env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
      },
      (error, stdout) => {
        if (!error) return resolve({ stdout: String(stdout), exitCode: 0 })
        const code = (error as NodeJS.ErrnoException & { code?: unknown }).code
        // Code de sortie non nul : la commande existe mais a échoué (ex. alias du Microsoft Store).
        if (typeof code === 'number') return resolve({ stdout: String(stdout), exitCode: code })
        resolve(null)
      }
    )
  })

interface ProbeInfo {
  version: [number, number, number]
  executable: string
}

function parseProbe(stdout: string): ProbeInfo | null {
  try {
    const data: unknown = JSON.parse(stdout.trim())
    if (typeof data !== 'object' || data === null) return null
    const { version, executable } = data as { version?: unknown; executable?: unknown }
    if (
      !Array.isArray(version) ||
      version.length !== 3 ||
      !version.every((n) => Number.isInteger(n)) ||
      typeof executable !== 'string'
    ) {
      return null
    }
    return { version: version as [number, number, number], executable }
  } catch {
    return null
  }
}

function isCompatible([major, minor]: ProbeInfo['version']): boolean {
  if (major !== PYTHON_MIN_VERSION.major) return major > PYTHON_MIN_VERSION.major
  return minor >= PYTHON_MIN_VERSION.minor
}

function compareVersions(a: ProbeInfo['version'], b: ProbeInfo['version']): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]
}

/** Cherche un Python 3 compatible sur l'ordinateur. */
export async function detectPython(
  platform: string,
  run: CommandRunner = defaultRunner
): Promise<PythonDetection> {
  let tooOld: ProbeInfo | null = null

  for (const { command, args } of getCandidates(platform)) {
    const result = await run(command, [...args, '-c', PROBE_SCRIPT])
    if (!result || result.exitCode !== 0) continue
    const info = parseProbe(result.stdout)
    if (!info) continue

    if (isCompatible(info.version)) {
      const tk = await run(command, [...args, '-c', 'import tkinter'])
      return {
        status: 'ok',
        command,
        args,
        version: info.version.join('.'),
        executable: info.executable,
        tkinter: tk?.exitCode === 0
      }
    }
    if (!tooOld || compareVersions(info.version, tooOld.version) > 0) tooOld = info
  }

  if (tooOld) {
    return {
      status: 'trop-ancien',
      version: tooOld.version.join('.'),
      executable: tooOld.executable
    }
  }
  return { status: 'absent' }
}
