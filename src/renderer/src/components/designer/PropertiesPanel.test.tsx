import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { design, element } from '../../../../shared/designer/designer.testkit'
import type { Design } from '../../../../shared/designer/design'
import { ZONE_END, ZONE_START } from '../../../../shared/designer/program'
import type { Designer, Selection } from '../../hooks/useDesigner'
import PropertiesPanel from './PropertiesPanel'

/** Le panneau ne lit que la sélection ; le reste sert aux gestes. */
const panel = (d: Design, selection: Selection = null, code = ''): string =>
  renderToStaticMarkup(
    <PropertiesPanel designer={{ selection, code } as unknown as Designer} design={d} />
  )
const labels = (html: string): string[] =>
  [...html.matchAll(/class="prop-label">([^<]*?) *</g)].map((match) => match[1])
const one = (name: string): Selection => ({ kind: 'element', name })

describe('panneau des propriétés', () => {
  it('montre la fenêtre quand rien n’est choisi', () => {
    const html = panel(design('tkinter'))
    expect(html).toContain('<h2>Fenêtre</h2>')
    expect(labels(html)).toEqual(['Titre'])
    expect(labels(panel(design('customtkinter')))).toEqual(['Titre', 'Mode'])
  })

  it('montre la taille de la fenêtre si elle est fixée', () => {
    const window = { ...design('tkinter').window, size: { width: 300, height: 200 } }
    expect(labels(panel(design('tkinter', [], { window })))).toEqual([
      'Titre',
      'Largeur',
      'Hauteur'
    ])
  })

  it('montre les réglages de l’élément, avec leur nom en Python', () => {
    const d = design('tkinter', [
      element('button', 'ok', {}, { text: 'Oui', textColor: 'red', command: 'agir' })
    ])
    const html = panel(d, one('ok'))
    expect(labels(html).slice(0, 6)).toEqual([
      'Nom dans le code',
      'Texte',
      'Police',
      'Taille du texte',
      'Couleur du texte',
      'Couleur du fond'
    ])
    expect(html).toContain('<code>fg</code>')
    expect(html).toContain('value="red"')
  })

  it('propose les fonctions écrites au-dessus de la zone, et prévient si la fonction manque', () => {
    const d = (command?: string): Design =>
      design('tkinter', [element('button', 'ok', {}, { text: '', ...(command && { command }) })])
    const code = `def agir():\n    pass\n${ZONE_START}\n${ZONE_END}\ndef trop_bas():\n    pass\n`
    const choices = (html: string): string[] =>
      [
        ...html
          .split('<code>command</code>')[1]
          .split('</select>')[0]
          .matchAll(/<option[^>]*>([^<]*)/g)
      ].map((m) => m[1])
    const none = panel(d(), one('ok'), code)
    expect(choices(none)).toEqual(['Aucune', 'agir'])
    expect(none).toContain('Créer une fonction')
    expect(none).not.toContain('prop-warning')
    expect(panel(d('agir'), one('ok'), code)).not.toContain('prop-warning')
    const missing = panel(d('absente'), one('ok'), code)
    expect(choices(missing)).toEqual(['Aucune', 'agir', 'absente'])
    expect(missing).toMatch(/prop-warning"[^>]*>« absente » n’existe pas/)
  })

  it('montre deux couleurs quand le programme en donne une par mode', () => {
    const settings = { text: '', textColor: ['black', 'white'] as [string, string] }
    const html = panel(design('customtkinter', [element('label', 'a', {}, settings)]), one('a'))
    expect(labels(html)).toContain('Couleur du texte, mode clair')
    expect(labels(html)).toContain('Couleur du texte, mode sombre')
  })

  it('ne laisse pas décocher le choix coché d’un groupe', () => {
    const settings = { text: '', variable: 'v', value: 'a', checked: true }
    const html = panel(design('tkinter', [element('radio', 'a', {}, settings)]), one('a'))
    expect(html).toMatch(/type="checkbox" disabled="" checked=""/)
  })

  it('garde les deux nombres d’une marge écrite (avant, après)', () => {
    const d = design('tkinter', [element('label', 'a', { padX: [5, 8] }, { text: '' })])
    expect(labels(panel(d, one('a')))).toEqual(
      expect.arrayContaining(['Marge à gauche', 'Marge à droite', 'Marges haut et bas'])
    )
  })

  it('montre l’étirement d’une colonne', () => {
    const d = design('tkinter')
    d.window.grid.columns = { 1: 2 }
    const track = (index: number): string =>
      panel(d, { kind: 'track', axis: 'column', index, container: null })
    expect(track(1)).toContain('Part de l’espace')
    expect(track(0)).not.toContain('Part de l’espace')
  })
})
