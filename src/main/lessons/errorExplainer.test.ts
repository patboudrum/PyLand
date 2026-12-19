import { describe, expect, it } from 'vitest'
import type { PythonError } from '../../shared/pythonError'
import { explainError, type LessonLinks } from './errorExplainer'
import { parseErrorGuide } from './errorGuideParsing'
import { parseYamlText } from './lessonParsing'

function guideOf(yaml: string): ReturnType<typeof parseErrorGuide>['guide'] {
  const parsed = parseYamlText(yaml)
  if (!parsed.ok) throw new Error(parsed.messages.join(' '))
  const { guide, problems } = parseErrorGuide(parsed.value)
  expect(problems).toEqual([])
  return guide
}

function error(type: string, message = '', extra: Partial<PythonError> = {}): PythonError {
  return {
    type,
    qualifiedType: type,
    message,
    frames: [{ file: 'main.py', line: 1, name: '<module>' }],
    ...extra
  }
}

const GUIDE = guideOf(`
NameError:
  titre: Nom inconnu
  explication: Python ne connaît pas ce nom.
  pistes:
    - "Vérifie l'orthographe de {type}."
  lecon: 01-bases/01-premier-print
  cas:
    - motif: name '(?<nom>[^']+)' is not defined
      titre: Le nom {nom} est inconnu
      explication: Le nom \`{nom}\` n'existe pas ({type}).
    - motif: autre
      explication: Autre cas.
      lecon: 01-bases/02-plusieurs-lignes
ImportError:
  titre: Import impossible
  explication: Python n'a pas trouvé ce qu'il faut importer.
SyntaxError:
  titre: Faute d'écriture
  explication: Python ne comprend pas.
`)

const TITLES = new Map([
  ['01-bases/01-premier-print', 'Afficher un message'],
  ['01-bases/02-plusieurs-lignes', 'Plusieurs lignes'],
  ['02-variables/01-noms', 'Les noms']
])
const links = (extra: Partial<LessonLinks> = {}): LessonLinks => ({
  linked: {},
  currentId: null,
  titles: TITLES,
  ...extra
})

describe('explainError', () => {
  it('choisit le premier cas dont le motif est trouvé et remplace {nom} et {type}', () => {
    const result = explainError(error('NameError', "name 'prenom' is not defined"), GUIDE, links())
    expect(result).toMatchObject({
      explained: true,
      explanation: {
        type: 'NameError',
        title: 'Le nom prenom est inconnu',
        explanation: "Le nom `prenom` n'existe pas (NameError).",
        hints: ["Vérifie l'orthographe de NameError."],
        lesson: { id: '01-bases/01-premier-print', title: 'Afficher un message' },
        known: true
      }
    })
  })

  it('un cas peut avoir sa propre leçon', () => {
    const result = explainError(error('NameError', 'un autre message'), GUIDE, links())
    expect(result).toMatchObject({
      explanation: { lesson: { id: '01-bases/02-plusieurs-lignes', title: 'Plusieurs lignes' } }
    })
  })

  it('sans cas correspondant, utilise l’explication du type d’erreur', () => {
    const result = explainError(error('NameError', 'message inattendu'), GUIDE)
    expect(result).toMatchObject({
      explained: true,
      explanation: {
        title: 'Nom inconnu',
        explanation: 'Python ne connaît pas ce nom.',
        known: true
      }
    })
  })

  it('trouve le motif même si Python ajoute une suggestion, et la transmet', () => {
    const result = explainError(
      error('NameError', "name 'prenon' is not defined. Did you mean: 'prenom'?", {
        suggestion: 'prenom'
      }),
      GUIDE
    )
    expect(result).toMatchObject({
      explanation: { title: 'Le nom prenon est inconnu', suggestion: 'prenom' }
    })
  })

  it('utilise l’explication de l’erreur « parente » quand la sienne manque', () => {
    expect(explainError(error('ModuleNotFoundError', "No module named 'x'"), GUIDE)).toMatchObject({
      explanation: { title: 'Import impossible', known: true, type: 'ModuleNotFoundError' }
    })
    expect(explainError(error('TabError', 'inconsistent'), GUIDE)).toMatchObject({
      explanation: { title: "Faute d'écriture", known: true }
    })
  })

  it('donne un texte général, marqué non connu, pour une erreur sans explication', () => {
    const result = explainError(error('MonErreur', 'oups'), GUIDE)
    expect(result).toMatchObject({
      explained: true,
      explanation: { type: 'MonErreur', message: 'oups', known: false }
    })
    if (!result.explained) throw new Error('attendu')
    expect(result.explanation.explanation).toContain('`MonErreur`')
    expect(result.explanation.hints.length).toBeGreaterThan(0)
    expect(result.explanation.lesson).toBeUndefined()
  })

  it('donne le texte général quand aucune explication n’est chargée', () => {
    expect(explainError(error('NameError', 'x'), new Map())).toMatchObject({
      explanation: { known: false }
    })
  })

  it.each(['KeyboardInterrupt', 'SystemExit', 'GeneratorExit'])(
    '%s n’est pas une erreur à expliquer',
    (type) => {
      expect(explainError(error(type), GUIDE)).toEqual({ explained: false })
    }
  )

  it('nettoie les valeurs insérées : une ligne, sans apostrophe inversée, longueur limitée', () => {
    const name = 'a`b\nc' + 'x'.repeat(200)
    const result = explainError(error('NameError', `name '${name}' is not defined`), GUIDE)
    if (!result.explained) throw new Error('attendu')
    const title = result.explanation.title
    expect(title).not.toContain('`')
    expect(title).not.toContain('\n')
    expect(title.length).toBeLessThan(120)
    expect(title).toContain('…')
  })

  it('ne cherche les motifs que dans le début d’un très long message', () => {
    const long = 'x'.repeat(5000) + " name 'tard' is not defined"
    const result = explainError(error('NameError', long), GUIDE)
    expect(result).toMatchObject({ explanation: { title: 'Nom inconnu' } })
  })

  it('laisse intact un {nom} que le message n’a pas fourni', () => {
    const guide = guideOf(
      "A:\n  titre: T\n  explication: E\n  cas:\n    - motif: x(?<a>y)?\n      explication: 'a={a}'\n"
    )
    const result = explainError(error('A', 'x'), guide)
    expect(result).toMatchObject({ explanation: { explanation: 'a={a}' } })
  })
})

