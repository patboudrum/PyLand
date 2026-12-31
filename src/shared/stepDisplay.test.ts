import { describe, expect, it } from 'vitest'
import {
  canHoldBreakpoint,
  parseBreakpoints,
  STEP_START,
  stepLineToShow,
  stepMessage,
  type StepState
} from './stepDisplay'

const paused: StepState = { phase: 'pause', pause: { line: 4, scopes: [] }, previous: null }

describe('stepLineToShow', () => {
  it('montre la ligne en pause, et la garde pendant qu’elle s’exécute', () => {
    expect(stepLineToShow(paused, 1, 1)).toBe(4)
    expect(stepLineToShow({ ...paused, phase: 'ligne' }, 1, 1)).toBe(4)
  })

  it('ne montre rien sans pas à pas, avant la première pause ou dans un autre document', () => {
    expect(stepLineToShow(null, 1, 1)).toBeNull()
    expect(stepLineToShow(STEP_START, 1, 1)).toBeNull()
    expect(stepLineToShow(paused, 1, 2)).toBeNull()
  })
})

describe('points d’arrêt', () => {
  it('se posent sur une ligne de code seulement', () => {
    expect(canHoldBreakpoint('    x = 1  # total')).toBe(true)
    for (const text of ['', '    ', '# note', '   # note']) {
      expect(canHoldBreakpoint(text)).toBe(false)
    }
  })

  it('refuse une liste invalide venue de l’interface', () => {
    expect(parseBreakpoints([])).toEqual([])
    expect(parseBreakpoints([1, 12])).toEqual([1, 12])
    for (const value of [null, 'x', [0], [1.5], ['1'], Array(501).fill(1)]) {
      expect(parseBreakpoints(value)).toBeNull()
    }
  })
})

describe('stepMessage', () => {
  it('dit où en est le programme', () => {
    expect(stepMessage(STEP_START)).toContain('Préparation')
    expect(stepMessage(paused)).toContain('ligne 4')
    expect(stepMessage({ ...paused, phase: 'ligne' })).toContain('réponds')
    expect(stepMessage({ phase: 'continue', pause: null, previous: null })).toBeNull()
    expect(stepMessage(null)).toBeNull()
  })
})
