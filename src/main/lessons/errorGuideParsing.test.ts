import { describe, expect, it } from 'vitest'
import { parseErrorGuide } from './errorGuideParsing'
import { parseYamlText } from './lessonParsing'

function parse(yaml: string): ReturnType<typeof parseErrorGuide> {
  const result = parseYamlText(yaml)
  if (!result.ok) throw new Error(result.messages.join(' '))
  return parseErrorGuide(result.value)
}

const VALID = `
NameError:
  titre: Nom inconnu
  explication: Python ne connaît pas ce nom.
  pistes:
    - Vérifie l'orthographe.
  lecon: 01-bases/01-premier-print
  cas:
    - motif: name '(?<nom>[^']+)' is not defined
      titre: Le nom {nom} est inconnu
      explication: Le nom \`{nom}\` n'existe pas.
    - motif: autre
      explication: Autre chose.
      pistes: [Une piste]
      lecon: 01-bases/02-plusieurs-lignes
`

describe('parseErrorGuide', () => {
  it('lit une entrée complète avec ses cas', () => {
    const { guide, problems } = parse(VALID)
    expect(problems).toEqual([])
    const entry = guide.get('NameError')!
    expect(entry.title).toBe('Nom inconnu')
    expect(entry.hints).toEqual(["Vérifie l'orthographe."])
    expect(entry.lesson).toBe('01-bases/01-premier-print')
    expect(entry.cases).toHaveLength(2)
  })

  it('un cas reprend le titre, les pistes et la leçon du type d’erreur quand il n’a pas les siens', () => {
    const [first, second] = parse(VALID).guide.get('NameError')!.cases
    expect(first.title).toBe('Le nom {nom} est inconnu')
    expect(first.hints).toEqual(["Vérifie l'orthographe."])
    expect(first.lesson).toBe('01-bases/01-premier-print')
    expect(second.title).toBe('Nom inconnu')
    expect(second.hints).toEqual(['Une piste'])
    expect(second.lesson).toBe('01-bases/02-plusieurs-lignes')
  })

  it.each([
    ['vide', ''],
    ['des commentaires seuls', '# rien pour l’instant\n']
  ])('un fichier %s ne donne ni explication ni problème', (_nom, yaml) => {
    const { guide, problems } = parse(yaml)
    expect(guide.size).toBe(0)
    expect(problems).toEqual([])
  })

  it('refuse un fichier qui n’est pas une suite d’entrées', () => {
    const { guide, problems } = parse('- NameError\n- TypeError\n')
    expect(guide.size).toBe(0)
    expect(problems[0].level).toBe('erreur')
  })

  it('écarte une entrée mal formée sans gêner les autres', () => {
    const { guide, problems } = parse(`
Bonne:
  titre: T
  explication: E
SansTitre:
  explication: E
SansExplication:
  titre: T
Pas un nom:
  titre: T
  explication: E
Vide:
`)
    expect([...guide.keys()]).toEqual(['Bonne'])
    const text = problems.map((p) => p.message).join('\n')
    expect(text).toContain('« SansTitre » : le champ « titre » est manquant')
    expect(text).toContain('« SansExplication » : le champ « explication » est manquant')
    expect(text).toContain('« Pas un nom » n’est pas un nom de type d’erreur')
    expect(text).toContain('« Vide »')
    expect(problems.every((p) => p.level === 'erreur')).toBe(true)
  })

  it('signale un champ inconnu (faute de frappe) par un avertissement, et garde l’entrée', () => {
    const { guide, problems } = parse('A:\n  titre: T\n  explication: E\n  explanation: oups\n')
    expect(guide.has('A')).toBe(true)
    expect(problems).toHaveLength(1)
    expect(problems[0].level).toBe('avertissement')
    expect(problems[0].message).toContain('« explanation »')
  })

  it('refuse des champs du mauvais type ou trop longs', () => {
    const long = 'x'.repeat(2001)
    const { guide, problems } = parse(
      `A:\n  titre: T\n  explication: E\n  pistes: pas une liste\nB:\n  titre: T\n  explication: ${long}\nC:\n  titre: T\n  explication: E\n  lecon: n-importe-quoi\n`
    )
    expect(guide.size).toBe(0)
    expect(problems).toHaveLength(3)
  })

  it('refuse plus de cinq pistes', () => {
    const { guide, problems } = parse(
      'A:\n  titre: T\n  explication: E\n  pistes: [a, b, c, d, e, f]\n'
    )
    expect(guide.size).toBe(0)
    expect(problems[0].message).toContain('« pistes »')
  })

  it('écarte un cas sans motif, sans explication ou avec un motif invalide, et garde le reste', () => {
    const { guide, problems } = parse(`
A:
  titre: T
  explication: E
  cas:
    - explication: sans motif
    - motif: sans explication
    - motif: "(non fermée"
      explication: X
    - motif: bon
      explication: Bon cas
    - juste du texte
`)
    expect(guide.get('A')!.cases.map((c) => c.source)).toEqual(['bon'])
    const text = problems.map((p) => p.message).join('\n')
    expect(text).toContain('cas n° 1 : le champ « motif » est manquant')
    expect(text).toContain('cas n° 2 : le champ « explication » est manquant')
    expect(text).toContain(
      'cas n° 3 : le motif « (non fermée » n’est pas une expression régulière valide'
    )
    expect(text).toContain('cas n° 5 : un cas doit contenir « motif')
  })

  it('exige que chaque {nom} d’un cas soit capté par son motif', () => {
    const { guide, problems } = parse(`
A:
  titre: T
  explication: E
  cas:
    - motif: "x (?<a>\\\\d)"
      explication: "{a} et {b}"
`)
    expect(guide.get('A')!.cases).toHaveLength(0)
    expect(problems[0].message).toContain('« {b} » n’est pas défini')
  })

  it('refuse {nom} dans l’explication du type d’erreur (seul {type} y existe)', () => {
    const { guide, problems } = parse('A:\n  titre: T\n  explication: "Le nom {nom}"\n')
    expect(guide.size).toBe(0)
    expect(problems[0].message).toContain('« {nom} » n’existe que dans un cas')
    expect(parse('A:\n  titre: T\n  explication: "Erreur {type}"\n').guide.has('A')).toBe(true)
  })

  it('refuse un nom de leçon mal écrit', () => {
    const { problems } = parse('A:\n  titre: T\n  explication: E\n  lecon: "../x"\n')
    expect(problems[0].message).toContain('« lecon »')
  })
})
