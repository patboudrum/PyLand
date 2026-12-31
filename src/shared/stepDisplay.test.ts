import { describe, expect, it } from 'vitest'
import { STEP_START, stepLineToShow, stepMessage, type StepState } from './stepDisplay'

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

describe('stepMessage', () => {
  it('dit où en est le programme', () => {
    expect(stepMessage(STEP_START)).toContain('Préparation')
    expect(stepMessage(paused)).toContain('ligne 4')
    expect(stepMessage({ ...paused, phase: 'ligne' })).toContain('réponds')
    expect(stepMessage({ phase: 'continue', pause: null, previous: null })).toBeNull()
    expect(stepMessage(null)).toBeNull()
  })
})
