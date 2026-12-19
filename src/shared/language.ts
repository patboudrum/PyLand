// Types et règles partagés pour l'aide à la saisie (autocomplétion, fournie par Pyright).
// Positions : numérotées à partir de 0, colonnes en unités UTF-16 (comme le protocole de langage).

import { MAX_FILE_LENGTH } from './files'

/** Où l'élève se trouve dans son programme : le texte complet et la position du curseur. */
export interface CompletionQuery {
  text: string
  line: number
  column: number
}

export interface TextRange {
  startLine: number
  startColumn: number
  endLine: number
  endColumn: number
}

/** Une suggestion d'autocomplétion, simplifiée pour l'interface. */
export interface CompletionSuggestion {
  /** Texte affiché dans la liste. */
  label: string
  /** Genre de suggestion, numéroté comme le `CompletionItemKind` du protocole de langage. */
  kind: number
  /** Texte inséré quand l'élève valide la suggestion. */
  insertText: string
  sortText?: string
  filterText?: string
  /** Zone à remplacer ; absente = le mot en cours de frappe. */
  range?: TextRange
}

/** Nombre maximal de suggestions renvoyées (la liste reste lisible et légère à transmettre). */
export const MAX_COMPLETIONS = 200

/** Le mot en cours de frappe, juste avant le curseur (peut être vide, par exemple juste après un point). */
export function typedPrefix(text: string, line: number, column: number): string {
  const lineText = text.split('\n')[line] ?? ''
  const match = /[\p{L}\p{N}_]*$/u.exec(lineText.slice(0, column))
  return match ? match[0] : ''
}

/**
 * Les noms qui commencent par un tiret bas (`__name__`, `_interne`...) sont techniques et
 * déroutent les débutants : on ne les propose que si l'élève a lui-même commencé par `_`.
 */
export function isHiddenName(label: string, prefix: string): boolean {
  return label.startsWith('_') && !prefix.startsWith('_')
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

/** Vérifie une requête venue de l'interface (le processus principal ne fait confiance à rien). */
export function parseCompletionQuery(value: unknown): CompletionQuery | null {
  if (typeof value !== 'object' || value === null) return null
  const { text, line, column } = value as Record<string, unknown>
  if (typeof text !== 'string' || text.length > MAX_FILE_LENGTH) return null
  if (!isNonNegativeInteger(line) || !isNonNegativeInteger(column)) return null
  return { text, line, column }
}
