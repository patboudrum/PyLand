import { describe, expect, it } from 'vitest'
import { countLearningDays, describeLearningDays, localDay } from './learningDays'

describe('jour local', () => {
  it('suit l’heure de l’ordinateur, juste avant et juste après minuit', () => {
    expect(localDay(new Date(2026, 11, 31, 23, 59, 59))).toBe('2026-12-31')
    expect(localDay(new Date(2027, 0, 1, 0, 0, 0))).toBe('2027-01-01')
  })
})

describe('jours de suite et total', () => {
  const today = '2027-01-01'

  it('rien au départ', () => {
    expect(countLearningDays([], today)).toEqual({ streak: 0, total: 0 })
  })

  it('compte la série jusqu’à aujourd’hui, même d’une année à l’autre et dans le désordre', () => {
    const days = ['2027-01-01', '2026-12-30', '2026-12-31', '2026-12-10']
    expect(countLearningDays(days, today)).toEqual({ streak: 3, total: 4 })
  })

  it('garde la série d’hier : la journée n’est pas finie', () => {
    expect(countLearningDays(['2026-12-30', '2026-12-31'], today)).toEqual({ streak: 2, total: 2 })
  })

  it('un jour sauté arrête la série, jamais le total', () => {
    expect(countLearningDays(['2026-12-29', '2026-12-30'], today)).toEqual({ streak: 0, total: 2 })
  })

  it('traverse les changements d’heure et le 29 février', () => {
    expect(countLearningDays(['2026-03-28', '2026-03-29', '2026-03-30'], '2026-03-30').streak).toBe(
      3
    )
    expect(countLearningDays(['2028-02-28', '2028-02-29', '2028-03-01'], '2028-03-01').streak).toBe(
      3
    )
  })

  it('un jour futur (horloge reculée) ne gêne pas la série', () => {
    expect(countLearningDays(['2027-01-01', '2027-05-01'], today)).toEqual({ streak: 1, total: 2 })
  })
})

describe('phrase affichée', () => {
  it.each([
    [0, 0, null],
    [1, 1, '1 jour d’apprentissage'],
    [0, 1, '1 jour d’apprentissage'],
    [0, 12, '12 jours d’apprentissage'],
    [1, 12, '12 jours d’apprentissage'],
    [3, 3, '3 jours d’apprentissage de suite'],
    [3, 12, '3 jours de suite, 12 jours d’apprentissage en tout']
  ])('série %i, total %i', (streak, total, text) => {
    expect(describeLearningDays({ streak, total })).toBe(text)
  })
})
