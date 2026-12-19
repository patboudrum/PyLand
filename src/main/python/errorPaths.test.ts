import { mkdir, mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { findStudentLine, parsePythonError } from '../../shared/pythonError'
import { createErrorPathRewriter, createPathMapper } from './errorPaths'
import { detectPython } from './detector'
import { startRun, type PythonOk } from './runner'

const isWindows = process.platform === 'win32'
const root = isWindows ? 'C:\\Users\\Eleve' : '/home/eleve'
const p = (...parts: string[]): string => join(root, ...parts)

describe('createPathMapper', () => {
  it('programme sans fichier : tout fichier du dossier temporaire devient « ton programme »', () => {
    const map = createPathMapper({ kind: 'temp', baseDir: p('Temp', 'pyland-runs') })
    expect(map(p('Temp', 'pyland-runs', 'abc-123', 'main.py'))).toBe('ton programme')
    expect(map(p('Temp', 'autre', 'main.py'))).toBeNull()
    expect(map(p('Temp', 'pyland-runs-2', 'main.py'))).toBeNull()
  })

  it('fichier enregistré : son chemin devient son nom', () => {
    const map = createPathMapper({ kind: 'file', path: p('Documents', 'jeu.py'), name: 'jeu.py' })
    expect(map(p('Documents', 'jeu.py'))).toBe('jeu.py')
  })

  it('fichier enregistré : un fichier voisin est donné à partir du dossier de l’élève', () => {
    const map = createPathMapper({ kind: 'file', path: p('Documents', 'jeu.py'), name: 'jeu.py' })
    expect(map(p('Documents', 'outils.py'))).toBe('outils.py')
    expect(map(p('Documents', 'lib', 'maths.py'))).toBe(join('lib', 'maths.py'))
  })

  it('laisse les fichiers de Python et des bibliothèques intacts', () => {
    const map = createPathMapper({ kind: 'file', path: p('Documents', 'jeu.py'), name: 'jeu.py' })
    expect(map(p('Python313', 'Lib', 'random.py'))).toBeNull()
    expect(map(p('Documents-autres', 'x.py'))).toBeNull()
    expect(map('<frozen importlib._bootstrap>')).toBeNull()
    expect(map('<string>')).toBeNull()
  })

  it('ignore la casse sous Windows seulement', () => {
    const file = { kind: 'file' as const, path: 'C:\\Users\\Eleve\\Jeu.py', name: 'Jeu.py' }
    expect(createPathMapper(file, 'win32')('c:\\users\\eleve\\jeu.py')).toBe('Jeu.py')
    expect(createPathMapper(file, 'win32')('C:/Users/Eleve/Jeu.py')).toBe('Jeu.py')
    expect(createPathMapper(file, 'linux')('c:\\users\\eleve\\jeu.py')).toBeNull()
  })
})

describe('createErrorPathRewriter', () => {
  const map = (path: string): string | null => (path.endsWith('main.py') ? 'ton programme' : null)
  const trace = (file: string): string =>
    `Traceback (most recent call last):\n  File "${file}", line 2, in <module>\n    print(y)\nNameError: name 'y' is not defined\n`

  it('remplace le chemin dans les lignes « File » et laisse le reste', () => {
    const r = createErrorPathRewriter(map)
    expect(r.push(trace('C:\\tmp\\x\\main.py'))).toBe(trace('ton programme'))
    expect(r.flush()).toBe('')
  })

  it('laisse intacts les chemins qui ne sont pas à l’élève', () => {
    const r = createErrorPathRewriter(map)
    const text = trace('C:\\Python313\\Lib\\random.py')
    expect(r.push(text)).toBe(text)
  })

  it('donne le même résultat quel que soit le découpage en morceaux', () => {
    const text = trace('C:\\tmp\\x\\main.py')
    const expected = trace('ton programme')
    for (let size = 1; size <= 12; size++) {
      const r = createErrorPathRewriter(map)
      let out = ''
      for (let i = 0; i < text.length; i += size) out += r.push(text.slice(i, i + size))
      out += r.flush()
      expect(out, `morceaux de ${size}`).toBe(expected)
    }
  })

  it('ne retient pas un texte qui ne peut pas être une ligne « File »', () => {
    const r = createErrorPathRewriter(map)
    expect(r.push('Entrez un nombre : ')).toBe('Entrez un nombre : ')
    expect(r.push('Attention')).toBe('Attention')
  })

  it('retient le début d’une ligne « File » jusqu’à sa fin, et la rend à la fin du programme', () => {
    const r = createErrorPathRewriter(map)
    expect(r.push('  File "C:\\tmp\\main.py", li')).toBe('')
    expect(r.push('ne 3, in <module>\n')).toBe('  File "ton programme", line 3, in <module>\n')
    expect(r.push('  Fi')).toBe('')
    expect(r.flush()).toBe('  Fi')
    expect(r.flush()).toBe('')
  })

  it('ne touche pas un chemin écrit ailleurs que dans une ligne « File »', () => {
    const r = createErrorPathRewriter(map)
    const text = "FileNotFoundError: [Errno 2] No such file or directory: 'C:\\tmp\\main.py'\n"
    expect(r.push(text)).toBe(text)
  })

  it('garde les accents et les espaces des chemins', () => {
    const r = createErrorPathRewriter(map)
    expect(r.push('  File "C:\\Mes Documents\\Élève\\main.py", line 1\n')).toBe(
      '  File "ton programme", line 1\n'
    )
  })
})

// Vrai Python, vrai runner : ce que l'élève voit réellement.
const detection = await detectPython(process.platform)
const python = detection.status === 'ok' ? detection : null

describe.skipIf(!python)('réécriture des chemins avec un vrai Python', () => {
  let base: string

  beforeAll(async () => {
    base = await mkdtemp(join(tmpdir(), 'pyland-paths-'))
  })

  afterAll(async () => {
    await rm(base, { recursive: true, force: true })
  })

  function stderrOf(
    options: { code: string; baseDir: string } | { filePath: string },
    mapper: ReturnType<typeof createPathMapper>
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const rewriter = createErrorPathRewriter(mapper)
      let stderr = ''
      startRun({
        ...options,
        python: python as PythonOk,
        events: {
          onOutput: (stream, text) => {
            if (stream === 'stderr') stderr += rewriter.push(text)
          },
          onExit: () => resolve(stderr + rewriter.flush())
        }
      }).catch(reject)
    })
  }

  it('programme sans fichier : « ton programme », sans chemin temporaire', async () => {
    const stderr = await stderrOf(
      { code: 'x = 1\nprint(y)\n', baseDir: base },
      createPathMapper({ kind: 'temp', baseDir: base })
    )
    expect(stderr).toContain('File "ton programme", line 2, in <module>')
    expect(stderr).not.toContain(base)
    const error = parsePythonError(stderr)!
    expect(findStudentLine(error, (f) => f === 'ton programme')).toBe(2)
  })

  it('erreur de syntaxe sans en-tête : « ton programme » aussi', async () => {
    const stderr = await stderrOf(
      { code: 'print("a"\n', baseDir: base },
      createPathMapper({ kind: 'temp', baseDir: base })
    )
    expect(stderr).toContain('File "ton programme", line 1')
    expect(findStudentLine(parsePythonError(stderr)!, (f) => f === 'ton programme')).toBe(1)
  })

  it('fichier enregistré dans un dossier avec espaces et accents, avec un import voisin', async () => {
    const folder = join(base, 'Mes projets é')
    await mkdir(folder)
    const main = join(folder, 'jeu.py')
    await writeFile(join(folder, 'outils.py'), 'def diviser(a, b):\n    return a / b\n', 'utf8')
    await writeFile(main, 'import outils\n\nprint(outils.diviser(1, 0))\n', 'utf8')
    const stderr = await stderrOf(
      { filePath: main },
      createPathMapper({ kind: 'file', path: main, name: 'jeu.py' })
    )
    expect(stderr).toContain('File "jeu.py", line 3, in <module>')
    expect(stderr).toContain('File "outils.py", line 2, in diviser')
    expect(stderr).not.toContain(folder)
    const error = parsePythonError(stderr)!
    expect(error.type).toBe('ZeroDivisionError')
    expect(findStudentLine(error, (f) => f === 'jeu.py')).toBe(3)
  })

  it('une erreur dans la bibliothèque de Python garde le chemin de celle-ci', async () => {
    const stderr = await stderrOf(
      { code: 'import json\njson.loads("{")\n', baseDir: base },
      createPathMapper({ kind: 'temp', baseDir: base })
    )
    expect(stderr).toContain('File "ton programme", line 2')
    expect(stderr).toMatch(/File ".*json[\\/]decoder\.py"/)
  })
})
