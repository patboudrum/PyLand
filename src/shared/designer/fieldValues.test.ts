import { describe, expect, it } from 'vitest'
import { colorProblem, COLOR_NAMES, PALETTE, transparentAllowed } from './colors'
import { alignment, numberRule, parseList, parseNumber, withAlignment } from './fieldValues'

describe('nombres', () => {
  const whole = { min: 1, max: 50, decimals: false, optional: false }
  const value = (text: string, rule = whole): unknown => {
    const parsed = parseNumber(text, rule)
    return parsed.ok ? parsed.value : parsed.message
  }
  it('accepte la virgule française quand les décimales sont permises', () => {
    expect(value(' 12 ')).toBe(12)
    expect(value('2,5', { ...whole, decimals: true })).toBe(2.5)
    expect(value('2,5')).toMatch(/entier/)
  })
  it('refuse ce qui n’est pas un nombre, ou trop grand', () => {
    for (const text of ['abc', '1e3', '0x10', '1 2', '-', '.'])
      expect(value(text)).toMatch(/chiffres/)
    expect(value('51')).toBe('Il faut un nombre entre 1 et 50.')
  })
  it('un champ vide retire un réglage facultatif seulement', () => {
    expect(value('')).toMatch(/manque/)
    expect(value('', { ...whole, optional: true })).toBeUndefined()
  })
  it('permet des bornes négatives à un curseur, pas à une largeur', () => {
    expect(value('-10', numberRule('from', true))).toBe(-10)
    expect(value('-10', numberRule('width', false))).toMatch(/entre 1/)
    expect(Object.is(value('-0', numberRule('from', true)), 0)).toBe(true)
  })
})

it('lit les choix d’un menu, un par ligne', () => {
  expect(parseList('Petite\n\n  Grande \n')).toEqual({ ok: true, value: ['Petite', 'Grande'] })
  expect(parseList(' \n').ok).toBe(false)
})

describe('position dans la case', () => {
  it('passe de sticky à une position, et retour', () => {
    for (const direction of ['horizontal', 'vertical'] as const)
      for (const next of ['start', 'center', 'end', 'stretch'] as const)
        expect(alignment(withAlignment('nsew', direction, next), direction)).toBe(next)
  })
  it('ne touche pas à l’autre direction, et garde l’ordre nsew', () => {
    expect(withAlignment('ns', 'horizontal', 'stretch')).toBe('nsew')
    expect(withAlignment('nsew', 'vertical', 'center')).toBe('ew')
  })
})

describe('couleurs', () => {
  it('accepte les noms anglais et les codes', () => {
    for (const color of ['red', 'Light Blue', '#fff', '#FF0000', 'gray50'])
      expect(colorProblem(color, false)).toBeNull()
  })
  it('explique une couleur refusée', () => {
    expect(colorProblem('Bleu marine', false)).toContain('« navy »')
    for (const color of ['rougeatre', '#ff', 'gray101'])
      expect(colorProblem(color, false)).toMatch(/inconnue/)
  })
  it('réserve « transparent » aux fonds qui l’acceptent', () => {
    expect(colorProblem('transparent', true)).toBeNull()
    expect(colorProblem('transparent', false)).toMatch(/pas possible/)
    expect(transparentAllowed('customtkinter', 'label', 'background')).toBe(true)
    expect(transparentAllowed('customtkinter', 'check', 'background')).toBe(false)
    expect(transparentAllowed('tkinter', 'label', 'background')).toBe(false)
  })
  it('ne propose que des couleurs connues', () => {
    expect(PALETTE.filter(({ value }) => !COLOR_NAMES.has(value))).toEqual([])
  })
})
