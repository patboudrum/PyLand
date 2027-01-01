import { execFileSync } from 'child_process'
import { existsSync, readdirSync } from 'fs'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { detectPython } from '../detector'
import { startRun, type PythonOk, type StartRunOptions } from '../runner'
import { startStepping, type StepHandle } from './stepper'
import type { StepPause, StepVariable } from '../../../shared/stepper'
import type { RunExitEvent } from '../../../shared/run'

// Vrai Python et vrai debugpy (sans internet) : ignorés si l'un des deux manque.
const wheelsDir = join(process.cwd(), 'wheels')
const wheel = existsSync(wheelsDir)
  ? readdirSync(wheelsDir).find((name) => name.startsWith('debugpy-'))
  : undefined
const detection = await detectPython(process.platform)
const detected = detection.status === 'ok' ? detection : null

/** Toutes les versions acceptées par PyLand et installées sur cet ordinateur (lanceur `py`). */
function installedPythons(): PythonOk[] {
  if (!detected) return []
  const found = new Map([[detected.version.split('.').slice(0, 2).join('.'), detected]])
  for (const version of ['3.13', '3.14']) {
    if (process.platform !== 'win32' || found.has(version)) continue
    try {
      const executable = execFileSync(
        'py',
        [`-${version}`, '-c', 'import sys; print(sys.executable)'],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
      ).trim()
      found.set(version, { ...detected, version, executable })
    } catch {
      // Cette version n'est pas installée.
    }
  }
  return [...found.values()]
}

let base: string
let libraryDir: string

beforeAll(async () => {
  base = await mkdtemp(join(tmpdir(), 'pyland-steptest-'))
  libraryDir = join(base, 'lib')
  if (detected && wheel) {
    // debugpy est en Python pur : décompresser son fichier d'installation suffit.
    execFileSync(detected.executable, ['-m', 'zipfile', '-e', join(wheelsDir, wheel), libraryDir])
  }
}, 60_000)

afterAll(async () => {
  await rm(base, { recursive: true, force: true })
})

interface Session {
  pauses: StepPause[]
  stdout: string
  stderr: string
  exit: Omit<RunExitEvent, 'runId'>
}

type Source = { code: string } | { filePath: string }
const sourceOptions = (source: Source): { code: string; baseDir: string } | { filePath: string } =>
  'code' in source ? { code: source.code, baseDir: join(base, 'runs') } : source

/** Fait tourner un programme ; `onPause` décide de la suite (par défaut : ligne suivante). */
function session(
  python: PythonOk,
  source: Source,
  onPause: (handle: StepHandle, pause: StepPause, count: number) => void = (h) => h.step(),
  answers = '',
  breakpoints: number[] = []
): Promise<Session> {
  return new Promise((resolve, reject) => {
    const result = { pauses: [] as StepPause[], stdout: '', stderr: '' }
    let handle: StepHandle | undefined
    startStepping({
      python,
      ...sourceOptions(source),
      libraryDir,
      breakpoints,
      events: {
        onOutput: (stream, text) => (result[stream] += text),
        onPause: (pause) => {
          result.pauses.push(pause)
          onPause(handle!, pause, result.pauses.length)
        },
        onExit: (exit) => resolve({ ...result, exit })
      }
    }).then((h) => {
      handle = h
      if (answers) h.write(answers)
    }, reject)
  })
}

function normalRun(python: PythonOk, source: Source): Promise<Omit<Session, 'pauses'>> {
  return new Promise((resolve, reject) => {
    const result = { stdout: '', stderr: '' }
    startRun({
      python,
      ...sourceOptions(source),
      events: {
        onOutput: (stream, text) => (result[stream] += text),
        onExit: (exit) => resolve({ ...result, exit })
      }
    } as StartRunOptions).catch(reject)
  })
}

const lines = (s: Session): number[] => s.pauses.map((p) => p.line)
const values = (variables: StepVariable[] | null): Record<string, string> =>
  Object.fromEntries((variables ?? []).map((v) => [v.name, v.value]))

