import { describe, expect, it } from 'vitest'
import {
  findTestNames,
  parseChapterMeta,
  parseHints,
  parseLessonMeta,
  parseYamlText
} from './lessonParsing'

function yamlOf(text: string): unknown {
  const result = parseYamlText(text)
  if (!result.ok) throw new Error(result.messages.join(' '))
  return result.value
}

describe('parseYamlText', () => {
  it('lit du YAML valide, accents compris', () => {
    expect(yamlOf('titre: Les boucles « for » é\nn: 3')).toEqual({
      titre: 'Les boucles « for » é',
      n: 3
    })
  })

  it('donne null pour un fichier vide', () => {
    expect(yamlOf('')).toBeNull()
  })

  it('signale un YAML mal formé avec la ligne', () => {
    const result = parseYamlText('titre: ok\nliste: [a, b\nautre: 1')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.messages[0]).toMatch(/YAML valide.*ligne \d+/)
  })

  it('refuse un fichier avec une multitude d’alias (bombe YAML)', () => {
    const lines = ['a: &a [x, x, x, x, x, x, x, x, x, x]']
    for (let i = 0; i < 30; i++) lines.push(`b${i}: *a`)
    const result = parseYamlText(lines.join('\n'))
    expect(result.ok).toBe(false)
  })

  it('refuse deux fois la même clé', () => {
    expect(parseYamlText('titre: a\ntitre: b').ok).toBe(false)
  })
})

describe('parseChapterMeta', () => {
  it('accepte un titre, avec description facultative', () => {
    expect(parseChapterMeta({ titre: ' Boucles ' })).toEqual({
      ok: true,
      value: { title: 'Boucles', description: '' }
    })
    expect(parseChapterMeta({ titre: 'A', description: 'Répéter.' })).toEqual({
      ok: true,
      value: { title: 'A', description: 'Répéter.' }
    })
  })

  it('refuse un fichier vide, un titre absent ou qui n’est pas un texte', () => {
    expect(parseChapterMeta(null).ok).toBe(false)
    expect(parseChapterMeta(['a']).ok).toBe(false)
    expect(parseChapterMeta({}).ok).toBe(false)
    expect(parseChapterMeta({ titre: 12 }).ok).toBe(false)
    expect(parseChapterMeta({ titre: 'A', description: 5 }).ok).toBe(false)
  })
})

const validMeta = {
  titre: 'La boucle for',
  duree_minutes: 10,
  criteres: [
    { texte: 'Utilise une boucle for', test: 'test_utilise_for' },
    { texte: 'Affiche 1, 2, 3', test: 'test_affichage' }
  ],
  debloque: [],
  lecons_liees_erreurs: { SyntaxError: '01-bases/04-blocs-indentation' }
}

