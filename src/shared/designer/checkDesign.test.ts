import { describe, expect, it } from 'vitest'
import { checkDesign } from './checkDesign'
import type { Design, DesignElement, Settings } from './design'
import { design, element, grid } from './designer.testkit'
import { definedNames, nameProblem } from './names'

const label = (name: string, place = {}): DesignElement =>
  element('label', name, place, { text: '' })
const messages = (d: Design, used: string[] = []): string[] =>
  checkDesign(d, used).map((p) => p.message)
const first = (...children: DesignElement[]): string => messages(design('tkinter', children))[0]

describe('noms', () => {
  it.each(['bouton', 'bouton_2', '_x', 'été', 'match'])('accepte %s', (name) => {
    expect(nameProblem(name)).toBeNull()
  })
  it.each([
    ['', 'manque'],
    ['class', 'réservé'],
    ['mon bouton', 'espace'],
    ['2bouton', 'chiffre'],
    ['x²', 'ne convient pas'],
    ['print', 'déjà utilisé par Python'],
    ['a'.repeat(61), 'trop long']
  ])('refuse « %s »', (name, message) => {
    expect(nameProblem(name)).toContain(message)
  })

  it('refuse un nom en double, aussi dans un cadre ou pour une variable', () => {
    expect(first(label('a'), element('frame', 'c', { row: 1 }, {}, grid([label('a')])))).toContain(
      'déjà pris'
    )
    expect(first(element('check', 'a', {}, { text: '', variable: 'a', checked: false }))).toContain(
      'déjà pris'
    )
    expect(first(label('fenetre'))).toContain('déjà pris')
    expect(first(label('tk'))).toContain('déjà pris')
  })

  it('trouve les noms créés par l’élève', () => {
    const code = `import math, os.path
from random import randint as hasard, choice
TAUX: float = 1.25
a, b = 1, 2
if a == b:
    cache = 3
x == 4
async def charger(): pass
class Chat:
    nom = ""
def éteindre():
    pass`
    expect(definedNames(code)).toEqual([
      'math',
      'os',
      'hasard',
      'choice',
      'TAUX',
      'a',
      'b',
      'charger',
      'Chat',
      'éteindre'
    ])
  })
})

describe('grille', () => {
  it('refuse deux éléments dans la même case', () => {
    expect(first(label('a', { columnSpan: 3 }), label('b', { column: 2 }))).toBe(
      '« a » et « b » sont dans la même case (ligne 0, colonne 2).'
    )
  })
  it('accepte des cases voisines, et la même case dans deux cadres', () => {
    const cadre = element('frame', 'c', { row: 1 }, {}, grid([label('d')]))
    expect(
      messages(design('tkinter', [label('a', { rowSpan: 1 }), label('b', { column: 1 }), cadre]))
    ).toEqual([])
  })
  it('refuse une place, une marge, un côté ou un poids impossible', () => {
    expect(first(label('a', { row: -1 }))).toContain('place')
    expect(first(label('a', { columnSpan: 0 }))).toContain('place')
    expect(first(label('a', { padX: [1, -2] }))).toContain('marges')
    expect(first(label('a', { sticky: 'we' }))).toContain('côtés')
    expect(first(element('frame', 'c', {}, {}, grid([], { rows: { 0: 0 } })))).toContain('poids')
  })
})

describe('réglages', () => {
  const button = (settings: Settings): string =>
    first(element('button', 'b', {}, { text: '', ...settings }))
  it('refuse une valeur qui ne convient pas', () => {
    expect(first(element('button', 'b', {}))).toContain('« Texte »')
    expect(button({ textColor: 'rouge !' })).toContain('une couleur')
    expect(button({ textColor: ['red', 'blue'] })).toContain('une couleur')
    expect(button({ command: 'dire()' })).toContain('sans parenthèses')
    expect(button({ font: { family: 'Arial', size: 0, bold: false } })).toContain('police')
    expect(button({ hoverColor: 'red' })).toContain('inconnu')
    expect(first(element('slider', 's', {}))).toContain('n’existe pas')
  })
  it('vérifie les bornes d’un curseur', () => {
    const slider = (from: number, to: number, start: number): string =>
      messages(design('customtkinter', [element('slider', 's', {}, { from, to, start })]))[0]
    expect(slider(5, 5, 5)).toContain('plus petit')
    expect(slider(0, 10, 11)).toContain('entre 0 et 10')
    expect(slider(-5, 10, 0)).toBeUndefined()
  })
  it('vérifie les groupes de choix', () => {
    const radio = (name: string, row: number, value: string, checked: boolean): DesignElement =>
      element('radio', name, { row }, { text: '', variable: 'v', value, checked })
    expect(first(radio('a', 0, 'x', true), radio('b', 1, 'x', false))).toContain('même valeur')
    expect(first(radio('a', 0, 'x', false), radio('b', 1, 'y', false))).toContain('un seul')
    expect(first(radio('a', 0, 'x', true), radio('b', 1, 'y', true))).toContain('un seul')
    expect(first(radio('a', 0, 'x', true), radio('b', 1, 'y', false))).toBeUndefined()
  })
  it('vérifie la fenêtre', () => {
    const size = { width: 0, height: 10 }
    expect(
      messages(design('tkinter', [], { window: { title: '', size, grid: grid() } }))[0]
    ).toContain('taille')
    expect(messages(design('tkinter', [], { appearance: 'dark' }))[0]).toContain('mode clair')
  })
})
