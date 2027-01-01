import { describe, expect, it } from 'vitest'
import type { ErrorExplainResult, ErrorExplanation } from './errorExplain'
import {
  appendErrorText,
  buildRunError,
  errorLineToShow,
  lastWindowError,
  MAX_ERROR_TEXT,
  type RunError
} from './runError'

const explanation: ErrorExplanation = {
  type: 'NameError',
  message: "name 'y' is not defined",
  title: 'Nom inconnu',
  explanation: 'Texte.',
  hints: [],
  known: true
}
const explained: ErrorExplainResult = { explained: true, explanation }

const STDERR = `Traceback (most recent call last):
  File "ton programme", line 3, in <module>
    f()
  File "outils.py", line 7, in f
    print(y)
NameError: name 'y' is not defined
`

describe('buildRunError', () => {
  it('reprend l’explication et trouve la ligne dans le fichier de l’élève', () => {
    const e = buildRunError(STDERR, 'ton programme', 'code', explained)
    expect(e).toEqual({ explanation, line: 3, source: 'f()', code: 'code', inWindow: false })
  })

  it('suit le nom du fichier enregistré', () => {
    const e = buildRunError(STDERR.replace('ton programme', 'jeu.py'), 'jeu.py', 'c', explained)
    expect(e?.line).toBe(3)
  })

  it('garde l’explication sans ligne quand aucune étape n’est dans le fichier de l’élève', () => {
    const e = buildRunError(STDERR, 'autre.py', 'c', explained)
    expect(e).toMatchObject({ line: null, source: null })
    expect(e?.explanation).toBe(explanation)
  })

  it('ne donne rien quand il n’y a rien à expliquer', () => {
    expect(buildRunError(STDERR, 'ton programme', 'c', { explained: false })).toBeNull()
  })
})

describe('lastWindowError', () => {
  const windowError = (name: string): string =>
    `Exception in Tkinter callback\nTraceback (most recent call last):\n` +
    `  File "C:\\Python\\tkinter\\__init__.py", line 2068, in __call__\n    return self.func(*args)\n` +
    `  File "ton programme", line 4, in dire\n    print(${name})\nNameError: name '${name}' is not defined\n`

  it('donne la dernière erreur de la fenêtre', () => {
    const text = lastWindowError(`note\n${windowError('a')}${windowError('b')}`)
    expect(text).toBe(windowError('b'))
    expect(buildRunError(text!, 'ton programme', 'c', explained)).toMatchObject({
      line: 4,
      source: 'print(b)',
      inWindow: true
    })
  })

  it('attend qu’une erreur soit complète, et garde la précédente en attendant', () => {
    const second = windowError('b')
    expect(lastWindowError(second.slice(0, -1))).toBeNull()
    expect(lastWindowError(windowError('a') + second.slice(0, 120))).toBe(windowError('a'))
  })

  it('ignore une erreur ordinaire', () => {
    expect(lastWindowError(STDERR)).toBeNull()
    expect(lastWindowError('')).toBeNull()
  })

  it('une erreur qui arrête le programme après celle d’une fenêtre n’est pas dans la fenêtre', () => {
    const e = buildRunError(windowError('a') + STDERR, 'ton programme', 'c', explained)
    expect(e).toMatchObject({ line: 3, inWindow: false })
  })
})

describe('errorLineToShow', () => {
  const error: RunError = {
    explanation,
    line: 3,
    source: null,
    code: 'print(1)',
    inWindow: false
  }

  it('donne la ligne tant que le même document montre le même code', () => {
    expect(errorLineToShow(error, 4, 4, 'print(1)')).toBe(3)
  })

  it('disparaît dès que le code change', () => {
    expect(errorLineToShow(error, 4, 4, 'print(12)')).toBeNull()
  })

  it('revient si l’élève retrouve exactement le même code', () => {
    expect(errorLineToShow(error, 4, 4, 'print(1)')).toBe(3)
  })

  it('disparaît dans un autre document, même avec le même texte', () => {
    expect(errorLineToShow(error, 4, 5, 'print(1)')).toBeNull()
    expect(errorLineToShow(error, null, 5, 'print(1)')).toBeNull()
  })

  it('ne donne rien sans erreur ou sans ligne', () => {
    expect(errorLineToShow(null, 4, 4, 'x')).toBeNull()
    expect(errorLineToShow({ ...error, line: null }, 4, 4, 'print(1)')).toBeNull()
  })
})

describe('appendErrorText', () => {
  it('ajoute à la suite', () => {
    expect(appendErrorText('a', 'b')).toBe('ab')
  })

  it('garde la fin quand le texte est trop long', () => {
    const long = appendErrorText('x'.repeat(MAX_ERROR_TEXT), 'FIN')
    expect(long.length).toBe(MAX_ERROR_TEXT)
    expect(long.endsWith('FIN')).toBe(true)
  })
})