describe('parseLessonMeta', () => {
  it('accepte l’exemple du cahier des charges', () => {
    const result = parseLessonMeta(validMeta)
    expect(result).toEqual({
      ok: true,
      value: {
        title: 'La boucle for',
        durationMinutes: 10,
        criteria: [
          { text: 'Utilise une boucle for', test: 'test_utilise_for' },
          { text: 'Affiche 1, 2, 3', test: 'test_affichage' }
        ],
        stages: null,
        unlocks: [],
        linkedLessons: { SyntaxError: '01-bases/04-blocs-indentation' },
        folder: false
      }
    })
  })

  it('n’exige que titre et critères', () => {
    const result = parseLessonMeta({ titre: 'A', criteres: [{ texte: 'B', test: 'test_b' }] })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.durationMinutes).toBeNull()
      expect(result.value.unlocks).toEqual([])
      expect(result.value.linkedLessons).toEqual({})
    }
  })

  it('refuse un fichier vide ou sans critère', () => {
    expect(parseLessonMeta(null).ok).toBe(false)
    expect(parseLessonMeta({ titre: 'A' }).ok).toBe(false)
    expect(parseLessonMeta({ titre: 'A', criteres: [] }).ok).toBe(false)
  })

  it('rapporte toutes les erreurs d’un coup, critère par critère', () => {
    const result = parseLessonMeta({
      criteres: [
        { texte: 'Sans test' },
        { test: 'test_sans_texte' },
        { texte: 'Mauvais nom', test: 'verifie' },
        { texte: 'A', test: 'test_a' },
        { texte: 'B', test: 'test_a' }
      ]
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      const all = result.messages.join('\n')
      expect(all).toContain('« titre »')
      expect(all).toContain('Critère n° 1')
      expect(all).toContain('Critère n° 2')
      expect(all).toContain('Critère n° 3')
      expect(all).toContain('Critère n° 5 : le test « test_a » est déjà utilisé')
      expect(all).not.toContain('Critère n° 4')
    }
  })

  it('valide la durée, debloque et les leçons liées', () => {
    const base = { titre: 'A', criteres: [{ texte: 'B', test: 'test_b' }] }
    expect(parseLessonMeta({ ...base, duree_minutes: 'dix' }).ok).toBe(false)
    expect(parseLessonMeta({ ...base, duree_minutes: 0 }).ok).toBe(false)
    expect(parseLessonMeta({ ...base, duree_minutes: 2.5 }).ok).toBe(false)
    expect(parseLessonMeta({ ...base, debloque: 'pas-a-pas' }).ok).toBe(false)
    expect(parseLessonMeta({ ...base, debloque: ['pas-a-pas'] }).ok).toBe(true)
    expect(parseLessonMeta({ ...base, debloque: ['debogueur'] }).ok).toBe(false)
    expect(parseLessonMeta({ ...base, lecons_liees_erreurs: ['x'] }).ok).toBe(false)
    expect(
      parseLessonMeta({ ...base, lecons_liees_erreurs: { SyntaxError: 'n-importe-quoi' } }).ok
    ).toBe(false)
    expect(
      parseLessonMeta({ ...base, lecons_liees_erreurs: { 'Syntax Error': '01-a/01-b' } }).ok
    ).toBe(false)
  })
})

describe('findTestNames', () => {
  it('trouve les fonctions test_, y compris dans une classe ou asynchrones', () => {
    const source = [
      'import pytest',
      'def helper(): pass',
      'def test_un(): pass',
      '    def test_dans_classe(self): pass',
      'async def test_async(): pass',
      '# def test_commentaire(): pass',
      'x = "def test_texte():"'
    ].join('\n')
    expect([...findTestNames(source)].sort()).toEqual(['test_async', 'test_dans_classe', 'test_un'])
  })
})

describe('parseHints', () => {
  const good =
    '# Indice 1\nRegarde la consigne.\n\n# Indice 2\nUtilise `print`.\n\n# Indice 3\n```python\nprint("a")\n```\n'

  it('découpe trois indices', () => {
    const result = parseHints(good)
    expect(result).toEqual({
      ok: true,
      value: ['Regarde la consigne.', 'Utilise `print`.', '```python\nprint("a")\n```']
    })
  })

  it('refuse un nombre d’indices incorrect ou un mauvais ordre', () => {
    expect(parseHints('# Indice 1\na\n# Indice 2\nb').ok).toBe(false)
    expect(parseHints('# Indice 2\na\n# Indice 1\nb\n# Indice 3\nc').ok).toBe(false)
    expect(parseHints('').ok).toBe(false)
  })

  it('refuse un indice vide ou du texte avant le premier indice', () => {
    expect(parseHints('# Indice 1\n\n# Indice 2\nb\n# Indice 3\nc').ok).toBe(false)
    expect(parseHints('Introduction\n' + good).ok).toBe(false)
  })

  it('ignore un titre « Indice » écrit dans un bloc de code', () => {
    const text = '# Indice 1\n```\n# Indice 9\n```\n# Indice 2\nb\n# Indice 3\nc'
    const result = parseHints(text)
    expect(result.ok).toBe(true)
  })
})
