// Erreur du dernier programme lancé, telle que l'interface l'affiche : explication en français
// et ligne fautive. Fonctions pures, sans dépendance Node ni DOM.

import type { ErrorExplainResult, ErrorExplanation } from './errorExplain'
import { findStudentFrame, parsePythonError } from './pythonError'

export interface RunError {
  explanation: ErrorExplanation
  /** Ligne fautive dans le code de l'élève, si on a pu la trouver. */
  line: number | null
  /** Texte de cette ligne tel que Python l'a affiché. */
  source: string | null
  /** Le code qui a été lancé : la ligne n'a de sens que tant que le code n'a pas changé. */
  code: string
}

/** Nombre de caractères de stderr gardés (la dernière erreur est toujours à la fin). */
export const MAX_ERROR_TEXT = 100_000

/**
 * Assemble l'erreur à afficher à partir de l'explication reçue et du texte d'erreur du programme.
 * `programName` est le nom sous lequel le programme apparaît dans les messages (voir `UNNAMED_PROGRAM_NAME`).
 */
export function buildRunError(
  stderr: string,
  programName: string,
  code: string,
  result: ErrorExplainResult
): RunError | null {
  if (!result.explained) return null
  const parsed = parsePythonError(stderr)
  const frame = parsed ? findStudentFrame(parsed, (file) => file === programName) : null
  return {
    explanation: result.explanation,
    line: frame?.line ?? null,
    source: frame?.source ?? null,
    code
  }
}

/**
 * Ligne à surligner dans l'éditeur : seulement si l'éditeur montre toujours le programme qui a
 * planté (même document, même code). Dès que l'élève modifie son code, les numéros de ligne ne
 * sont plus fiables et le surlignage disparaît.
 */
export function errorLineToShow(
  error: RunError | null,
  runDocumentId: number | null,
  documentId: number,
  currentCode: string
): number | null {
  if (!error || error.line === null) return null
  if (runDocumentId !== documentId || error.code !== currentCode) return null
  return error.line
}

/** Garde la fin d'un texte d'erreur trop long. */
export function appendErrorText(current: string, added: string): string {
  const joined = current + added
  return joined.length > MAX_ERROR_TEXT ? joined.slice(-MAX_ERROR_TEXT) : joined
}
