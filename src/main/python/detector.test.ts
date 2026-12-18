import { describe, expect, it } from 'vitest'
import { detectPython, getCandidates, type CommandRunner } from './detector'

function probe(version: [number, number, number], executable = 'C:\\Python\\python.exe'): string {
  return JSON.stringify({ version, executable })
}

/** Fabrique un faux lanceur de commandes à partir d'une table « commande -> réponse ». */
function fakeRunner(
  table: Record<string, { stdout?: string; exitCode?: number } | null>,
  tkinter = true
): { run: CommandRunner; calls: string[] } {
  const calls: string[] = []
  const run: CommandRunner = async (command, args) => {
    const full = [command, ...args].join(' ')
    calls.push(full)
    if (args.includes('import tkinter')) {
      return { stdout: '', exitCode: tkinter ? 0 : 1 }
    }
    const key = [command, ...args.filter((a) => a === '-3')].join(' ')
    const entry = table[key]
    if (!entry) return null
    return { stdout: entry.stdout ?? '', exitCode: entry.exitCode ?? 0 }
  }
  return { run, calls }
}

describe('detectPython', () => {
  it('trouve Python 3.13 avec Tkinter', async () => {
    const { run } = fakeRunner({ 'py -3': { stdout: probe([3, 13, 1]) } })
    const result = await detectPython('win32', run)
    expect(result).toMatchObject({
      status: 'ok',
      command: 'py',
      args: ['-3'],
      version: '3.13.1',
      tkinter: true
    })
  })

  it('accepte une version plus récente que le minimum', async () => {
    const { run } = fakeRunner({ python3: { stdout: probe([3, 14, 7]) } })
    const result = await detectPython('linux', run)
    expect(result).toMatchObject({ status: 'ok', version: '3.14.7' })
  })

  it('signale l’absence de Tkinter sans bloquer', async () => {
    const { run } = fakeRunner({ python3: { stdout: probe([3, 13, 0]) } }, false)
    const result = await detectPython('linux', run)
    expect(result).toMatchObject({ status: 'ok', tkinter: false })
  })

  it('renvoie « absent » quand aucune commande ne démarre', async () => {
    const { run } = fakeRunner({})
    expect(await detectPython('win32', run)).toEqual({ status: 'absent' })
  })

  it('ignore l’alias du Microsoft Store (code de sortie non nul)', async () => {
    const { run } = fakeRunner({
      py: { exitCode: 9009 },
      python: { exitCode: 9009 },
      python3: { exitCode: 9009 }
    })
    expect(await detectPython('win32', run)).toEqual({ status: 'absent' })
  })

  it('ignore une sortie inattendue', async () => {
    const { run } = fakeRunner({ python3: { stdout: 'Python 3.13.1' }, python: { stdout: '{}' } })
    expect(await detectPython('linux', run)).toEqual({ status: 'absent' })
  })

  it('renvoie « trop-ancien » avec la plus récente des versions trouvées', async () => {
    const { run } = fakeRunner({
      python3: { stdout: probe([3, 9, 2], '/usr/bin/python3') },
      python: { stdout: probe([3, 11, 4], '/usr/bin/python') }
    })
    expect(await detectPython('linux', run)).toEqual({
      status: 'trop-ancien',
      version: '3.11.4',
      executable: '/usr/bin/python'
    })
  })

  it('refuse Python 2', async () => {
    const { run } = fakeRunner({ python: { stdout: probe([2, 7, 18]) } })
    expect((await detectPython('linux', run)).status).toBe('trop-ancien')
  })

  it('passe à la commande suivante si la première est trop ancienne', async () => {
    const { run } = fakeRunner({
      'py -3': { stdout: probe([3, 8, 10]) },
      python: { stdout: probe([3, 13, 1]) }
    })
    expect(await detectPython('win32', run)).toMatchObject({
      status: 'ok',
      command: 'python',
      version: '3.13.1'
    })
  })

  it('essaie py -3 en premier sous Windows et python3 en premier ailleurs', () => {
    expect(getCandidates('win32')[0]).toEqual({ command: 'py', args: ['-3'] })
    expect(getCandidates('darwin')[0]).toEqual({ command: 'python3', args: [] })
    expect(getCandidates('linux')[0]).toEqual({ command: 'python3', args: [] })
  })
})
