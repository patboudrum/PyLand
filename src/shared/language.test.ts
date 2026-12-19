import { describe, expect, it } from 'vitest'
import { isHiddenName, parseCompletionQuery, parseSuggestionId, typedPrefix } from './language'

describe('typedPrefix', () => {
  const text = 'import math\nx = math.sq\nprint(élève_1'

  it('renvoie le mot juste avant le curseur', () => {
    expect(typedPrefix(text, 1, 11)).toBe('sq')
    expect(typedPrefix(text, 1, 9)).toBe('')
    expect(typedPrefix(text, 0, 6)).toBe('import'.slice(0, 6))
  })

  it('renvoie un préfixe vide juste après un point ou une parenthèse', () => {
    expect(typedPrefix(text, 1, 9)).toBe('') // après « x = math. »
    expect(typedPrefix('print(', 0, 6)).toBe('')
  })

  it('gère les lettres accentuées, les chiffres et le tiret bas', () => {
    expect(typedPrefix(text, 2, 13)).toBe('élève_1')
    expect(typedPrefix('__na', 0, 4)).toBe('__na')
  })

  it('ne plante pas hors du texte', () => {
    expect(typedPrefix('abc', 5, 2)).toBe('')
    expect(typedPrefix('abc', 0, 99)).toBe('abc')
  })
})

describe('isHiddenName', () => {
  it('cache les noms techniques par défaut', () => {
    expect(isHiddenName('__name__', '')).toBe(true)
    expect(isHiddenName('_interne', 'n')).toBe(true)
  })

  it('les montre quand l\u2019élève commence par un tiret bas', () => {
    expect(isHiddenName('__name__', '_')).toBe(false)
    expect(isHiddenName('__name__', '__na')).toBe(false)
  })

  it('ne cache pas les noms normaux', () => {
    expect(isHiddenName('sqrt', '')).toBe(false)
    expect(isHiddenName('mon_nom', '')).toBe(false)
  })
})

describe('parseCompletionQuery', () => {
  it('accepte une requête correcte', () => {
    expect(parseCompletionQuery({ text: 'a', line: 0, column: 1 })).toEqual({
      text: 'a',
      line: 0,
      column: 1
    })
  })

  it('refuse tout ce qui est mal formé', () => {
    expect(parseCompletionQuery(null)).toBeNull()
    expect(parseCompletionQuery('texte')).toBeNull()
    expect(parseCompletionQuery({ text: 1, line: 0, column: 0 })).toBeNull()
    expect(parseCompletionQuery({ text: '', line: -1, column: 0 })).toBeNull()
    expect(parseCompletionQuery({ text: '', line: 0, column: 1.5 })).toBeNull()
    expect(parseCompletionQuery({ text: '', line: 0 })).toBeNull()
    expect(parseCompletionQuery({ text: 'a'.repeat(1_000_001), line: 0, column: 0 })).toBeNull()
  })
})

describe('parseSuggestionId', () => {
  it('accepte un numéro de suggestion valide', () => {
    expect(parseSuggestionId(0)).toBe(0)
    expect(parseSuggestionId(199)).toBe(199)
  })

  it('refuse le reste', () => {
    expect(parseSuggestionId(-1)).toBeNull()
    expect(parseSuggestionId(200)).toBeNull()
    expect(parseSuggestionId(1.5)).toBeNull()
    expect(parseSuggestionId('3')).toBeNull()
    expect(parseSuggestionId(null)).toBeNull()
  })
})
