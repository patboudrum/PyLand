import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Design, DesignElement } from '../../../../shared/designer/design'
import type { ReadDesignResult } from '../../../../shared/designer/program'
import { design, element, grid } from '../../../../shared/designer/designer.testkit'
import type { Designer } from '../../hooks/useDesigner'
import DesignerPanel from './DesignerPanel'
import { NewWindowDialog, LostNamesDialog } from './DesignerDialogs'
import ViewSwitch from './ViewSwitch'

const nothing = (): void => undefined

function render(result: ReadDesignResult, extra: Partial<Designer> = {}): string {
  const designer: Designer = {
    code: '',
    result,
    view: 'dessin',
    showView: nothing,
    selection: null,
    select: nothing,
    message: null,
    clearMessage: nothing,
    add: nothing,
    move: nothing,
    askRemove: nothing,
    change: nothing,
    problem: () => null,
    createFunction: nothing,
    pendingChange: null,
    answerChange: nothing,
    insertTrack: nothing,
    removeTrack: nothing,
    create: async () => undefined,
    ...extra
  }
  return renderToStaticMarkup(<DesignerPanel designer={designer} onShowLine={nothing} />)
}
const draw = (d: Design, extra?: Partial<Designer>): string =>
  render({ status: 'ok', design: d }, extra)
const label = (name: string, place = {}): DesignElement =>
  element('label', name, place, { text: `<${name}>` })

