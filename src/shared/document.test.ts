import { describe, expect, it } from 'vitest'
import { displayName, documentTitle, isDirty } from './document'

describe('document', () => {
  it('isDirty compare le code au dernier contenu enregistré', () => {
    expect(isDirty('a = 1\n', 'a = 1\n')).toBe(false)
    expect(isDirty('a = 2\n', 'a = 1\n')).toBe(true)
    // Revenir exactement au contenu enregistré (Ctrl+Z) n'est plus une modification.
    expect(isDirty('', '')).toBe(false)
  })

  it('displayName donne « Sans titre » à un document jamais enregistré', () => {
    expect(displayName(null)).toBe('Sans titre')
    expect(displayName('jeu.py')).toBe('jeu.py')
  })

  it('documentTitle ajoute un point quand le document est modifié', () => {
    expect(documentTitle('jeu.py', false)).toBe('jeu.py — PyLand')
    expect(documentTitle('jeu.py', true)).toBe('● jeu.py — PyLand')
    expect(documentTitle(null, true)).toBe('● Sans titre — PyLand')
  })
})
