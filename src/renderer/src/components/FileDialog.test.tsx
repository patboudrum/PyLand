import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { FolderView } from '../../../shared/fileDialog'
import { FileDialogView, type FileDialogViewProps } from './FileDialog'
import UnsavedDialog from './UnsavedDialog'

const view: FolderView = {
  path: 'C:\\Users\\eleve\\Documents\\PyLand',
  canGoUp: true,
  truncated: false,
  places: [
    { id: 'pyland', label: 'Mes programmes' },
    { id: 'documents', label: 'Documents' }
  ],
  entries: [
    { name: 'Jeux', kind: 'dossier' },
    { name: 'jeu.py', kind: 'fichier' }
  ]
}

const noop = (): void => undefined

function props(overrides: Partial<FileDialogViewProps> = {}): FileDialogViewProps {
  return {
    request: { mode: 'enregistrer', initialName: 'programme.py' },
    view,
    selected: null,
    name: 'programme.py',
    problem: null,
    confirmReplace: false,
    busy: false,
    onSelect: noop,
    onActivate: noop,
    onMoveSelection: noop,
    onGo: noop,
    onNameChange: noop,
    onConfirm: noop,
    onReplace: noop,
    onKeepEditing: noop,
    onCancel: noop,
    ...overrides
  }
}

const render = (overrides?: Partial<FileDialogViewProps>): string =>
  renderToStaticMarkup(<FileDialogView {...props(overrides)} />)

describe('FileDialogView', () => {
  it('Enregistrer : titre, raccourcis, dossier, éléments, champ de nom et boutons', () => {
    const html = render()
    expect(html).toContain('Enregistrer le programme')
    expect(html).toContain('Mes programmes')
    expect(html).toContain('C:\\Users\\eleve\\Documents\\PyLand')
    expect(html).toContain('Jeux')
    expect(html).toContain('jeu.py')
    expect(html).toContain('value="programme.py"')
    expect(html).toContain('Annuler')
    expect(html).toMatch(/>Enregistrer<\/button>/)
    expect(html).toContain('role="dialog"')
  })

  it('Ouvrir : pas de champ de nom ; le bouton attend une sélection', () => {
    const request = { mode: 'ouvrir', initialName: '' } as const
    const waiting = render({ request, selected: null })
    expect(waiting).toContain('Ouvrir un programme')
    expect(waiting).not.toContain('file-name-input')
    expect(waiting).toMatch(/modal-button-primary"[^>]*disabled/)
    const chosen = render({ request, selected: 'jeu.py' })
    expect(chosen).not.toMatch(/modal-button-primary"[^>]*disabled/)
    expect(chosen).toContain('aria-selected="true"')
  })

  it('désactive Enregistrer et explique pourquoi quand le nom est refusé', () => {
    const html = render({ name: 'a/b' })
    expect(html).toContain('ne peut pas contenir')
    expect(html).toMatch(/modal-button-primary"[^>]*disabled/)
  })

  it('annonce le nom final avec .py', () => {
    expect(render({ name: 'jeu' })).toContain('jeu.py')
  })

  it('demande confirmation avant de remplacer un fichier', () => {
    const html = render({ name: 'jeu', confirmReplace: true })
    expect(html).toContain('« jeu.py » existe déjà')
    expect(html).toContain('Remplacer')
    expect(html).toContain('Choisir un autre nom')
  })

  it('montre un dossier vide, la lecture en cours et les messages du système', () => {
    expect(render({ view: { ...view, entries: [] } })).toContain(
      'Aucun dossier ni programme Python'
    )
    expect(render({ view: null })).toContain('Lecture du dossier')
    expect(render({ problem: "PyLand n'a pas le droit d'ouvrir ce dossier." })).toContain(
      'pas le droit'
    )
  })

  it('désactive « dossier parent » à la racine', () => {
    const html = render({ view: { ...view, canGoUp: false } })
    expect(html).toMatch(/class="file-up"[^>]*disabled/)
  })
})

describe('UnsavedDialog', () => {
  it('cite le programme et propose les trois choix', () => {
    const html = renderToStaticMarkup(<UnsavedDialog name="jeu.py" onAnswer={noop} />)
    expect(html).toContain('Enregistrer les modifications ?')
    expect(html).toContain('« jeu.py »')
    expect(html).toContain('Ne pas enregistrer')
    expect(html).toContain('Annuler')
    expect(html).toContain('>Enregistrer<')
  })
})
