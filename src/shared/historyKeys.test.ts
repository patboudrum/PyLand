import { describe, expect, it } from 'vitest'
import { historyAction } from './historyKeys'

const press = (key: string, ...held: string[]): ReturnType<typeof historyAction> =>
  historyAction({
    key,
    ctrlKey: held.includes('ctrl'),
    metaKey: held.includes('meta'),
    altKey: held.includes('alt'),
    shiftKey: held.includes('maj')
  })

describe('raccourcis de l’historique', () => {
  it('reconnaît annuler et rétablir', () => {
    expect(press('z', 'ctrl')).toBe('annuler')
    expect(press('z', 'meta')).toBe('annuler')
    expect(press('y', 'ctrl')).toBe('retablir')
    expect(press('Z', 'ctrl', 'maj')).toBe('retablir')
  })
  it('laisse passer le reste', () => {
    for (const keys of [['z'], ['Z', 'maj'], ['z', 'ctrl', 'alt'], ['s', 'ctrl']] as const)
      expect(press(...(keys as unknown as [string, ...string[]]))).toBeNull()
  })
})
