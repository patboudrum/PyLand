import { describe, expect, it } from 'vitest'
import type { LessonVerification } from './verify'
import { describeOutcome, viewCriteria, type VerifyFailure } from './verifyDisplay'

const lessonCriteria = [{ text: 'Premier' }, { text: 'Second' }]

const echec: LessonVerification = {
  status: 'echec',
  criteria: [
    { text: 'Premier', state: 'reussi' },
    { text: 'Second', state: 'echoue', message: 'Il manque une ligne.' }
  ]
}

describe('viewCriteria', () => {
  it('montre tous les critères « pas encore vérifiés » sans résultat', () => {
    expect(viewCriteria(lessonCriteria, null)).toEqual([
      { text: 'Premier', state: 'inconnu' },
      { text: 'Second', state: 'inconnu' }
    ])
  })

  it('applique l’état et le message de chaque critère, dans l’ordre', () => {
    expect(viewCriteria(lessonCriteria, echec)).toEqual([
      { text: 'Premier', state: 'reussi' },
      { text: 'Second', state: 'echoue', message: 'Il manque une ligne.' }
    ])
  })

  it('garde le texte de la leçon (c’est elle qui fait foi)', () => {
    const result = viewCriteria([{ text: 'Texte de la leçon' }], {
      status: 'reussie',
      criteria: [{ text: 'Autre texte', state: 'reussi' }]
    })
    expect(result[0].text).toBe('Texte de la leçon')
  })

  it('ignore un résultat dont le nombre de critères ne correspond plus', () => {
    expect(viewCriteria([{ text: 'Seul' }], echec)).toEqual([{ text: 'Seul', state: 'inconnu' }])
  })

  it('ignore les erreurs, qui n’ont pas de critères', () => {
    expect(viewCriteria(lessonCriteria, { status: 'erreur', message: 'x' })[0].state).toBe(
      'inconnu'
    )
  })

  it('marque « non exécuté » ce que le délai a interrompu', () => {
    const delai: LessonVerification = {
      status: 'delai',
      criteria: [
        { text: 'Premier', state: 'reussi' },
        { text: 'Second', state: 'non-execute' }
      ]
    }
    expect(viewCriteria(lessonCriteria, delai).map((c) => c.state)).toEqual([
      'reussi',
      'non-execute'
    ])
  })
})

describe('describeOutcome', () => {
  it('ne dit rien avant la première vérification', () => {
    expect(describeOutcome(null, null)).toBeNull()
  })

  it('félicite quand la leçon est réussie', () => {
    expect(
      describeOutcome({ status: 'reussie', criteria: [{ text: 'a', state: 'reussi' }] }, null)
    ).toEqual({ tone: 'success', text: 'Bravo, la leçon est réussie !' })
  })

  it('compte les critères restants, au singulier et au pluriel', () => {
    expect(describeOutcome(echec, null)).toEqual({
      tone: 'warning',
      text: 'Pas encore : il reste 1 critère à réussir.'
    })
    const trois: LessonVerification = {
      status: 'echec',
      criteria: [
        { text: 'a', state: 'echoue' },
        { text: 'b', state: 'non-execute' },
        { text: 'c', state: 'reussi' }
      ]
    }
    expect(describeOutcome(trois, null)?.text).toBe('Pas encore : il reste 2 critères à réussir.')
  })

  it('explique un délai dépassé et une annulation', () => {
    expect(describeOutcome({ status: 'delai', criteria: [] }, null)).toMatchObject({
      tone: 'warning',
      text: expect.stringContaining('trop de temps')
    })
    expect(describeOutcome({ status: 'annule', criteria: [] }, null)).toEqual({
      tone: 'info',
      text: 'Vérification annulée.'
    })
  })

  it('dit que ce n’est pas la faute de l’élève quand tests.py est cassé, avec le détail replié', () => {
    const banner = describeOutcome({ status: 'erreur-de-lecon', message: 'SyntaxError' }, null)
    expect(banner).toMatchObject({ tone: 'error', detail: 'SyntaxError' })
    expect(banner?.text).toContain('pas de ta faute')
  })

  it('montre une erreur technique avec son détail', () => {
    expect(
      describeOutcome({ status: 'erreur', message: 'Problème', detail: 'trace' }, null)
    ).toEqual({ tone: 'error', text: 'Problème', detail: 'trace' })
  })

  it('montre l’échec de la demande, et propose de réessayer quand l’environnement a échoué', () => {
    const failure: VerifyFailure = {
      ok: false,
      reason: 'environnement',
      message: 'Impossible de préparer la correction automatique.',
      detail: 'pip: erreur'
    }
    expect(describeOutcome(null, failure)).toEqual({
      tone: 'error',
      text: 'Impossible de préparer la correction automatique. Clique sur Vérifier pour réessayer.',
      detail: 'pip: erreur'
    })
    const noRetry: VerifyFailure = { ok: false, reason: 'python-absent', message: 'Pas de Python.' }
    expect(describeOutcome(null, noRetry)).toEqual({ tone: 'error', text: 'Pas de Python.' })
  })

  it('l’échec de la demande prime sur un ancien résultat', () => {
    const failure: VerifyFailure = { ok: false, reason: 'erreur', message: 'Raté.' }
    expect(describeOutcome(echec, failure)?.text).toBe('Raté.')
  })
})
