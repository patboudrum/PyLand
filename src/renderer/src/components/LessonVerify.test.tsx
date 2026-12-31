import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { describeOutcome } from '../../../shared/verifyDisplay'
import type { VerificationApi } from '../hooks/useVerification'
import LessonCriteria from './LessonCriteria'
import LessonVerify from './LessonVerify'

const idle: VerificationApi = {
  running: false,
  slow: false,
  result: null,
  failure: null,
  newBadges: [],
  verify: async () => undefined,
  cancel: () => undefined
}

const render = (verification: VerificationApi, canVerify = true): string =>
  renderToStaticMarkup(
    <LessonVerify
      verification={verification}
      banner={describeOutcome(verification.result, verification.failure)}
      canVerify={canVerify}
      onVerify={() => undefined}
    />
  )

describe('LessonCriteria', () => {
  it('affiche coché, à corriger (avec message) et pas encore vérifié', () => {
    const html = renderToStaticMarkup(
      <LessonCriteria
        criteria={[
          { text: 'Réussi', state: 'reussi' },
          { text: 'Raté', state: 'echoue', message: 'Il manque une ligne.' },
          { text: 'Sans message', state: 'echoue' },
          { text: 'Pas fait', state: 'inconnu' }
        ]}
      />
    )
    expect(html).toContain('✔')
    expect(html).toContain('✘')
    expect(html).toContain('☐')
    expect(html).toContain('Il manque une ligne.')
    expect(html).toContain('Pas encore.') // texte neutre quand l'auteur n'a rien écrit
    expect(html).toContain('(réussi)') // annoncé aussi aux lecteurs d'écran
    expect(html).toContain('(à corriger)')
  })

  it('n’affiche pas de message sous un critère non échoué', () => {
    const html = renderToStaticMarkup(
      <LessonCriteria criteria={[{ text: 'Réussi', state: 'reussi', message: 'caché' }]} />
    )
    expect(html).not.toContain('caché')
  })

  it('n’interprète pas de HTML dans les textes', () => {
    const html = renderToStaticMarkup(
      <LessonCriteria criteria={[{ text: '<b>gras</b>', state: 'echoue', message: '<i>x</i>' }]} />
    )
    expect(html).not.toContain('<b>')
    expect(html).not.toContain('<i>')
  })
})

describe('LessonVerify', () => {
  it('propose Vérifier avec son raccourci quand rien ne tourne', () => {
    const html = render(idle)
    expect(html).toContain('Vérifier')
    expect(html).toContain('F6')
    expect(html).not.toContain('disabled')
    expect(html).not.toContain('Annuler')
  })

  it('désactive Vérifier quand Python manque', () => {
    expect(render(idle, false)).toContain('disabled')
  })

  it('propose Annuler pendant la vérification, et explique la préparation si elle dure', () => {
    const fast = render({ ...idle, running: true })
    expect(fast).toContain('Vérification en cours')
    expect(fast).toContain('Annuler')
    expect(fast).not.toContain('Vérifier <')
    expect(fast).not.toContain('dizaine de secondes')
    expect(render({ ...idle, running: true, slow: true })).toContain('dizaine de secondes')
  })

  it('félicite quand la leçon est réussie', () => {
    const html = render({ ...idle, result: { status: 'reussie', criteria: [] } })
    expect(html).toContain('Bravo')
    expect(html).toContain('verify-banner-success')
  })

  it('annonce les badges gagnés sous le message, jamais pendant une nouvelle vérification', () => {
    const won: VerificationApi = {
      ...idle,
      result: { status: 'reussie', criteria: [] },
      newBadges: ['regulier', 'premier-pas']
    }
    expect(render(won)).toContain('Nouveaux badges : Premier pas, Régulier')
    expect(render({ ...won, newBadges: ['regulier'] })).toContain('Nouveau badge : Régulier')
    expect(render({ ...won, newBadges: [] })).not.toContain('badge')
    expect(render({ ...won, running: true })).not.toContain('badge')
  })

  it('montre le détail technique d’une erreur dans un bloc replié', () => {
    const html = render({
      ...idle,
      failure: { ok: false, reason: 'environnement', message: 'Raté.', detail: 'pip: erreur' }
    })
    expect(html).toContain('<details>')
    expect(html).toContain('pip: erreur')
    expect(html).toContain('réessayer')
  })

  it('n’affiche pas l’ancien résultat pendant qu’une vérification tourne', () => {
    const html = render({
      ...idle,
      running: true,
      result: { status: 'reussie', criteria: [] }
    })
    expect(html).not.toContain('Bravo')
  })
})
