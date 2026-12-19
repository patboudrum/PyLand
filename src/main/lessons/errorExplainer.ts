// Choix de l'explication d'une erreur Python : fonctions pures, sans accès au disque.

import type { ErrorExplainResult, ErrorExplanation } from '../../shared/errorExplain'
import type { PythonError } from '../../shared/pythonError'
import type { ErrorGuide, GuideCase, GuideEntry } from './errorGuideParsing'

/** Arrêts voulus : ce ne sont pas des erreurs de l'élève. */
const NOT_ERRORS = new Set(['KeyboardInterrupt', 'SystemExit', 'GeneratorExit'])

/**
 * Parenté des erreurs courantes de Python. Sans explication pour `ModuleNotFoundError`, on utilise
 * celle d'`ImportError`, etc. Une erreur inventée par l'élève (`class MonErreur(Exception)`) n'y
 * figure pas : PyLand ne connaît pas sa parenté et donne le texte général.
 */
const PARENT: Record<string, string> = {
  ModuleNotFoundError: 'ImportError',
  TabError: 'IndentationError',
  IndentationError: 'SyntaxError',
  FileNotFoundError: 'OSError',
  FileExistsError: 'OSError',
  PermissionError: 'OSError',
  IsADirectoryError: 'OSError',
  NotADirectoryError: 'OSError',
  TimeoutError: 'OSError',
  ZeroDivisionError: 'ArithmeticError',
  OverflowError: 'ArithmeticError',
  FloatingPointError: 'ArithmeticError',
  IndexError: 'LookupError',
  KeyError: 'LookupError',
  RecursionError: 'RuntimeError',
  NotImplementedError: 'RuntimeError',
  UnicodeError: 'ValueError',
  UnicodeDecodeError: 'UnicodeError',
  UnicodeEncodeError: 'UnicodeError',
  JSONDecodeError: 'ValueError'
}

/** Longueur maximale du message cherché par les motifs (protège contre un motif trop lent). */
const MAX_MESSAGE = 2000
/** Longueur maximale d'une valeur insérée dans un texte. */
const MAX_VALUE = 80

/** Ce que PyLand dit quand il n'a pas d'explication pour cette erreur. */
function genericEntry(): GuideEntry {
  return {
    title: 'Python a arrêté ton programme',
    explanation:
      'Python a rencontré une erreur de type `{type}`, et PyLand n’a pas encore d’explication écrite pour celle-là.',
    hints: [
      'Regarde le numéro de ligne dans le message de Python : c’est là que le programme s’est arrêté.',
      'Relis ce qui suit `{type}:` dans le message. C’est de l’anglais, mais il décrit ce qui ne va pas.'
    ],
    cases: []
  }
}

/** Entrée de l'erreur, ou de son plus proche parent connu. */
function findEntry(guide: ErrorGuide, type: string): GuideEntry | null {
  const seen = new Set<string>()
  for (let name: string | undefined = type; name && !seen.has(name); name = PARENT[name]) {
    seen.add(name)
    const entry = guide.get(name)
    if (entry) return entry
  }
  return null
}

/** Valeur sûre à insérer dans un texte Markdown : une seule ligne, sans apostrophe inversée. */
function cleanValue(value: string): string {
  const oneLine = value.replace(/`/g, '’').replace(/\s+/g, ' ').trim()
  return oneLine.length > MAX_VALUE ? `${oneLine.slice(0, MAX_VALUE - 1)}…` : oneLine
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole)
}

/**
 * Explication d'une erreur : le premier cas dont le motif est trouvé dans le message, sinon
 * l'explication du type d'erreur, sinon un texte général. `{nom}` est remplacé par la valeur
 * lue dans le message.
 */
export function explainError(error: PythonError, guide: ErrorGuide): ErrorExplainResult {
  if (NOT_ERRORS.has(error.type)) return { explained: false }

  const entry = findEntry(guide, error.type)
  const chosen = entry ?? genericEntry()
  const message = error.message.slice(0, MAX_MESSAGE)

  const values: Record<string, string> = { type: error.type }
  let matched: GuideCase | null = null
  for (const candidate of chosen.cases) {
    const match = candidate.pattern.exec(message)
    if (match) {
      matched = candidate
      for (const [name, value] of Object.entries(match.groups ?? {})) {
        if (value !== undefined) values[name] = cleanValue(value)
      }
      break
    }
  }

  const source = matched ?? chosen
  const lesson = matched ? matched.lesson : chosen.lesson
  const explanation: ErrorExplanation = {
    type: error.type,
    message: error.message,
    ...(error.suggestion !== undefined ? { suggestion: error.suggestion } : {}),
    title: fill(source.title, values),
    explanation: fill(source.explanation, values),
    hints: source.hints.map((hint) => fill(hint, values)),
    ...(lesson ? { lesson } : {}),
    known: entry !== null
  }
  return { explained: true, explanation }
}
