// Analyse du fichier `erreurs.yaml` : fonctions pures (valeur YAML -> explications validées).
// Chaque problème est décrit en français pour la personne qui écrit les explications.
//
// Format (voir aussi les commentaires du fichier `lecons/erreurs.yaml`) :
//   NameError:                      # nom du type d'erreur Python
//     titre: ...                    # obligatoire
//     explication: ...              # obligatoire (Markdown)
//     pistes: [ ... ]               # facultatif
//     lecon: 01-chapitre/02-lecon   # facultatif : leçon de rappel
//     cas:                          # facultatif : messages précis, essayés dans l'ordre
//       - motif: expression régulière cherchée dans le message de Python
//         explication: ...          # obligatoire ; titre, pistes et lecon reprennent ceux du type s'ils manquent
// Dans un texte, `{nom}` est remplacé par le groupe `(?<nom>...)` du motif ; `{type}` par le type d'erreur.

import { LESSON_ID_PATTERN } from '../../shared/lessons'

type Dict = Record<string, unknown>

function isDict(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export interface GuideCase {
  /** Texte du motif, pour les messages. */
  source: string
  pattern: RegExp
  title: string
  explanation: string
  hints: string[]
  lesson?: string
}

export interface GuideEntry {
  title: string
  explanation: string
  hints: string[]
  lesson?: string
  cases: GuideCase[]
}

/** Explications indexées par nom de type d'erreur. */
export type ErrorGuide = ReadonlyMap<string, GuideEntry>

export interface GuideProblem {
  /** `erreur` : l'entrée est écartée ; `avertissement` : elle reste utilisable. */
  level: 'erreur' | 'avertissement'
  message: string
}

const ERROR_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/
const PLACEHOLDER = /\{(\w+)\}/g
const MAX_TITLE = 120
const MAX_EXPLANATION = 2000
const MAX_HINT = 300
const MAX_HINTS = 5
const MAX_PATTERN = 300
const MAX_CASES = 30

const ENTRY_FIELDS = new Set(['titre', 'explication', 'pistes', 'lecon', 'cas'])
const CASE_FIELDS = new Set(['motif', 'titre', 'explication', 'pistes', 'lecon'])

function text(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 && trimmed.length <= maxLength ? trimmed : null
}

/** Noms `{xxx}` écrits dans un texte. */
function placeholdersOf(...texts: string[]): Set<string> {
  const names = new Set<string>()
  for (const t of texts) for (const m of t.matchAll(PLACEHOLDER)) names.add(m[1])
  return names
}

interface Fields {
  title?: string
  explanation?: string
  hints?: string[]
  lesson?: string
}

/** Lit les champs communs à un type d'erreur et à un cas. Renvoie les messages d'erreur. */
function readFields(
  value: Dict,
  known: Set<string>,
  problems: GuideProblem[],
  where: string
): {
  fields: Fields
  broken: boolean
} {
  const fields: Fields = {}
  let broken = false
  const error = (message: string): void => {
    problems.push({ level: 'erreur', message: `${where} : ${message}` })
    broken = true
  }

  for (const key of Object.keys(value)) {
    if (!known.has(key)) {
      problems.push({
        level: 'avertissement',
        message: `${where} : le champ « ${key} » est inconnu et sera ignoré (champs possibles : ${[...known].join(', ')}).`
      })
    }
  }

  if (value.titre !== undefined) {
    const title = text(value.titre, MAX_TITLE)
    if (title) fields.title = title
    else error(`le champ « titre » doit être un texte de ${MAX_TITLE} caractères au plus.`)
  }
  if (value.explication !== undefined) {
    const explanation = text(value.explication, MAX_EXPLANATION)
    if (explanation) fields.explanation = explanation
    else
      error(`le champ « explication » doit être un texte de ${MAX_EXPLANATION} caractères au plus.`)
  }
  if (value.pistes !== undefined && value.pistes !== null) {
    const raw = value.pistes
    if (
      Array.isArray(raw) &&
      raw.length <= MAX_HINTS &&
      raw.every((h) => text(h, MAX_HINT) !== null)
    ) {
      fields.hints = raw.map((h) => (h as string).trim())
    } else {
      error(
        `le champ « pistes » doit être une liste d'au plus ${MAX_HINTS} textes de ${MAX_HINT} caractères.`
      )
    }
  }
  if (value.lecon !== undefined && value.lecon !== null) {
    const lesson = typeof value.lecon === 'string' ? value.lecon.trim() : ''
    if (LESSON_ID_PATTERN.test(lesson)) fields.lesson = lesson
    else error('le champ « lecon » doit s’écrire « 01-chapitre/02-lecon ».')
  }
  return { fields, broken }
}

/**
 * Valide le contenu de `erreurs.yaml`. Une entrée (ou un cas) mal formé est écarté et signalé ;
 * les autres restent utilisables. `null` ou fichier vide : aucune explication, sans problème.
 */
export function parseErrorGuide(value: unknown): { guide: ErrorGuide; problems: GuideProblem[] } {
  const guide = new Map<string, GuideEntry>()
  const problems: GuideProblem[] = []
  if (value === null || value === undefined) return { guide, problems }
  if (!isDict(value)) {
    problems.push({
      level: 'erreur',
      message: 'Le fichier doit contenir des entrées « NomDeLErreur: » suivies de leurs champs.'
    })
    return { guide, problems }
  }

  for (const [name, raw] of Object.entries(value)) {
    const where = `« ${name} »`
    if (!ERROR_NAME.test(name)) {
      problems.push({
        level: 'erreur',
        message: `${where} n’est pas un nom de type d’erreur Python.`
      })
      continue
    }
    if (!isDict(raw)) {
      problems.push({
        level: 'erreur',
        message: `${where} : l’entrée doit contenir des champs « titre: ... ».`
      })
      continue
    }
    const { fields, broken } = readFields(raw, ENTRY_FIELDS, problems, where)
    if (!fields.title) {
      if (raw.titre === undefined)
        problems.push({ level: 'erreur', message: `${where} : le champ « titre » est manquant.` })
      continue
    }
    if (!fields.explanation) {
      if (raw.explication === undefined)
        problems.push({
          level: 'erreur',
          message: `${where} : le champ « explication » est manquant.`
        })
      continue
    }
    if (broken) continue

    const bad = [
      ...placeholdersOf(fields.title, fields.explanation, ...(fields.hints ?? []))
    ].filter((p) => p !== 'type')
    if (bad.length > 0) {
      problems.push({
        level: 'erreur',
        message: `${where} : « {${bad[0]}} » n’existe que dans un cas (champ « motif »). Ici, seul « {type} » est possible.`
      })
      continue
    }

    const entry: GuideEntry = {
      title: fields.title,
      explanation: fields.explanation,
      hints: fields.hints ?? [],
      ...(fields.lesson ? { lesson: fields.lesson } : {}),
      cases: []
    }

    const rawCases = raw.cas
    if (rawCases !== undefined && rawCases !== null) {
      if (!Array.isArray(rawCases) || rawCases.length > MAX_CASES) {
        problems.push({
          level: 'erreur',
          message: `${where} : le champ « cas » doit être une liste de ${MAX_CASES} cas au plus.`
        })
        continue
      }
      rawCases.forEach((rawCase, index) => {
        const caseWhere = `${where}, cas n° ${index + 1}`
        const parsed = parseCase(rawCase, entry, caseWhere, problems)
        if (parsed) entry.cases.push(parsed)
      })
    }
    guide.set(name, entry)
  }
  return { guide, problems }
}

function parseCase(
  raw: unknown,
  entry: GuideEntry,
  where: string,
  problems: GuideProblem[]
): GuideCase | null {
  if (!isDict(raw)) {
    problems.push({ level: 'erreur', message: `${where} : un cas doit contenir « motif: ... ».` })
    return null
  }
  const { fields, broken } = readFields(raw, CASE_FIELDS, problems, where)
  if (broken) return null

  const source = text(raw.motif, MAX_PATTERN)
  if (!source) {
    problems.push({
      level: 'erreur',
      message: `${where} : le champ « motif » est manquant ou trop long (${MAX_PATTERN} caractères au plus).`
    })
    return null
  }
  let pattern: RegExp
  try {
    pattern = new RegExp(source, 's')
  } catch {
    problems.push({
      level: 'erreur',
      message: `${where} : le motif « ${source} » n’est pas une expression régulière valide.`
    })
    return null
  }
  if (!fields.explanation) {
    problems.push({ level: 'erreur', message: `${where} : le champ « explication » est manquant.` })
    return null
  }

  const title = fields.title ?? entry.title
  const hints = fields.hints ?? entry.hints
  const groups = new Set(
    [...source.matchAll(/\(\?<([A-Za-z_]\w*)>/g)].map((m) => m[1]).filter((g) => g !== 'type')
  )
  for (const used of placeholdersOf(title, fields.explanation, ...hints)) {
    if (used !== 'type' && !groups.has(used)) {
      problems.push({
        level: 'erreur',
        message: `${where} : « {${used}} » n’est pas défini ; il faut l’écrire « (?<${used}>...) » dans le motif.`
      })
      return null
    }
  }

  return {
    source,
    pattern,
    title,
    explanation: fields.explanation,
    hints,
    ...((fields.lesson ?? entry.lesson) ? { lesson: fields.lesson ?? entry.lesson } : {})
  }
}