const pythons = wheel ? installedPythons() : []

describe.skipIf(pythons.length === 0)('startStepping', () => {
  it
    .skipIf(pythons.length === 0)
    .concurrent.each(pythons.map((python) => [python.version, python] as const))(
    'Python %s : avance ligne par ligne et montre les variables',
    async (_version, python) => {
      const code = [
        '# Un commentaire pour commencer', // 1
        '', // 2
        'def carre(x):', // 3
        '    r = x * x', // 4
        '    return r', // 5
        '', // 6
        'nom = input("Nom ? ")', // 7
        'total = 0', // 8
        'for i in [2, 3]:', // 9
        '    total = total + carre(i)', // 10
        'print(nom, total)' // 11
      ].join('\n')
      const s = await session(python, { code }, undefined, 'Léa\n')
      expect(lines(s)).toEqual([3, 7, 8, 9, 10, 4, 5, 10, 9, 10, 4, 5, 10, 9, 11])
      expect(s.stdout).toBe('Nom ? Léa 13\n')
      expect(s.stderr).toBe('')
      expect(s.exit).toMatchObject({ exitCode: 0 })

      // Dans la fonction : ses variables d'abord, puis celles du programme.
      const inside = s.pauses[6]
      expect(inside.scopes.map((scope) => scope.functionName)).toEqual(['carre', null])
      expect(values(inside.scopes[0].variables)).toEqual({ x: '2', r: '4' })
      expect(values(inside.scopes[1].variables)).toEqual({ nom: "'Léa'", total: '0', i: '2' })
      // Hors de la fonction : le programme seul, sans la fonction `carre` parmi les variables.
      const last = s.pauses[14]
      expect(last.scopes).toHaveLength(1)
      expect(values(last.scopes[0].variables)).toEqual({ nom: "'Léa'", total: '13', i: '3' })
      expect(last.scopes[0].variables).toContainEqual({ name: 'nom', value: "'Léa'", type: 'str' })
    },
    60_000
  )

  const python = pythons[0]

  it.concurrent(
    'n’entre ni dans Python ni dans un autre fichier de l’élève',
    async () => {
      // Crochets, espaces et accents dans le chemin : le programme doit être reconnu quand même.
      const dir = join(base, 'Mes [projets] été')
      await mkdir(dir, { recursive: true })
      await writeFile(join(dir, 'outils.py'), 'def g(y):\n    z = y + 1\n    return z\n', 'utf8')
      const filePath = join(dir, 'principal.py')
      const code = [
        'import random',
        'import outils',
        'a = random.randint(1, 1)',
        'b = outils.g(a)',
        'c = sorted([3, b], key=abs)',
        'print(c)'
      ].join('\n')
      await writeFile(filePath, code, 'utf8')
      const s = await session(python, { filePath })
      expect(s.stdout).toBe('[2, 3]\n')
      expect([...new Set(lines(s))]).toEqual([1, 2, 3, 4, 5, 6])
      // Les modules importés ne sont pas des variables pour l'élève.
      expect(values(s.pauses.at(-1)!.scopes[0].variables)).toEqual({ a: '1', b: '2', c: '[2, 3]' })
      // Le fichier est intact et rien n'est ajouté à côté de lui.
      expect(await readFile(filePath, 'utf8')).toBe(code)
      expect((await readdir(dir)).sort()).toEqual(['outils.py', 'principal.py'])
    },
    60_000
  )

  it.concurrent(
    '« Continuer » va jusqu’au bout sans autre pause',
    async () => {
      const code = 'x = 1\nfor i in range(3):\n    x = x + i\nprint(x)\n'
      const s = await session(python, { code }, (h, _p, n) => (n < 3 ? h.step() : h.resume()))
      expect(lines(s)).toEqual([1, 2, 3])
      expect(s.stdout).toBe('4\n')
      expect(s.exit).toMatchObject({ exitCode: 0 })
    },
    60_000
  )

  const LOOP = [
    'def carre(x):', // 1
    '    r = x * x', // 2
    '    return r', // 3
    'total = 0', // 4
    'for i in [1, 2, 3]:', // 5
    '    total = total + carre(i)', // 6
    'print(total)' // 7
  ].join('\n')

  it.concurrent(
    '« Passer la fonction » exécute l’appel d’un coup',
    async () => {
      const s = await session(python, { code: LOOP }, (h) => h.stepOver())
      expect(lines(s)).toEqual([1, 4, 5, 6, 5, 6, 5, 6, 5, 7])
      expect(s.stdout).toBe('14\n')
    },
    60_000
  )

  it.concurrent(
    '« Continuer » s’arrête à chaque passage sur un point d’arrêt',
    async () => {
      const s = await session(python, { code: LOOP }, (h) => h.resume(), '', [2, 7])
      expect(lines(s)).toEqual([1, 2, 2, 2, 7])
      expect(s.stdout).toBe('14\n')
    },
    60_000
  )

  it.concurrent(
    's’arrête une seule fois sur la première ligne, ou en avançant sur un point d’arrêt',
    async () => {
      const s = await session(python, { code: 'a = 1\nb = 2\nc = 3\n' }, undefined, '', [1, 2])
      expect(lines(s)).toEqual([1, 2, 3])
    },
    60_000
  )

  it.concurrent(
    'les points d’arrêt changent en cours de route',
    async () => {
      const s = await session(
        python,
        { code: LOOP },
        (h, _p, n) => {
          if (n === 1) h.setBreakpoints([6])
          if (n === 2) h.setBreakpoints([])
          h.resume()
        },
        '',
        [2]
      )
      expect(lines(s)).toEqual([1, 6])
      expect(s.exit).toMatchObject({ exitCode: 0 })
    },
    60_000
  )

  it.concurrent(
    'montre le contenu des objets de l’élève, pas celui des autres',
    async () => {
      const code = [
        'import datetime',
        'class Chat:',
        '    def __init__(self, nom):',
        '        self.nom = nom',
        '    def parler(self):',
        '        print(self.nom)',
        'jour = datetime.date(2026, 12, 31)',
        'mia = Chat("Mia")',
        'mia.parler()'
      ].join('\n')
      const s = await session(python, { code }, (h) => h.resume(), '', [4, 6])
      expect(lines(s)).toEqual([1, 4, 6])
      // `self` vide au début de `__init__`, rempli ensuite.
      const self = s.pauses
        .slice(1)
        .map((p) => p.scopes[0].variables!.find((v) => v.name === 'self'))
      expect(self[0]!.attributes).toEqual([])
      expect(self[1]!.attributes).toEqual([{ name: 'nom', value: "'Mia'", type: 'str' }])
      const program = s.pauses[2].scopes[1].variables!
      expect(program.find((v) => v.name === 'mia')!.attributes).toHaveLength(1)
      expect(program.find((v) => v.name === 'jour')).not.toHaveProperty('attributes')
    },
    60_000
  )

  it.concurrent.each([
    ['une erreur dans une fonction', 'def f(n):\n    return 1 / n\nprint("é")\nf(0)\n'],
    ['une erreur de syntaxe', '# test\nx = = 1\n'],
    ['une erreur pendant une autre', 'try:\n    int("a")\nexcept ValueError:\n    print(b)\n'],
    ['sys.exit', 'import sys\nprint(__name__, len(sys.argv))\nsys.exit(3)\n']
  ])(
    'se termine comme avec Exécuter : %s',
    async (name, code) => {
      const dir = join(base, name.replace(/\W/g, '_'))
      await mkdir(dir, { recursive: true })
      const filePath = join(dir, 'prog.py')
      await writeFile(filePath, code, 'utf8')
      const [stepped, normal] = await Promise.all([
        session(python, { filePath }),
        normalRun(python, { filePath })
      ])
      expect(stepped.stderr).toBe(normal.stderr)
      expect(stepped.stdout).toBe(normal.stdout)
      expect(stepped.exit).toEqual(normal.exit)
    },
    60_000
  )

  it.concurrent(
    's’arrête pendant une pause, une boucle infinie ou un input()',
    async () => {
      const stopped = await Promise.all([
        session(python, { code: 'x = 1\nx = 2\n' }, (h) => h.kill()),
        session(python, { code: 'x = 1\nwhile True:\n    pass\n' }, (h) => {
          h.resume()
          setTimeout(() => h.kill(), 500)
        }),
        session(python, { code: 'n = input("? ")\n' }, (h) => {
          h.step()
          setTimeout(() => h.kill(), 500)
        })
      ])
      for (const s of stopped) {
        expect(s.exit.stopped).toBe(true)
        expect(s.exit.error).toBeUndefined()
        expect(s.pauses).toHaveLength(1)
      }
    },
    60_000
  )

  it.concurrent(
    'refuse d’avancer quand le programme n’est pas en pause',
    async () => {
      let second: boolean[] = []
      await session(python, { code: 'x = 1\n' }, (h) => {
        h.step()
        second = [h.step(), h.resume()]
      })
      expect(second).toEqual([false, false])
    },
    60_000
  )

  it.skipIf(!python?.tkinter || (process.platform === 'linux' && !process.env['DISPLAY']))(
    'suit un programme Tkinter jusque dans la fonction appelée par la fenêtre',
    async () => {
      const code = [
        'import tkinter',
        'def fermer():',
        '    fenetre.destroy()',
        'fenetre = tkinter.Tk()',
        'fenetre.after(50, fermer)',
        'fenetre.mainloop()',
        'print("fini")'
      ].join('\n')
      const s = await session(python, { code })
      expect(lines(s)).toEqual([1, 2, 4, 5, 6, 3, 6, 7])
      expect(s.pauses[5].scopes.map((scope) => scope.functionName)).toEqual(['fermer', null])
      expect(s.stdout).toBe('fini\n')
      expect(s.exit).toMatchObject({ exitCode: 0 })
    },
    60_000
  )

  it.skipIf(!python?.tkinter || (process.platform === 'linux' && !process.env['DISPLAY']))(
    'se remet en pause à chaque clic, même après une erreur dans la fonction',
    async () => {
      const code = [
        'import tkinter',
        'def clic():',
        '    compte.append(1)',
        '    print(1 / (2 - len(compte)))',
        'compte = []',
        'fenetre = tkinter.Tk()',
        'bouton = tkinter.Button(fenetre, text="ok", command=clic)',
        'for delai in (100, 600, 1100):',
        '    fenetre.after(delai, bouton.invoke)',
        'fenetre.after(1600, fenetre.destroy)',
        'fenetre.mainloop()'
      ].join('\n')
      const s = await session(python, { code })
      const clicks = s.pauses.filter((pause) => pause.scopes[0].functionName === 'clic')
      expect(clicks.map((pause) => pause.line)).toEqual([3, 4, 3, 4, 3, 4])
      expect(s.stderr.match(/Exception in Tkinter callback/g)).toHaveLength(1)
      expect(s.exit).toMatchObject({ exitCode: 0 })
    },
    60_000
  )

  it.concurrent(
    'raccourcit les valeurs énormes',
    async () => {
      const s = await session(python, { code: 't = "a" * 100000\nliste = [0] * 50000\nprint()\n' })
      for (const variable of s.pauses.at(-1)!.scopes[0].variables!) {
        expect(variable.value.length).toBeLessThan(1_100)
      }
    },
    60_000
  )

  it.concurrent(
    'échoue clairement si debugpy est introuvable',
    async () => {
      await expect(
        startStepping({
          python,
          code: 'x = 1\n',
          baseDir: join(base, 'runs'),
          libraryDir: join(base, 'absent'),
          events: { onOutput: () => {}, onPause: () => {}, onExit: () => {} }
        })
      ).rejects.toThrow('L’exécution pas à pas n’a pas fonctionné')
    },
    60_000
  )
})
