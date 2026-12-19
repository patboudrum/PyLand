// Conversions entre les suggestions du protocole de langage (Pyright) et celles de Monaco.
// Fonctions pures, sans dépendance à Monaco : on leur passe ce dont elles ont besoin.

import type {
  CompletionDetail,
  CompletionSuggestion,
  HoverInfo,
  SignatureHelpInfo,
  TextRange
} from '../../shared/language'

/** Les genres de suggestion de Monaco (`monaco.languages.CompletionItemKind`), par nom. */
export type MonacoKinds = Record<string, number>

/** Numéro du genre dans le protocole de langage → nom du genre chez Monaco. */
const KIND_NAMES: Record<number, string> = {
  1: 'Text',
  2: 'Method',
  3: 'Function',
  4: 'Constructor',
  5: 'Field',
  6: 'Variable',
  7: 'Class',
  8: 'Interface',
  9: 'Module',
  10: 'Property',
  11: 'Unit',
  12: 'Value',
  13: 'Enum',
  14: 'Keyword',
  15: 'Snippet',
  16: 'Color',
  17: 'File',
  18: 'Reference',
  19: 'Folder',
  20: 'EnumMember',
  21: 'Constant',
  22: 'Struct',
  23: 'Event',
  24: 'Operator',
  25: 'TypeParameter'
}

export function toMonacoKind(kind: number, kinds: MonacoKinds): number {
  const name = KIND_NAMES[kind]
  return (name !== undefined ? kinds[name] : undefined) ?? kinds['Text']
}

/** Zone Monaco (lignes et colonnes à partir de 1) d'une zone du protocole (à partir de 0). */
export interface MonacoRange {
  startLineNumber: number
  startColumn: number
  endLineNumber: number
  endColumn: number
}

export function toMonacoRange(range: TextRange): MonacoRange {
  return {
    startLineNumber: range.startLine + 1,
    startColumn: range.startColumn + 1,
    endLineNumber: range.endLine + 1,
    endColumn: range.endColumn + 1
  }
}

export interface MonacoSuggestion {
  /** Numéro de la suggestion chez PyLand, pour en demander le détail quand elle est sélectionnée. */
  pylandId: number
  label: string
  kind: number
  insertText: string
  range: MonacoRange
  sortText?: string
  filterText?: string
}

/** `defaultRange` : le mot en cours de frappe, utilisé quand Pyright ne précise pas de zone. */
export function toMonacoSuggestion(
  suggestion: CompletionSuggestion,
  kinds: MonacoKinds,
  defaultRange: MonacoRange
): MonacoSuggestion {
  return {
    pylandId: suggestion.id,
    label: suggestion.label,
    kind: toMonacoKind(suggestion.kind, kinds),
    insertText: suggestion.insertText,
    range: suggestion.range ? toMonacoRange(suggestion.range) : defaultRange,
    ...(suggestion.sortText && { sortText: suggestion.sortText }),
    ...(suggestion.filterText && { filterText: suggestion.filterText })
  }
}

export interface MonacoMarkdown {
  value: string
}

/** Détail d'une suggestion (type + explication) au format Monaco. */
export function toMonacoDetail(detail: CompletionDetail): {
  detail?: string
  documentation?: MonacoMarkdown
} {
  return {
    ...(detail.detail && { detail: detail.detail }),
    ...(detail.documentation && { documentation: { value: detail.documentation } })
  }
}

/** Infobulle au format Monaco. */
export function toMonacoHover(info: HoverInfo): {
  range?: MonacoRange
  contents: MonacoMarkdown[]
} {
  return {
    ...(info.range && { range: toMonacoRange(info.range) }),
    contents: [{ value: info.markdown }]
  }
}

export interface MonacoSignatureHelp {
  signatures: {
    label: string
    documentation?: MonacoMarkdown
    parameters: { label: string | [number, number]; documentation?: MonacoMarkdown }[]
    activeParameter?: number
  }[]
  activeSignature: number
  activeParameter: number
}

/** Aide à la signature au format Monaco. */
export function toMonacoSignatureHelp(help: SignatureHelpInfo): MonacoSignatureHelp {
  return {
    signatures: help.signatures.map((signature) => ({
      label: signature.label,
      ...(signature.documentation && { documentation: { value: signature.documentation } }),
      parameters: signature.parameters.map((parameter) => ({
        label: parameter.label,
        ...(parameter.documentation && { documentation: { value: parameter.documentation } })
      })),
      ...(signature.activeParameter !== undefined && {
        activeParameter: signature.activeParameter
      })
    })),
    activeSignature: help.activeSignature,
    activeParameter: help.activeParameter
  }
}