describe('explainError : leçon à revoir', () => {
  const lessonOf = (
    type: string,
    message: string,
    given: LessonLinks
  ): { id: string; title: string } | undefined => {
    const result = explainError(error(type, message), GUIDE, given)
    if (!result.explained) throw new Error('attendu')
    return result.explanation.lesson
  }
  const NAME = "name 'x' is not defined"

  it('sans liste de leçons, aucun lien n’est proposé', () => {
    expect(explainError(error('NameError', NAME), GUIDE)).toMatchObject({ explained: true })
    expect(
      lessonOf('NameError', NAME, { linked: {}, currentId: null, titles: new Map() })
    ).toBeUndefined()
  })

  it('la leçon ouverte relie le type d’erreur à une leçon : elle passe avant erreurs.yaml', () => {
    const given = links({ linked: { NameError: '02-variables/01-noms' } })
    expect(lessonOf('NameError', NAME, given)).toEqual({
      id: '02-variables/01-noms',
      title: 'Les noms'
    })
  })

  it('un lien écrit pour une erreur générale vaut pour ses erreurs filles', () => {
    const given = links({ linked: { SyntaxError: '02-variables/01-noms' } })
    expect(lessonOf('IndentationError', 'expected an indented block', given)?.id).toBe(
      '02-variables/01-noms'
    )
    expect(lessonOf('TabError', 'inconsistent', given)?.id).toBe('02-variables/01-noms')
    expect(lessonOf('NameError', NAME, given)?.id).toBe('01-bases/01-premier-print')
  })

  it('le lien le plus précis l’emporte sur le plus général', () => {
    const given = links({
      linked: {
        SyntaxError: '01-bases/02-plusieurs-lignes',
        IndentationError: '02-variables/01-noms'
      }
    })
    expect(lessonOf('IndentationError', 'x', given)?.id).toBe('02-variables/01-noms')
  })

  it('ne propose jamais la leçon déjà ouverte', () => {
    expect(
      lessonOf('NameError', NAME, links({ currentId: '01-bases/01-premier-print' }))
    ).toBeUndefined()
  })

  it('si le lien de la leçon ouverte est la leçon ouverte, repasse au lien d’erreurs.yaml', () => {
    const given = links({
      currentId: '02-variables/01-noms',
      linked: { NameError: '02-variables/01-noms' }
    })
    expect(lessonOf('NameError', NAME, given)?.id).toBe('01-bases/01-premier-print')
  })

  it('ignore un lien vers une leçon introuvable et passe au suivant', () => {
    const given = links({ linked: { NameError: '09-absent/01-x' } })
    expect(lessonOf('NameError', NAME, given)?.id).toBe('01-bases/01-premier-print')
    expect(
      lessonOf(
        'NameError',
        NAME,
        links({ titles: new Map(), linked: { NameError: '09-absent/01-x' } })
      )
    ).toBeUndefined()
  })

  it('une erreur sans explication écrite peut quand même avoir le lien de la leçon ouverte', () => {
    expect(
      lessonOf('MonErreur', 'oups', links({ linked: { MonErreur: '02-variables/01-noms' } }))?.id
    ).toBe('02-variables/01-noms')
    expect(lessonOf('MonErreur', 'oups', links())).toBeUndefined()
  })
})
