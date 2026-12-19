import { describe, expect, it } from 'vitest'
import { describeProblems, formatDuration } from './lessonDisplay'

describe('formatDuration', () => {
  it('écrit les minutes, les heures et les heures avec minutes', () => {
    expect(formatDuration(null)).toBe('')
    expect(formatDuration(1)).toBe('1 min')
    expect(formatDuration(45)).toBe('45 min')
    expect(formatDuration(60)).toBe('1 h')
    expect(formatDuration(65)).toBe('1 h 05')
    expect(formatDuration(135)).toBe('2 h 15')
  })
})

describe('describeProblems', () => {
  const error = { level: 'erreur', where: 'a', message: 'm' } as const
  const warning = { level: 'avertissement', where: 'a', message: 'm' } as const

  it('compte les erreurs et les avertissements, au singulier ou au pluriel', () => {
    expect(describeProblems([])).toBe('')
    expect(describeProblems([error])).toBe('1 erreur')
    expect(describeProblems([error, error, warning])).toBe('2 erreurs, 1 avertissement')
    expect(describeProblems([warning, warning])).toBe('2 avertissements')
  })
})
