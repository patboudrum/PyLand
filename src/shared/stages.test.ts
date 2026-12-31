import { describe, expect, it } from 'vitest'
import { NO_LESSON_PROGRESS } from './progress'
import {
  countPassedStages,
  currentStage,
  describeStageOutcome,
  passedStages,
  viewStages
} from './stages'
import type { CriterionResult, LessonVerification } from './verify'

const STAGES = [
  { title: 'Un', text: 'Consigne 1', criteriaCount: 1 },
  { title: 'Deux', text: 'Consigne 2', criteriaCount: 2 },
  { title: 'Trois', text: 'Consigne 3', criteriaCount: 1 }
]
const CRITERIA = ['a', 'b', 'c', 'd'].map((text) => ({ text }))
/** « VXV- » : réussi, échoué, réussi, non exécuté. */
const results = (marks: string): CriterionResult[] =>
  [...marks].map((mark, i) => ({
    text: CRITERIA[i].text,
    state: mark === 'V' ? 'reussi' : mark === 'X' ? 'echoue' : 'non-execute'
  }))
const echec = (marks: string, stagePassed?: number): LessonVerification => ({
  status: 'echec',
  criteria: results(marks),
  ...(stagePassed ? { stagePassed } : {})
})

describe('countPassedStages', () => {
  it.each([
    ['XXXX', 0],
    ['VXXX', 1],
    ['VVXX', 1],
    ['VVVX', 2],
    ['VVVV', 3],
    ['XVVV', 0], // une étape ne compte que si les précédentes marchent encore
    ['VV-V', 1]
  ])('%s → %d', (marks, expected) => {
    expect(countPassedStages([1, 2, 1], results(marks))).toBe(expected)
  })

  it('résultat incomplet : pas de réussite inventée', () => {
    expect(countPassedStages([1, 2, 1], results('VV'))).toBe(1)
  })
})

describe('passedStages et currentStage', () => {
  it('part de rien, puis suit la progression enregistrée', () => {
    expect(passedStages(STAGES, undefined, null)).toBe(0)
    expect(passedStages(STAGES, { ...NO_LESSON_PROGRESS, stagesPassed: 2 }, null)).toBe(2)
  })

  it('compte tout de suite l’étape qui vient d’être réussie', () => {
    expect(passedStages(STAGES, undefined, echec('VXXX', 1))).toBe(1)
  })

  it('une étape réussie le reste, même si le programme est cassé ensuite', () => {
    const progress = { ...NO_LESSON_PROGRESS, stagesPassed: 2 }
    expect(passedStages(STAGES, progress, echec('XXXX'))).toBe(2)
  })

  it('projet déjà réussi, ou plus d’étapes notées qu’il n’en reste : toutes réussies', () => {
    expect(passedStages(STAGES, { ...NO_LESSON_PROGRESS, validated: true }, null)).toBe(3)
    expect(passedStages(STAGES, { ...NO_LESSON_PROGRESS, stagesPassed: 9 }, null)).toBe(3)
  })

  it('l’étape en cours suit la dernière réussie, sans dépasser la fin', () => {
    expect([0, 1, 2, 3].map((n) => currentStage(STAGES, n))).toEqual([1, 2, 3, 3])
  })
})

describe('viewStages', () => {
  const states = (passed: number, v: LessonVerification | null): string[] =>
    viewStages(STAGES, CRITERIA, passed, v).map((s) => s.state)

  it('au départ : la première est en cours, les autres sans critères', () => {
    const views = viewStages(STAGES, CRITERIA, 0, echec('X--X'))
    expect(views.map((v) => v.state)).toEqual(['en-cours', 'verrouillee', 'verrouillee'])
    expect(views[0].criteria[0].state).toBe('echoue')
    expect(views[2].criteria).toEqual([])
  })

  it('l’étape qui vient de s’ouvrir n’est pas accueillie par des croix', () => {
    const views = viewStages(STAGES, CRITERIA, 1, echec('VXXX', 1))
    expect(views[1].state).toBe('en-cours')
    expect(views[1].criteria.map((c) => c.state)).toEqual(['inconnu', 'inconnu'])
  })

  it('une étape réussie reste cochée sans nouvelle vérification', () => {
    expect(viewStages(STAGES, CRITERIA, 1, null)[0].criteria[0].state).toBe('reussi')
  })

  it('une étape réussie puis cassée est à revoir', () => {
    expect(states(2, echec('VXVX'))).toEqual(['reussie', 'a-revoir', 'en-cours'])
  })

  it('projet terminé : tout est réussi', () => {
    expect(states(3, null)).toEqual(['reussie', 'reussie', 'reussie'])
  })
})

describe('describeStageOutcome', () => {
  const say = (passed: number, v: LessonVerification | null): string | undefined =>
    describeStageOutcome(viewStages(STAGES, CRITERIA, passed, v), v, null)?.text

  it('ne dit rien avant la première vérification', () => {
    expect(say(0, null)).toBeUndefined()
  })

  it('ne compte que les critères de l’étape en cours', () => {
    expect(say(0, echec('XXXX'))).toBe('Étape 1 : il reste 1 critère à réussir.')
    expect(say(1, echec('VXXX'))).toBe('Étape 2 : il reste 2 critères à réussir.')
  })

  it('annonce l’étape réussie et la suivante', () => {
    expect(say(1, echec('VXXX', 1))).toBe('Étape 1 réussie ! Voici l’étape 2 : Deux.')
  })

  it('signale d’abord une étape cassée', () => {
    expect(say(2, echec('XVVX'))).toContain('L’étape 1 marchait, mais plus maintenant.')
  })

  it('projet terminé, délai dépassé, demande impossible', () => {
    expect(say(3, { status: 'reussie', criteria: results('VVVV') })).toBe(
      'Bravo, le projet est terminé !'
    )
    expect(say(0, { status: 'delai', criteria: results('----') })).toContain('trop de temps')
    const failure = { ok: false, reason: 'erreur', message: 'Raté.' } as const
    expect(describeStageOutcome([], null, failure)?.text).toBe('Raté.')
  })
})