describe('palette', () => {
  const palette = (html: string): string[] =>
    [...html.matchAll(/designer-palette-item"[^>]*>([^<]*)</g)].map((match) => match[1])
  it('montre les éléments de la bibliothèque', () => {
    expect(palette(draw(design('tkinter')))).toEqual([
      'Texte',
      'Bouton',
      'Champ de saisie',
      'Case à cocher',
      'Choix unique',
      'Cadre'
    ])
    expect(palette(draw(design('customtkinter')))).toContain('Interrupteur')
  })
})

describe('fenêtre dessinée', () => {
  it('montre le titre, les cases et les éléments à leur place', () => {
    const html = draw(
      design('tkinter', [label('a', { row: 1, column: 2, columnSpan: 2, sticky: 'ew' })])
    )
    expect(html).toContain('Essai')
    expect(html).toContain('&lt;a&gt;') // le texte de l'élève n'est jamais du HTML
    expect(html).toMatch(/grid-row:3 \/ span 1;grid-column:4 \/ span 2;justify-self:stretch/)
    // 4 lignes au moins, et une colonne libre après la dernière occupée.
    expect(html.match(/data-row=/g)).toHaveLength(4 * 5)
  })

  it('montre le contenu d’un cadre, avec ses cases et ses numéros', () => {
    const html = draw(design('tkinter', [element('frame', 'c', {}, {}, grid([label('b')]))]))
    expect(html).toContain('aria-label="Texte b, ligne 0, colonne 0"')
    expect(html.match(/data-container=""/g)).toHaveLength(4 * 3)
    expect(html.match(/data-container="c"/g)).toHaveLength(2 * 2)
    expect(html).toContain('aria-label="Colonne 1 de c"')
  })

  it('propose les actions de la sélection', () => {
    const d = design('tkinter', [label('a')])
    expect(draw(d, { selection: { kind: 'element', name: 'a' } })).toContain('Supprimer a')
    const first = draw(d, { selection: { kind: 'track', axis: 'row', index: 0, container: null } })
    expect(first).toMatch(/Insérer une ligne avant.*la ligne.*0/)
    expect(first).not.toContain('disabled')
    // Une ligne après la dernière n'existe pas : rien à retirer.
    expect(
      draw(d, { selection: { kind: 'track', axis: 'column', index: 2, container: null } })
    ).toMatch(/disabled=""[^>]*>Retirer/)
  })

  it('agit sur la ligne du cadre choisi, pas sur celle de la fenêtre', () => {
    const d = design('tkinter', [element('frame', 'c', {}, {}, grid([label('b', { row: 2 })]))])
    const row = (container: string | null): string =>
      draw(d, { selection: { kind: 'track', axis: 'row', index: 1, container } })
    expect(row('c')).not.toContain('disabled')
    expect(row('c')).toContain('Ligne 1 de c</h2>')
    expect(row(null)).toMatch(/disabled=""[^>]*>Retirer/)
  })

  it('dit quoi faire d’un cadre vide', () => {
    const d = design('tkinter', [element('frame', 'c', {})])
    expect(draw(d, { selection: { kind: 'element', name: 'c' } })).toContain('Ce cadre est vide')
  })

  it('affiche pourquoi un geste est refusé', () => {
    expect(draw(design('tkinter'), { message: 'Case prise.' })).toMatch(/role="alert">Case prise/)
  })
})

describe('dessin impossible', () => {
  it('donne la raison et la ligne', () => {
    const html = render({ status: 'illisible', line: 7, message: 'Pas compris.' })
    expect(html).toContain('Ligne 7 : Pas compris.')
    expect(html).toContain('Voir la ligne 7')
    expect(html).not.toContain('designer-palette')
  })
  it('n’affiche pas une grille démesurée', () => {
    expect(draw(design('tkinter', [label('a', { row: 5000 })]))).toContain('dépasse 30 lignes')
    const inner = element('frame', 'c', {}, {}, grid([label('a', { row: 5000 })]))
    expect(draw(design('tkinter', [inner]))).toContain('dépasse 30 lignes')
  })
})

describe('boîtes et sélecteur', () => {
  it('propose les deux bibliothèques', () => {
    const html = renderToStaticMarkup(<NewWindowDialog onCancel={nothing} onChoose={nothing} />)
    expect(html).toContain('<strong>Tkinter</strong>')
    expect(html).toContain('<strong>CustomTkinter</strong>')
  })
  it('prévient avant de supprimer un élément utilisé', () => {
    const box = (lines: number[], content: string[] = []): string =>
      renderToStaticMarkup(
        <LostNamesDialog
          pending={{
            action: 'supprimer',
            name: 'champ1',
            content,
            lines,
            change: (d) => d,
            select: null
          }}
          onAnswer={nothing}
        />
      )
    expect(box([5])).toContain('à la ligne 5.')
    expect(box([5, 9])).toContain('aux lignes 5, 9.')
    expect(box([], ['a', 'b'])).toContain('part avec lui : a, b.')
    expect(box([], ['a'])).not.toContain('Ton code')
    expect(box([7], ['a'])).toContain('utilise encore ces éléments, à la ligne 7.')
    expect(box([5])).toMatch(/data-autofocus="true"[^>]*>Annuler</)
  })
  const bar = (extra: Partial<React.ComponentProps<typeof ViewSwitch>>): string =>
    renderToStaticMarkup(
      <ViewSwitch
        view="code"
        locked={false}
        busy={false}
        history={null}
        onHistory={nothing}
        onChange={nothing}
        onNewWindow={nothing}
        {...extra}
      />
    )
  it('montre Annuler et Rétablir avec le dessin, selon ce qui est possible', () => {
    expect(bar({})).not.toContain('Annuler')
    const html = bar({ view: 'dessin', history: { canUndo: true, canRedo: false } })
    expect(html).not.toMatch(/disabled=""[^>]*>Annuler</)
    expect(html).toMatch(/disabled=""[^>]*>Rétablir</)
  })
  it('ne propose une nouvelle fenêtre que si c’est possible (mode Créer)', () => {
    expect(bar({})).toContain('Nouvelle fenêtre')
    expect(bar({ onNewWindow: undefined })).not.toContain('Nouvelle fenêtre')
  })
  it('bloque le dessin pendant le pas à pas', () => {
    const html = bar({ locked: true })
    expect(html).toMatch(/disabled=""[^>]*>Dessin</)
    expect(html).toMatch(/disabled=""[^>]*>Les deux</)
    expect(html).not.toMatch(/disabled=""[^>]*>Code</)
  })
})
