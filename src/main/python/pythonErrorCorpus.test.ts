import { mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { detectPython } from './detector'
import { startRun, type PythonOk } from './runner'
import { findStudentLine, parsePythonError } from '../../shared/pythonError'

// Vraies erreurs écrites par le vrai Python, passées par la vraie chaîne d'exécution (runner,
// fins de ligne normalisées) puis analysées. Ignoré si aucun Python compatible n'est installé.
const detection = await detectPython(process.platform)
const python = detection.status === 'ok' ? detection : null

let baseDir: string

beforeAll(async () => {
  baseDir = await mkdtemp(join(tmpdir(), 'pyland-errors-'))
})

afterAll(async () => {
  await rm(baseDir, { recursive: true, force: true })
})

function collect(
  options: { code: string; baseDir: string } | { filePath: string }
): Promise<{ stderr: string; exitCode: number | null }> {
  return new Promise<{ stderr: string; exitCode: number | null }>((resolve, reject) => {
    let stderr = ''
    startRun({
      ...options,
      python: python as PythonOk,
      events: {
        onOutput: (stream, text) => {
          if (stream === 'stderr') stderr += text
        },
        onExit: (exit) => resolve({ stderr, exitCode: exit.exitCode })
      }
    }).catch(reject)
  })
}

async function runCode(code: string): Promise<string> {
  return (await collect({ code, baseDir })).stderr
}

const isMain = (file: string): boolean => /[\\/]main\.py$/.test(file)

interface Case {
  nom: string
  code: string
  type: string
  /** Fragment attendu dans le message. */
  message: string
  line: number
}

const CASES: Case[] = [
  {
    nom: 'nom inconnu',
    code: 'x = 1\nprint(y)\n',
    type: 'NameError',
    message: "name 'y' is not defined",
    line: 2
  },
  {
    nom: 'parenthèse jamais fermée',
    code: 'print("a"\nx = 2\n',
    type: 'SyntaxError',
    message: "'(' was never closed",
    line: 1
  },
  {
    nom: 'guillemet oublié',
    code: 'print("abc)\n',
    type: 'SyntaxError',
    message: 'unterminated string literal',
    line: 1
  },
  {
    nom: 'deux-points oublié',
    code: 'if True\n    print(1)\n',
    type: 'SyntaxError',
    message: "expected ':'",
    line: 1
  },
  {
    nom: '= au lieu de ==',
    code: 'if x = 1:\n    pass\n',
    type: 'SyntaxError',
    message: "Maybe you meant '=='",
    line: 1
  },
  {
    nom: 'mot réservé',
    code: 'class = 1\n',
    type: 'SyntaxError',
    message: 'invalid syntax',
    line: 1
  },
  {
    nom: 'bloc non indenté',
    code: 'if True:\nprint(1)\n',
    type: 'IndentationError',
    message: 'expected an indented block',
    line: 2
  },
  {
    nom: 'indentation en trop',
    code: 'x = 1\n    y = 2\n',
    type: 'IndentationError',
    message: 'unexpected indent',
    line: 2
  },
  {
    nom: 'désindentation',
    code: 'if True:\n        x = 1\n    y = 2\n',
    type: 'IndentationError',
    message: 'unindent does not match',
    line: 3
  },
  {
    nom: 'tabulations mélangées',
    code: 'if True:\n\tx=1\n        y=2\n',
    type: 'TabError',
    message: 'inconsistent use of tabs',
    line: 3
  },
  {
    nom: 'texte + nombre',
    code: 'print("a" + 1)\n',
    type: 'TypeError',
    message: 'can only concatenate str',
    line: 1
  },
  {
    nom: 'argument manquant',
    code: 'def f(a):\n    pass\nf()\n',
    type: 'TypeError',
    message: 'missing 1 required positional argument',
    line: 3
  },
  {
    nom: 'division par zéro',
    code: 'a = 1\nprint(a / 0)\n',
    type: 'ZeroDivisionError',
    message: 'division by zero',
    line: 2
  },
  {
    nom: 'indice hors liste',
    code: 'l = [1]\nprint(l[3])\n',
    type: 'IndexError',
    message: 'list index out of range',
    line: 2
  },
  {
    nom: 'conversion impossible',
    code: 'int("abc")\n',
    type: 'ValueError',
    message: 'invalid literal for int()',
    line: 1
  },
  { nom: 'clé absente', code: 'd = {}\nd["a"]\n', type: 'KeyError', message: "'a'", line: 2 },
  {
    nom: 'attribut inconnu',
    code: 'x = 1\nx.foo()\n',
    type: 'AttributeError',
    message: "has no attribute 'foo'",
    line: 2
  },
  {
    nom: 'module absent',
    code: 'import nopemodule\n',
    type: 'ModuleNotFoundError',
    message: "No module named 'nopemodule'",
    line: 1
  },
  {
    nom: 'nom absent d’un module',
    code: 'from math import nope\n',
    type: 'ImportError',
    message: "cannot import name 'nope'",
    line: 1
  },
  {
    nom: 'fichier introuvable',
    code: 'open("nope.txt")\n',
    type: 'FileNotFoundError',
    message: 'No such file or directory',
    line: 1
  },
  {
    nom: 'input sans réponse',
    code: 'import os, sys\nsys.stdin = open(os.devnull)\ninput()\n',
    type: 'EOFError',
    message: 'EOF when reading a line',
    line: 3
  },
  {
    nom: 'variable locale avant valeur',
    code: 'def f():\n    print(a)\n    a = 1\nf()\n',
    type: 'UnboundLocalError',
    message: 'cannot access local variable',
    line: 2
  },
  {
    nom: 'récursion infinie',
    code: 'def f():\n    return f()\nf()\n',
    type: 'RecursionError',
    message: 'maximum recursion depth',
    line: 2
  },
  {
    nom: 'erreur dans une fonction',
    code: 'def f():\n    return 1/0\nf()\n',
    type: 'ZeroDivisionError',
    message: 'division by zero',
    line: 2
  },
  {
    nom: 'erreur enchaînée',
    code: 'try:\n    1/0\nexcept ZeroDivisionError:\n    raise ValueError("bad")\n',
    type: 'ValueError',
    message: 'bad',
    line: 4
  },
  {
    nom: 'erreur personnalisée',
    code: 'class MonErreur(Exception): pass\nraise MonErreur("oups")\n',
    type: 'MonErreur',
    message: 'oups',
    line: 2
  },
  {
    nom: 'message avec accents',
    code: 'raise ValueError("é à ç œ")\n',
    type: 'ValueError',
    message: 'é à ç œ',
    line: 1
  }
]

describe.skipIf(!python)('parsePythonError sur de vraies erreurs Python', () => {
  it.each(CASES)('$nom ($type)', async ({ code, type, message, line }) => {
    const error = parsePythonError(await runCode(code))
    expect(error).not.toBeNull()
    expect(error!.type).toBe(type)
    expect(error!.message).toContain(message)
    expect(findStudentLine(error!, isMain)).toBe(line)
  })

  it('un nom mal orthographié donne la suggestion de Python', async () => {
    const error = parsePythonError(await runCode('prenom = "a"\nprint(prenon)\n'))
    expect(error?.type).toBe('NameError')
    expect(error?.suggestion).toBe('prenom')
  })

  it('un programme sans erreur ne produit rien à analyser', async () => {
    expect(parsePythonError(await runCode('print("ok")\n'))).toBeNull()
  })

  it('sys.exit avec un message n’est pas une erreur', async () => {
    const r = await collect({ code: 'import sys\nsys.exit("fini")\n', baseDir })
    expect(r.exitCode).toBe(1)
    expect(parsePythonError(r.stderr)).toBeNull()
  })

  it('un avertissement écrit avant l’erreur ne gêne pas', async () => {
    const stderr = await runCode(
      'import sys\nprint("Attention", file=sys.stderr)\nraise ValueError("x")\n'
    )
    const error = parsePythonError(stderr)
    expect(error?.type).toBe('ValueError')
    expect(findStudentLine(error!, isMain)).toBe(3)
  })

  it('une erreur dans un module voisin désigne la ligne de l’élève qui l’a appelé', async () => {
    const main = join(baseDir, 'principal.py')
    await writeFile(join(baseDir, 'outils.py'), 'def diviser(a, b):\n    return a / b\n', 'utf8')
    await writeFile(main, 'import outils\n\nprint(outils.diviser(1, 0))\n', 'utf8')
    const { stderr } = await collect({ filePath: main })
    const error = parsePythonError(stderr)
    expect(error?.type).toBe('ZeroDivisionError')
    expect(error?.frames.map((f) => f.line)).toEqual([3, 2])
    expect(findStudentLine(error!, (f) => f.endsWith('principal.py'))).toBe(3)
    expect(findStudentLine(error!, (f) => f.endsWith('outils.py'))).toBe(2)
  })

  it('une erreur de syntaxe dans un module voisin est reliée à l’import de l’élève', async () => {
    const main = join(baseDir, 'principal2.py')
    await writeFile(join(baseDir, 'casse.py'), 'x = (1\n', 'utf8')
    await writeFile(main, 'import casse\n', 'utf8')
    const { stderr } = await collect({ filePath: main })
    const error = parsePythonError(stderr)
    expect(error?.type).toBe('SyntaxError')
    expect(findStudentLine(error!, (f) => f.endsWith('principal2.py'))).toBe(1)
  })
})
