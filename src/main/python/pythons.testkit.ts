import { execFile } from 'child_process'
import { promisify } from 'util'
import { detectPython } from './detector'
import type { PythonOk } from './runner'

/**
 * Pour les tests de fenêtres : les versions de Python installées qui ont Tkinter (3.13 a Tk 8.6,
 * 3.14 a Tk 9.0). Sous Windows, celles du lanceur `py` ; ailleurs, celle détectée. Vide sans écran.
 */
export async function pythonsWithTkinter(): Promise<PythonOk[]> {
  const detection = await detectPython(process.platform)
  const noScreen = process.platform === 'linux' && !process.env['DISPLAY']
  if (detection.status !== 'ok' || noScreen) return []
  if (process.platform !== 'win32') return detection.tkinter ? [detection] : []
  const found: PythonOk[] = []
  for (const version of ['3.13', '3.14']) {
    try {
      const { stdout } = await promisify(execFile)('py', [
        `-${version}`,
        '-c',
        'import sys, platform, tkinter; print(sys.executable); print(platform.python_version())'
      ])
      const [executable, full] = stdout.trim().split(/\r?\n/)
      found.push({ ...detection, executable, version: full })
    } catch {
      // version absente, ou sans Tkinter
    }
  }
  return found
}
