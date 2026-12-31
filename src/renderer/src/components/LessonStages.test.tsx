import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { StageView } from '../../../shared/stages'
import type { HelpApi } from '../hooks/useHelp'
import LessonStages from './LessonStages'

const help: HelpApi = {
  hints: [],
  solution: null,
  loading: false,
  error: null,
  askHint: async () => undefined,
  askSolution: async () => undefined,
  reset: () => undefined
}
const stage = (number: number, state: StageView['state']): StageView => ({
  number,
  title: `Titre ${number}`,
  text: `Consigne ${number}`,
  state,
  criteria:
    state === 'verrouillee' ? [] : [{ text: `Critère ${number}`, state: 'inconnu' as const }]
})
const render = (...states: StageView['state'][]): string =>
  renderToStaticMarkup(
    <LessonStages stages={states.map((s, i) => stage(i + 1, s))} help={help} hintCount={3} />
  )

describe('LessonStages', () => {
  it('montre les titres de toutes les étapes, mais pas la consigne des suivantes', () => {
    const html = render('reussie', 'en-cours', 'verrouillee')
    for (const n of [1, 2, 3]) expect(html).toContain(`Étape ${n} : Titre ${n}`)
    expect(html).toContain('Consigne 2')
    expect(html).not.toContain('Consigne 3')
    expect(html).toContain('pas encore ouverte')
  })

  it('replie une étape réussie, ouvre une étape à revoir', () => {
    expect(render('reussie', 'en-cours')).not.toContain('<details open')
    expect(render('a-revoir', 'en-cours')).toContain('<details open')
  })

  it('l’aide n’apparaît qu’une fois : étape en cours, ou dernière quand tout est réussi', () => {
    const during = render('reussie', 'en-cours', 'verrouillee')
    expect(during.match(/Demander l’indice/g)).toHaveLength(1)
    expect(during.indexOf('Demander l’indice')).toBeGreaterThan(during.indexOf('Consigne 2'))
    const done = render('reussie', 'reussie')
    expect(done.match(/Demander l’indice/g)).toHaveLength(1)
    expect(done.indexOf('Demander l’indice')).toBeGreaterThan(done.indexOf('Consigne 2'))
  })
})
