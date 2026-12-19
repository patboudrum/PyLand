import { mkdtemp, rm } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { detectPython } from '../python/detector'
import { startRun, type PythonOk } from '../python/runner'
import type { ErrorExplanation } from '../../shared/errorExplain'
import { parsePythonError } from '../../shared/pythonError'
import { explainError } from './errorExplainer'
import { createLessonReader } from './lessonReader'

// Le fichier `lecons/erreurs.yaml` livré avec PyLand, face aux vraies erreurs d'un vrai Python :
// chaque motif est écrit pour le message anglais de Python, il doit donc être vérifié contre lui.
const detection = await detectPython(process.platform)
const python = detection.status === 'ok' ? detection : null

const reader = createLessonReader(join(__dirname, '..', '..', '..', 'lecons'))
let baseDir: string

beforeAll(async () => {
  baseDir = await mkdtemp(join(tmpdir(), 'pyland-guide-'))
})

afterAll(async () => {
  await rm(baseDir, { recursive: true, force: true })
})

function stderrOf(code: string): Promise<string> {
  return new Promise((resolve, reject) => {
    let stderr = ''
    startRun({
      python: python as PythonOk,
      code,
      baseDir,
      events: {
        onOutput: (stream, text) => {
          if (stream === 'stderr') stderr += text
        },
        onExit: () => resolve(stderr)
      }
    }).catch(reject)
  })
}

async function explain(code: string, lessonId: string | null = null): Promise<ErrorExplanation> {
  const error = parsePythonError(await stderrOf(code))
  expect(error, code).not.toBeNull()
  const result = explainError(
    error!,
    await reader.getErrorGuide(),
    await reader.getErrorLessons(lessonId)
  )
  if (!result.explained) throw new Error(`Pas d'explication pour : ${code}`)
  return result.explanation
}

describe('lecons/erreurs.yaml', () => {
  it('est valide et ne signale aucun problème', async () => {
    expect((await reader.list()).problems).toEqual([])
    expect((await reader.getErrorGuide()).size).toBeGreaterThan(0)
  })
})

describe.skipIf(!python)('lecons/erreurs.yaml face à de vraies erreurs Python', () => {
  it('NameError : le nom inconnu est repris dans le titre', async () => {
    const e = await explain('x = 1\nprint(prenom)\n')
    expect(e.title).toBe('Python ne connaît pas le nom « prenom »')
    expect(e.explanation).toContain('`prenom`')
    expect(e.known).toBe(true)
    expect(e.hints.length).toBeGreaterThan(0)
  })

  it('NameError avec suggestion de Python : explication trouvée et suggestion transmise', async () => {
    const e = await explain('prenom = "a"\nprint(prenon)\n')
    expect(e.title).toContain('prenon')
    expect(e.suggestion).toBe('prenom')
  })

  it.each([
    ['print("a"\nx = 2\n', 'Une parenthèse n’a jamais été fermée'.replace('’', "'")],
    ['x = [1, 2\nprint(x)\n', 'Une parenthèse n’a jamais été fermée'.replace('’', "'")],
    ['print("abc)\n', 'Un texte n’est pas terminé'.replace('’', "'")],
    ['if True\n    print(1)\n', 'Il manque un deux-points'],
    ['x = 1\nif x = 1:\n    pass\n', 'Un seul « = » pour comparer'],
    ['class = 1\n', 'Python ne comprend pas cette ligne']
  ])('SyntaxError : %j', async (code, title) => {
    const e = await explain(code)
    expect(e.type).toBe('SyntaxError')
    expect(e.title).toBe(title)
    expect(e.lesson).toEqual({ id: '01-bases/01-premier-print', title: 'Afficher un message' })
  })

  it('SyntaxError dans la leçon 2 : la leçon 1 est à revoir (lien écrit dans meta.yaml)', async () => {
    const e = await explain('print("a"\n', '01-bases/02-plusieurs-lignes')
    expect(e.lesson).toEqual({ id: '01-bases/01-premier-print', title: 'Afficher un message' })
  })

  it('SyntaxError dans la leçon 1 : pas de lien vers la leçon qu’on fait déjà', async () => {
    const e = await explain('print("a"\n', '01-bases/01-premier-print')
    expect(e.lesson).toBeUndefined()
  })

  it('une erreur sans leçon liée n’en propose pas', async () => {
    expect((await explain('print(1 / 0)\n')).lesson).toBeUndefined()
  })

  it('SyntaxError : le signe ouvert est repris dans l’explication', async () => {
    expect((await explain('x = [1, 2\n')).explanation).toContain('`[`')
  })

  it('IndentationError et TabError utilisent l’explication de SyntaxError', async () => {
    const indent = await explain('if True:\nprint(1)\n')
    expect(indent).toMatchObject({
      type: 'IndentationError',
      title: 'Python ne comprend pas cette ligne'
    })
    const tab = await explain('if True:\n\tx=1\n        y=2\n')
    expect(tab.type).toBe('TabError')
    expect(tab.known).toBe(true)
  })

  it('ZeroDivisionError', async () => {
    expect((await explain('print(1 / 0)\n')).title).toBe('Une division par zéro')
  })

  it('TypeError : texte + nombre, argument manquant, autre message', async () => {
    const concat = await explain('print("a" + 1)\n')
    expect(concat.title).toBe('Impossible d’additionner un texte et un nombre'.replace('’', "'"))
    expect(concat.explanation).toContain('`int`')
    const missing = await explain('def f(a, b):\n    pass\nf()\n')
    expect(missing.title).toBe('Il manque des valeurs à donner à la fonction')
    expect(missing.explanation).toContain('il en manque 2')
    const other = await explain('len(5)\n')
    expect(other.title).toBe('Une opération avec le mauvais type de valeur')
  })

  it('une erreur sans explication écrite reçoit le texte général', async () => {
    const e = await explain('import os\nos.nope()\n')
    expect(e.type).toBe('AttributeError')
    expect(e.known).toBe(false)
  })

  it('un programme arrêté par sys.exit ne donne rien à expliquer', async () => {
    expect(parsePythonError(await stderrOf('import sys\nsys.exit("fini")\n'))).toBeNull()
  })
})
