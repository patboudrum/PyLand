import { describe, expect, it } from 'vitest'
import { findStudentFrame, findStudentLine, parsePythonError } from './pythonError'

const F = 'C:\\Users\\Eleve\\AppData\\Local\\Temp\\pyland-runs\\abc\\main.py'

describe('parsePythonError', () => {
  it('lit une erreur d’exécution simple', () => {
    const e = parsePythonError(
      `Traceback (most recent call last):\n  File "${F}", line 2, in <module>\n    print(y)\n          ^\nNameError: name 'y' is not defined\n`
    )
    expect(e).toEqual({
      type: 'NameError',
      qualifiedType: 'NameError',
      message: "name 'y' is not defined",
      frames: [{ file: F, line: 2, name: '<module>', source: 'print(y)' }]
    })
  })

  it('lit une erreur de syntaxe écrite sans en-tête', () => {
    const e = parsePythonError(
      `  File "${F}", line 1\n    print("a"\n         ^\nSyntaxError: '(' was never closed\n`
    )
    expect(e?.type).toBe('SyntaxError')
    expect(e?.message).toBe("'(' was never closed")
    expect(e?.frames).toEqual([{ file: F, line: 1, source: 'print("a"' }])
  })

  it('lit une IndentationError sans repère', () => {
    const e = parsePythonError(
      `  File "${F}", line 2\n    y = 2\nIndentationError: unexpected indent\n`
    )
    expect(e?.type).toBe('IndentationError')
    expect(e?.frames[0]).toEqual({ file: F, line: 2, source: 'y = 2' })
  })

  it('extrait la suggestion « Did you mean »', () => {
    const e = parsePythonError(
      `Traceback (most recent call last):\n  File "${F}", line 2, in <module>\n    print(prenon)\n          ^^^^^^\nNameError: name 'prenon' is not defined. Did you mean: 'prenom'?\n`
    )
    expect(e?.suggestion).toBe('prenom')
    expect(e?.message).toContain('Did you mean')
  })

  it('garde toutes les étapes, de la plus ancienne à la plus récente', () => {
    const e = parsePythonError(
      `Traceback (most recent call last):\n  File "${F}", line 3, in <module>\n    f()\n    ~^^\n  File "${F}", line 2, in f\n    return 1/0\n           ~^~\nZeroDivisionError: division by zero\n`
    )
    expect(e?.frames.map((f) => [f.line, f.name])).toEqual([
      [3, '<module>'],
      [2, 'f']
    ])
    expect(e?.frames[1].source).toBe('return 1/0')
  })

  it('ignore la ligne « [Previous line repeated » d’une récursion', () => {
    const e = parsePythonError(
      `Traceback (most recent call last):\n  File "${F}", line 3, in <module>\n    f()\n  File "${F}", line 2, in f\n    return f()\n  [Previous line repeated 996 more times]\nRecursionError: maximum recursion depth exceeded\n`
    )
    expect(e?.type).toBe('RecursionError')
    expect(e?.frames).toHaveLength(2)
  })

  it('garde seulement la dernière erreur d’une erreur enchaînée', () => {
    const e = parsePythonError(
      `Traceback (most recent call last):\n  File "${F}", line 2, in <module>\n    1/0\n    ~^~\nZeroDivisionError: division by zero\n\nDuring handling of the above exception, another exception occurred:\n\nTraceback (most recent call last):\n  File "${F}", line 4, in <module>\n    raise ValueError("bad")\nValueError: bad\n`
    )
    expect(e?.type).toBe('ValueError')
    expect(e?.message).toBe('bad')
    expect(e?.frames.map((f) => f.line)).toEqual([4])
  })

  it('ignore ce que le programme a écrit sur stderr avant l’erreur', () => {
    const e = parsePythonError(
      `Attention : fichier vide\nFile "x" bla\nTraceback (most recent call last):\n  File "${F}", line 1, in <module>\n    int("a")\nValueError: invalid literal\n`
    )
    expect(e?.type).toBe('ValueError')
    expect(e?.frames).toHaveLength(1)
  })

  it('accepte une erreur sans message, un message multiligne et un type avec module', () => {
    const base = `Traceback (most recent call last):\n  File "${F}", line 1, in <module>\n    raise X\n`
    expect(parsePythonError(`${base}ValueError\n`)?.message).toBe('')
    expect(parsePythonError(`${base}ValueError: a\nb\n`)?.message).toBe('a\nb')
    const q = parsePythonError(`${base}mon_module.MonErreur: oups\n`)
    expect(q?.type).toBe('MonErreur')
    expect(q?.qualifiedType).toBe('mon_module.MonErreur')
  })

  it('supporte les fins de ligne Windows', () => {
    const e = parsePythonError(
      `Traceback (most recent call last):\r\n  File "${F}", line 1, in <module>\r\n    x\r\nNameError: name 'x' is not defined\r\n`
    )
    expect(e?.message).toBe("name 'x' is not defined")
  })

  it.each([
    ['rien', ''],
    ['du texte quelconque', 'Bonjour\nle monde\n'],
    ['un message de sys.exit', 'fini\n'],
    [
      'une trace coupée',
      `Traceback (most recent call last):\n  File "${F}", line 1, in <module>\n`
    ],
    ['un en-tête seul', 'Traceback (most recent call last):\n']
  ])('renvoie null pour %s', (_nom, texte) => {
    expect(parsePythonError(texte)).toBeNull()
  })
})

describe('findStudentLine', () => {
  const other = 'C:\\Users\\Eleve\\Documents\\PyLand\\outils.py'
  const error = parsePythonError(
    `Traceback (most recent call last):\n  File "${F}", line 5, in <module>\n    outils.diviser(1, 0)\n  File "${other}", line 2, in diviser\n    return a / b\nZeroDivisionError: division by zero\n`
  )!

  it('donne la dernière étape située dans le fichier de l’élève', () => {
    expect(findStudentLine(error, (f) => f === F)).toBe(5)
  })

  it('prend la plus récente si le fichier de l’élève apparaît plusieurs fois', () => {
    const e = parsePythonError(
      `Traceback (most recent call last):\n  File "${F}", line 7, in <module>\n    f()\n  File "${F}", line 3, in f\n    1/0\nZeroDivisionError: division by zero\n`
    )!
    expect(findStudentLine(e, (f) => f === F)).toBe(3)
  })

  it('renvoie null si aucun fichier n’est celui de l’élève', () => {
    expect(findStudentLine(error, () => false)).toBeNull()
  })
})

describe('findStudentFrame', () => {
  it('donne l’étape entière (ligne, fonction, code)', () => {
    const e = parsePythonError(
      `Traceback (most recent call last):\n  File "${F}", line 4, in f\n    x = 1/0\nZeroDivisionError: division by zero\n`
    )!
    expect(findStudentFrame(e, (f) => f === F)).toEqual({
      file: F,
      line: 4,
      name: 'f',
      source: 'x = 1/0'
    })
    expect(findStudentFrame(e, () => false)).toBeNull()
  })
})
