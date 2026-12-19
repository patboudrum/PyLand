import { describe, expect, it } from 'vitest'
import { describeHelp } from './helpDisplay'

describe('describeHelp', () => {
  it('au départ : le premier indice est proposé, pas la solution, et rien n’est dit sur elle', () => {
    expect(describeHelp(0, 3, false)).toEqual({
      nextHint: 1,
      canAskSolution: false,
      solutionLocked: false
    })
  })

  it('les indices s’ouvrent dans l’ordre', () => {
    expect(describeHelp(1, 3, false).nextHint).toBe(2)
    expect(describeHelp(2, 3, false).nextHint).toBe(3)
  })

  it('tant que tous les indices ne sont pas ouverts, la solution est refusée et on explique pourquoi', () => {
    for (const opened of [1, 2]) {
      const view = describeHelp(opened, 3, false)
      expect(view.canAskSolution).toBe(false)
      expect(view.solutionLocked).toBe(true)
    }
  })

  it('après le dernier indice : plus d’indice à proposer, la solution devient possible', () => {
    expect(describeHelp(3, 3, false)).toEqual({
      nextHint: null,
      canAskSolution: true,
      solutionLocked: false
    })
  })

  it('une fois la solution affichée, on ne la propose plus', () => {
    expect(describeHelp(3, 3, true).canAskSolution).toBe(false)
  })

  it('une leçon sans indice ne propose jamais la solution', () => {
    expect(describeHelp(0, 0, false).canAskSolution).toBe(false)
  })
})
