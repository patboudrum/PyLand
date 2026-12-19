import { describe, expect, it } from 'vitest'
import { createCloseGuard } from './closeGuard'

describe('createCloseGuard', () => {
  it('ne bloque pas la fermeture d’un document non modifié', () => {
    const guard = createCloseGuard()
    expect(guard.shouldBlock(1)).toBe(false)
    guard.setDirty(1, false)
    expect(guard.shouldBlock(1)).toBe(false)
  })

  it('bloque la fermeture tant que des modifications ne sont pas réglées', () => {
    const guard = createCloseGuard()
    guard.setDirty(1, true)
    expect(guard.shouldBlock(1)).toBe(true)
  })

  it('laisse fermer une fois la fermeture confirmée', () => {
    const guard = createCloseGuard()
    guard.setDirty(1, true)
    guard.confirm(1)
    expect(guard.shouldBlock(1)).toBe(false)
  })

  it('de nouvelles modifications annulent la confirmation', () => {
    const guard = createCloseGuard()
    guard.setDirty(1, true)
    guard.confirm(1)
    guard.setDirty(1, true)
    expect(guard.shouldBlock(1)).toBe(true)
  })

  it('enregistrer remet le document à « non modifié »', () => {
    const guard = createCloseGuard()
    guard.setDirty(1, true)
    guard.setDirty(1, false)
    expect(guard.shouldBlock(1)).toBe(false)
  })

  it('suit chaque fenêtre séparément et peut oublier une fenêtre fermée', () => {
    const guard = createCloseGuard()
    guard.setDirty(1, true)
    expect(guard.shouldBlock(2)).toBe(false)
    guard.forget(1)
    expect(guard.shouldBlock(1)).toBe(false)
  })
})
