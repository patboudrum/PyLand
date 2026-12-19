import { describe, expect, it } from 'vitest'
import { createNewlineNormalizer } from './newlines'

describe('createNewlineNormalizer', () => {
  it('convertit \\r\\n en \\n', () => {
    const n = createNewlineNormalizer()
    expect(n.push('un\r\ndeux\r\n')).toBe('un\ndeux\n')
  })

  it('laisse intact un texte sans \\r', () => {
    const n = createNewlineNormalizer()
    expect(n.push('un\ndeux')).toBe('un\ndeux')
  })

  it('gère un \\r\\n coupé entre deux morceaux', () => {
    const n = createNewlineNormalizer()
    const sortie = n.push('un\r') + n.push('\ndeux\r\n') + n.flush()
    expect(sortie).toBe('un\ndeux\n')
  })

  it('garde un \\r isolé (au milieu d’un morceau)', () => {
    const n = createNewlineNormalizer()
    expect(n.push('10%\r20%\r')).toBe('10%\r20%')
    expect(n.flush()).toBe('\r')
  })

  it('rend le \\r en attente à la fin, une seule fois', () => {
    const n = createNewlineNormalizer()
    expect(n.push('fin\r')).toBe('fin')
    expect(n.flush()).toBe('\r')
    expect(n.flush()).toBe('')
  })

  it('ne perd rien quand le \\r en attente est suivi d’autre chose qu’un \\n', () => {
    const n = createNewlineNormalizer()
    expect(n.push('a\r') + n.push('b')).toBe('a\rb')
  })

  it('gère un morceau vide', () => {
    const n = createNewlineNormalizer()
    expect(n.push('a\r') + n.push('') + n.push('\nb')).toBe('a\nb')
  })
})
