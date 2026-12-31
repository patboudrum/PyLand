import { describe, expect, it } from 'vitest'
import type { StepPause, StepVariable } from './stepper'
import { readableValue, sectionTitle, typeLabel, variableSections } from './stepVariables'

const v = (name: string, value: string, type = 'int'): StepVariable => ({ name, value, type })
const inProgram = (...variables: StepVariable[]): StepPause => ({
  line: 1,
  scopes: [{ functionName: null, variables }]
})
const inFunction = (local: StepVariable[], program: StepVariable[]): StepPause => ({
  line: 1,
  scopes: [
    { functionName: 'carre', variables: local },
    { functionName: null, variables: program }
  ]
})
/** Noms des variables marquées comme changées, section par section. */
const changed = (pause: StepPause, previous: StepPause | null): string[][] =>
  variableSections(pause, previous).map((s) =>
    (s.rows ?? []).filter((row) => row.changed).map((row) => row.name)
  )

describe('variableSections', () => {
  it('marque une variable créée ou modifiée, pas les autres', () => {
    const before = inProgram(v('a', '1'), v('b', '2'))
    expect(changed(inProgram(v('a', '1'), v('b', '3'), v('c', '0')), before)).toEqual([['b', 'c']])
    expect(changed(before, before)).toEqual([[]])
  })

  it('marque un changement de type, même si la valeur s’écrit pareil', () => {
    expect(changed(inProgram(v('a', 'x', 'B')), inProgram(v('a', 'x', 'A')))).toEqual([['a']])
  })

  it('ne marque rien à la première pause', () => {
    expect(changed(inProgram(v('a', '1')), null)).toEqual([[]])
  })

  it('en entrant dans une fonction : ses paramètres arrivent, le programme n’a pas changé', () => {
    const program = [v('x', '9')]
    const entered = inFunction([v('x', '2')], program)
    expect(changed(entered, inProgram(...program))).toEqual([['x'], []])
    expect(variableSections(entered, null).map((s) => s.title)).toEqual(['Dans carre', 'Programme'])
    // Au retour, seul ce que la ligne a changé dans le programme est marqué.
    expect(changed(inProgram(v('x', '9'), v('r', '4')), entered)).toEqual([['r']])
  })

  it('ne marque rien d’après une lecture qui a échoué', () => {
    const unreadable: StepPause = { line: 1, scopes: [{ functionName: null, variables: null }] }
    expect(variableSections(unreadable, null)[0].rows).toBeNull()
    expect(changed(inProgram(v('a', '1')), unreadable)).toEqual([[]])
  })
})

describe('textes', () => {
  it('écrit un objet simplement, même dans une liste, sans toucher aux textes', () => {
    const chat = '<__main__.Chat object at 0x000001F2A0>'
    expect(readableValue(v('c', chat, 'Chat'))).toBe('<objet Chat>')
    expect(readableValue(v('l', `[${chat}, ${chat}]`, 'list'))).toBe('[<objet Chat>, <objet Chat>]')
    expect(readableValue(v('t', `'${chat}'`, 'str'))).toBe(`'${chat}'`)
  })

  it('explique les types courants', () => {
    expect(typeLabel('str')).toBe('texte (str)')
    expect(typeLabel('Chat')).toBe('objet Chat')
    expect(typeLabel('')).toBe('')
  })

  it('cache les noms internes de Python', () => {
    expect(sectionTitle('<lambda>')).toBe('Dans une expression')
  })
})
