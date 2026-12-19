import { describe, expect, it } from 'vitest'
import { DEFAULT_MODE, MODES, MODE_LABELS, showsLessonPanel } from './mode'

describe('modes Apprendre / Créer', () => {
  it('démarre en mode Apprendre', () => {
    expect(DEFAULT_MODE).toBe('apprendre')
  })

  it('propose Apprendre puis Créer, avec des libellés en français', () => {
    expect(MODES.map((m) => MODE_LABELS[m])).toEqual(['Apprendre', 'Créer'])
  })

  it('n’affiche le panneau de leçon qu’en mode Apprendre', () => {
    expect(showsLessonPanel('apprendre')).toBe(true)
    expect(showsLessonPanel('creer')).toBe(false)
  })
})
