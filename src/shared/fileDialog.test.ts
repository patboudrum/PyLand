import { describe, expect, it } from 'vitest'
import { checkFileName, moveSelection, nameWithPyExtension, type FolderEntry } from './fileDialog'

describe('checkFileName', () => {
  it('accepte les noms ordinaires, avec accents et espaces', () => {
    for (const name of ['jeu', 'jeu.py', 'Mon premier programme', 'été_2026.py', 'a.b.py']) {
      expect(checkFileName(name)).toBeNull()
    }
  })

  it('refuse un nom vide ou fait d’espaces', () => {
    expect(checkFileName('')).toMatch(/Écris un nom/)
    expect(checkFileName('   ')).toMatch(/Écris un nom/)
  })

  it('refuse les caractères interdits, dont les séparateurs de dossier', () => {
    for (const name of [
      'a/b',
      'a\\b',
      'a:b',
      'a*b',
      'a?b',
      'a"b',
      'a<b',
      'a>b',
      'a|b',
      'a\u0007b'
    ]) {
      expect(checkFileName(name), name).toMatch(/ne peut pas contenir/)
    }
    expect(checkFileName('..\\secret.py')).not.toBeNull()
  })

  it('refuse un nom qui finit par un point, et les noms réservés de Windows', () => {
    expect(checkFileName('jeu.')).toMatch(/finir par un point/)
    expect(checkFileName('..')).not.toBeNull()
    for (const name of ['con', 'NUL.py', 'com1', 'LPT9.txt', 'Aux']) {
      expect(checkFileName(name), name).toMatch(/réservé/)
    }
    expect(checkFileName('console')).toBeNull()
  })

  it('refuse un nom trop long', () => {
    expect(checkFileName('a'.repeat(101))).toMatch(/trop long/)
    expect(checkFileName('a'.repeat(100))).toBeNull()
  })
})

describe('nameWithPyExtension', () => {
  it('ajoute .py seulement quand il n’y a pas d’extension', () => {
    expect(nameWithPyExtension('jeu')).toBe('jeu.py')
    expect(nameWithPyExtension('  jeu  ')).toBe('jeu.py')
    expect(nameWithPyExtension('jeu.py')).toBe('jeu.py')
    expect(nameWithPyExtension('notes.txt')).toBe('notes.txt')
    expect(nameWithPyExtension('Mon jeu v1.2')).toBe('Mon jeu v1.2')
  })
})

describe('moveSelection', () => {
  const entries: FolderEntry[] = [
    { name: 'dossier', kind: 'dossier' },
    { name: 'a.py', kind: 'fichier' },
    { name: 'b.py', kind: 'fichier' }
  ]

  it('choisit le premier (↓) ou le dernier (↑) sans sélection', () => {
    expect(moveSelection(entries, null, 1)).toBe('dossier')
    expect(moveSelection(entries, null, -1)).toBe('b.py')
  })

  it('avance et recule, sans dépasser les extrémités', () => {
    expect(moveSelection(entries, 'dossier', 1)).toBe('a.py')
    expect(moveSelection(entries, 'b.py', -1)).toBe('a.py')
    expect(moveSelection(entries, 'b.py', 1)).toBe('b.py')
    expect(moveSelection(entries, 'dossier', -1)).toBe('dossier')
  })

  it('ne renvoie rien pour une liste vide', () => {
    expect(moveSelection([], null, 1)).toBeNull()
  })
})
