import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { HelpApi } from '../hooks/useHelp'
import { LessonHelpView } from './LessonHelp'

const base: HelpApi = {
  hints: [],
  solution: null,
  loading: false,
  error: null,
  askHint: async () => undefined,
  askSolution: async () => undefined,
  reset: () => undefined
}

const render = (help: Partial<HelpApi>, confirming = false, hintCount = 3): string =>
  renderToStaticMarkup(
    <LessonHelpView
      help={{ ...base, ...help }}
      hintCount={hintCount}
      confirming={confirming}
      onAskHint={() => undefined}
      onAskSolution={() => undefined}
      onConfirmSolution={() => undefined}
      onCancelSolution={() => undefined}
    />
  )

describe('LessonHelpView : indices', () => {
  it('au départ, propose seulement l’indice 1, sans solution', () => {
    const html = render({})
    expect(html).toContain('Demander l’indice 1')
    expect(html).not.toContain('indice 2')
    expect(html).not.toContain('Voir la solution')
    expect(html).not.toContain('La solution sera possible')
  })

  it('affiche les indices ouverts, cumulés, et propose le suivant', () => {
    const html = render({ hints: ['Première **piste**.', 'La notion.'] })
    expect(html).toContain('Indice 1')
    expect(html).toContain('<strong>piste</strong>')
    expect(html).toContain('La notion.')
    expect(html).toContain('Demander l’indice 3')
    expect(html).not.toContain('Demander l’indice 2')
  })

  it('explique que la solution viendra après les indices, sans la proposer', () => {
    const html = render({ hints: ['A'] })
    expect(html).toContain('La solution sera possible après les 3 indices.')
    expect(html).not.toContain('Voir la solution')
  })

  it('désactive le bouton pendant une demande', () => {
    expect(render({ loading: true })).toMatch(/<button[^>]*disabled[^>]*>💡 Demander/)
  })

  it('n’interprète pas de HTML venu d’un indice', () => {
    const html = render({ hints: ['<script>alert(1)</script>\n\nTexte'] })
    expect(html).not.toContain('<script>')
    expect(html).toContain('Texte')
  })

  it('n’affiche rien pour une leçon sans indice', () => {
    expect(render({}, false, 0)).toBe('')
  })

  it('affiche un message d’échec', () => {
    expect(render({ error: 'Leçon introuvable.' })).toContain('Leçon introuvable.')
  })
})

describe('LessonHelpView : solution', () => {
  const all = ['A', 'B', 'C']

  it('après le dernier indice : plus d’indice à demander, bouton « Voir la solution » discret', () => {
    const html = render({ hints: all })
    expect(html).not.toContain('Demander l’indice')
    expect(html).toContain('Voir la solution')
    expect(html).not.toContain('Es-tu sûr')
    expect(html).not.toContain('class="lesson-solution"')
  })

  it('demande confirmation avant d’afficher la solution', () => {
    const html = render({ hints: all }, true)
    expect(html).toContain('Es-tu sûr·e de vouloir voir la solution')
    expect(html).toContain('Je continue à chercher')
    expect(html).toContain('Oui, voir la solution')
  })

  it('affiche la solution comme du texte (pas de HTML interprété) et ne la repropose pas', () => {
    const html = render({ hints: all, solution: 'print("<b>x</b>")\n' })
    expect(html).toContain('aria-label="Solution"')
    expect(html).toContain('print(&quot;&lt;b&gt;x&lt;/b&gt;&quot;)')
    expect(html).not.toContain('<b>x</b>')
    expect(html).not.toContain('Voir la solution')
  })
})
