import { describe, expect, it } from 'vitest'
import {
  toMonacoDetail,
  toMonacoHover,
  toMonacoKind,
  toMonacoRange,
  toMonacoSignatureHelp,
  toMonacoSuggestion
} from './languageBridge'

// Numéros fictifs : le code doit passer par les noms, pas supposer les numéros de Monaco.
const kinds = { Text: 100, Function: 101, Variable: 102, Module: 103, Keyword: 104, Class: 105 }

describe('toMonacoKind', () => {
  it('convertit les genres courants', () => {
    expect(toMonacoKind(3, kinds)).toBe(101) // fonction
    expect(toMonacoKind(6, kinds)).toBe(102) // variable
    expect(toMonacoKind(9, kinds)).toBe(103) // module
    expect(toMonacoKind(14, kinds)).toBe(104) // mot-clé
    expect(toMonacoKind(7, kinds)).toBe(105) // classe
  })

  it('retombe sur « texte » pour un genre inconnu ou absent de Monaco', () => {
    expect(toMonacoKind(999, kinds)).toBe(100)
    expect(toMonacoKind(21, kinds)).toBe(100) // « Constant » absent de cette table
  })
})

describe('toMonacoRange', () => {
  it('passe de la numérotation à partir de 0 à celle à partir de 1', () => {
    expect(toMonacoRange({ startLine: 0, startColumn: 4, endLine: 0, endColumn: 9 })).toEqual({
      startLineNumber: 1,
      startColumn: 5,
      endLineNumber: 1,
      endColumn: 10
    })
  })
})

describe('toMonacoSuggestion', () => {
  const defaultRange = { startLineNumber: 2, startColumn: 3, endLineNumber: 2, endColumn: 5 }

  it('utilise le mot en cours de frappe quand aucune zone n’est précisée', () => {
    const result = toMonacoSuggestion(
      { id: 7, label: 'sqrt', kind: 3, insertText: 'sqrt' },
      kinds,
      defaultRange
    )
    expect(result).toEqual({
      pylandId: 7,
      label: 'sqrt',
      kind: 101,
      insertText: 'sqrt',
      range: defaultRange
    })
  })

  it('utilise la zone de Pyright quand elle existe, et garde les clés de tri', () => {
    const result = toMonacoSuggestion(
      {
        id: 8,
        label: 'sep=',
        kind: 6,
        insertText: 'sep=',
        sortText: '05.sep',
        filterText: 'sep',
        range: { startLine: 4, startColumn: 6, endLine: 4, endColumn: 8 }
      },
      kinds,
      defaultRange
    )
    expect(result.range).toEqual({
      startLineNumber: 5,
      startColumn: 7,
      endLineNumber: 5,
      endColumn: 9
    })
    expect(result.sortText).toBe('05.sep')
    expect(result.filterText).toBe('sep')
  })
})

describe('toMonacoDetail', () => {
  it('met la documentation en Markdown et garde le type', () => {
    expect(
      toMonacoDetail({ detail: '(x: float) -> float', documentation: 'Racine carrée.' })
    ).toEqual({
      detail: '(x: float) -> float',
      documentation: { value: 'Racine carrée.' }
    })
  })

  it('n\u2019invente rien quand le détail est vide', () => {
    expect(toMonacoDetail({})).toEqual({})
  })
})

describe('toMonacoHover', () => {
  it('convertit le contenu et la zone', () => {
    expect(
      toMonacoHover({
        markdown: '```python\n(module) math\n```',
        range: { startLine: 3, startColumn: 4, endLine: 3, endColumn: 8 }
      })
    ).toEqual({
      range: { startLineNumber: 4, startColumn: 5, endLineNumber: 4, endColumn: 9 },
      contents: [{ value: '```python\n(module) math\n```' }]
    })
  })

  it('fonctionne sans zone', () => {
    expect(toMonacoHover({ markdown: 'texte' })).toEqual({ contents: [{ value: 'texte' }] })
  })
})

describe('toMonacoSignatureHelp', () => {
  it('convertit les signatures, les paramètres et le paramètre actif', () => {
    const result = toMonacoSignatureHelp({
      signatures: [
        {
          label: '(largeur, hauteur)',
          documentation: 'Aire.',
          parameters: [{ label: 'largeur' }, { label: [10, 16], documentation: 'La hauteur.' }],
          activeParameter: 1
        }
      ],
      activeSignature: 0,
      activeParameter: 1
    })
    expect(result).toEqual({
      signatures: [
        {
          label: '(largeur, hauteur)',
          documentation: { value: 'Aire.' },
          parameters: [
            { label: 'largeur' },
            { label: [10, 16], documentation: { value: 'La hauteur.' } }
          ],
          activeParameter: 1
        }
      ],
      activeSignature: 0,
      activeParameter: 1
    })
  })
})
