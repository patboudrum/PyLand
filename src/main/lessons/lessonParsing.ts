// Analyse des fichiers d'une leçon : fonctions pures (texte -> données validées), sans accès au disque.
// Chaque problème est décrit en français pour la personne qui écrit les leçons.

import { parseDocument } from 'yaml'
import { HINT_COUNT, LESSON_ID_PATTERN } from '../../shared/lessons'
import { isToolId, TOOLS, type ToolId } from '../../shared/tools'

export type Parsed<T> = { ok: true; value: T } | { ok: false; messages: string[] }

type Dict = Record<string, unknown>

function isDict(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function fail(...messages: string[]): { ok: false; messages: string[] } {
  return { ok: false, messages }
}

/** Lit un texte YAML. Un fichier vide donne `null`. */
export function parseYamlText(text: string): Parsed<unknown> {
  const doc = parseDocument(text)
  const error = doc.errors[0]
  if (error) {
    const line = error.linePos?.[0]?.line
    return fail(
      line === undefined
        ? 'Le fichier n’est pas du YAML valide.'
        : `Le fichier n’est pas du YAML valide (autour de la ligne ${line}).`
    )
  }
  try {
    return { ok: true, value: doc.toJS({ maxAliasCount: 10 }) as unknown }
  } catch {
    return fail('Le fichier n’est pas du YAML valide (trop de références « * »).')
  }
}

/** Texte non vide (après suppression des espaces autour), ou `null`. */
function nonEmptyString(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 && trimmed.length <= maxLength ? trimmed : null
}

const MAX_TITLE = 120
const MAX_CRITERION_TEXT = 200

export interface ChapterMeta {
  title: string
  description: string
}

/** Valide le contenu de `chapitre.yaml` : `titre` obligatoire, `description` facultative. */
export function parseChapterMeta(value: unknown): Parsed<ChapterMeta> {
  if (value === null || value === undefined) return fail('Le fichier est vide.')
  if (!isDict(value)) return fail('Le fichier doit contenir des champs « titre: ... ».')
  const title = nonEmptyString(value.titre, MAX_TITLE)
  if (!title)
    return fail(
      `Le champ « titre » est manquant ou n’est pas un texte (${MAX_TITLE} caractères au plus).`
    )
  const rawDescription = value.description
  if (
    rawDescription !== undefined &&
    rawDescription !== null &&
    typeof rawDescription !== 'string'
  ) {
    return fail('Le champ « description » doit être un texte.')
  }
  return { ok: true, value: { title, description: (rawDescription ?? '').trim() } }
}

export interface Criterion {
  text: string
  /** Nom de la fonction de test dans `tests.py`. */
  test: string
}

/** Une étape d'un projet guidé, telle que `meta.yaml` la décrit. */
export interface StageMeta {
  title: string
  criteriaCount: number
}

export interface LessonMeta {
  title: string
  durationMinutes: number | null
  /** Tous les critères, dans l'ordre (ceux des étapes à la suite, pour un projet). */
  criteria: Criterion[]
  /** Étapes d'un projet guidé (champ `etapes`), ou null. */
  stages: StageMeta[] | null
  unlocks: ToolId[]
  /** Type d'erreur Python -> identifiant de la leçon de rappel. */
  linkedLessons: Record<string, string>
  /** La leçon a un dossier durable pour les fichiers de l'élève. */
  folder: boolean
}

const TEST_NAME = /^test_[A-Za-z0-9_]+$/
const ERROR_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/

/** Valide le contenu de `meta.yaml` (toutes les erreurs sont rapportées d'un coup). */
export function parseLessonMeta(value: unknown): Parsed<LessonMeta> {
  if (value === null || value === undefined) return fail('Le fichier est vide.')
  if (!isDict(value)) return fail('Le fichier doit contenir des champs « titre: ... ».')

  const messages: string[] = []

  const title = nonEmptyString(value.titre, MAX_TITLE)
  if (!title)
    messages.push(
      `Le champ « titre » est manquant ou n’est pas un texte (${MAX_TITLE} caractères au plus).`
    )

  let durationMinutes: number | null = null
  const rawDuration = value.duree_minutes
  if (rawDuration !== undefined && rawDuration !== null) {
    if (
      typeof rawDuration === 'number' &&
      Number.isInteger(rawDuration) &&
      rawDuration >= 1 &&
      rawDuration <= 600
    ) {
      durationMinutes = rawDuration
    } else {
      messages.push(
        'Le champ « duree_minutes » doit être un nombre entier de minutes (entre 1 et 600).'
      )
    }
  }

  const criteria: Criterion[] = []
  const seen = new Set<string>()
  /** `prefix` : « Étape n° 2, » pour un projet, vide pour une leçon ordinaire. */
  const readCriteria = (rawCriteria: unknown, prefix = ''): void => {
    if (!Array.isArray(rawCriteria) || rawCriteria.length === 0) {
      messages.push(
        `${prefix}Le champ « criteres » est manquant : il faut au moins un critère (« texte » et « test »).`
      )
      return
    }
    rawCriteria.forEach((item, index) => {
      const label = `${prefix}Critère n° ${index + 1}`
      if (!isDict(item)) {
        messages.push(`${label} : il faut les champs « texte » et « test ».`)
        return
      }
      const text = nonEmptyString(item.texte, MAX_CRITERION_TEXT)
      const test = typeof item.test === 'string' ? item.test.trim() : ''
      if (!text) messages.push(`${label} : le champ « texte » est manquant ou n’est pas un texte.`)
      if (!TEST_NAME.test(test)) {
        messages.push(
          `${label} : le champ « test » doit être le nom d’une fonction de tests.py, par exemple « test_affichage ».`
        )
      } else if (seen.has(test)) {
        messages.push(`${label} : le test « ${test} » est déjà utilisé par un autre critère.`)
      } else {
        seen.add(test)
      }
      if (text && TEST_NAME.test(test)) criteria.push({ text, test })
    })
  }

  let stages: StageMeta[] | null = null
  const rawStages = value.etapes
  if (rawStages === undefined || rawStages === null) {
    readCriteria(value.criteres)
  } else if (value.criteres !== undefined) {
    messages.push('Un projet range ses critères dans « etapes » : retire le champ « criteres ».')
  } else if (!Array.isArray(rawStages) || rawStages.length < 2) {
    messages.push('Le champ « etapes » doit être une liste d’au moins deux étapes.')
  } else {
    stages = rawStages.map((stage, index) => {
      const prefix = `Étape n° ${index + 1} : `
      const before = criteria.length
      const stageTitle = isDict(stage) ? nonEmptyString(stage.titre, MAX_TITLE) : null
      if (!stageTitle) messages.push(`${prefix}le champ « titre » est manquant.`)
      readCriteria(isDict(stage) ? stage.criteres : undefined, prefix)
      return { title: stageTitle ?? '', criteriaCount: criteria.length - before }
    })
  }

  const unlocks: ToolId[] = []
  const rawUnlocks = value.debloque
  if (rawUnlocks !== undefined && rawUnlocks !== null) {
    if (Array.isArray(rawUnlocks) && rawUnlocks.every(isToolId)) {
      unlocks.push(...rawUnlocks)
    } else {
      messages.push(
        `Le champ « debloque » doit être une liste d’outils connus de PyLand : [${TOOLS.join(', ')}].`
      )
    }
  }

  const rawFolder = value.dossier
  const folder = rawFolder === true
  if (rawFolder !== undefined && rawFolder !== null && typeof rawFolder !== 'boolean') {
    messages.push('Le champ « dossier » doit être « true » ou « false ».')
  }

  const linkedLessons: Record<string, string> = {}
  const rawLinks = value.lecons_liees_erreurs
  if (rawLinks !== undefined && rawLinks !== null) {
    if (!isDict(rawLinks)) {
      messages.push(
        'Le champ « lecons_liees_erreurs » doit associer un type d’erreur à une leçon, par exemple « SyntaxError: 01-bases/04-blocs ».'
      )
    } else {
      for (const [errorName, target] of Object.entries(rawLinks)) {
        if (!ERROR_NAME.test(errorName)) {
          messages.push(
            `« lecons_liees_erreurs » : « ${errorName} » n’est pas un nom de type d’erreur Python.`
          )
        } else if (typeof target !== 'string' || !LESSON_ID_PATTERN.test(target.trim())) {
          messages.push(
            `« lecons_liees_erreurs » : la leçon liée à « ${errorName} » doit s’écrire « 01-chapitre/02-lecon ».`
          )
        } else {
          linkedLessons[errorName] = target.trim()
        }
      }
    }
  }

  if (messages.length > 0 || !title) return { ok: false, messages }
  return {
    ok: true,
    value: { title, durationMinutes, criteria, stages, unlocks, linkedLessons, folder }
  }
}

/** Noms des fonctions `test_...` définies dans un fichier de tests. */
export function findTestNames(testsSource: string): Set<string> {
  const names = new Set<string>()
  const pattern = /^[ \t]*(?:async[ \t]+)?def[ \t]+(test_\w*)[ \t]*\(/gm
  for (const match of testsSource.matchAll(pattern)) names.add(match[1])
  return names
}

/**
 * Découpe `indices.md` en trois indices : sections « # Indice 1 », « # Indice 2 », « # Indice 3 »
 * (du plus vague au plus précis). Les titres écrits dans un bloc de code ne comptent pas.
 */
export function parseHints(text: string): Parsed<string[]> {
  const sections: { number: number; lines: string[] }[] = []
  const before: string[] = []
  let inFence = false
  for (const line of text.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence
    const heading = inFence ? null : /^#\s+Indice\s+(\d+)\s*$/i.exec(line)
    if (heading) sections.push({ number: Number(heading[1]), lines: [] })
    else if (sections.length > 0) sections[sections.length - 1].lines.push(line)
    else before.push(line)
  }

  const messages: string[] = []
  if (before.some((l) => l.trim() !== '')) {
    messages.push(
      'Du texte se trouve avant « # Indice 1 » : tout doit être dans une section « # Indice N ».'
    )
  }
  if (sections.length !== HINT_COUNT || sections.some((s, i) => s.number !== i + 1)) {
    messages.push(
      `Il faut exactement ${HINT_COUNT} sections, dans l’ordre : « # Indice 1 », « # Indice 2 », « # Indice 3 ».`
    )
  } else {
    for (const s of sections) {
      if (s.lines.join('\n').trim() === '') messages.push(`L’indice ${s.number} est vide.`)
    }
  }
  if (messages.length > 0) return { ok: false, messages }
  return { ok: true, value: sections.map((s) => s.lines.join('\n').trim()) }
}
