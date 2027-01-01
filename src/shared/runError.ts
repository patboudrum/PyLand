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
  /** Erreur dans une fonction appelée par une fenêtre (un clic...) : le programme, lui, continue. */
  inWindow: boolean
}

/** Nombre de caractères de stderr gardés (la dernière erreur est toujours à la fin). */
export const MAX_ERROR_TEXT = 100_000

/** Ce que Tkinter écrit avant une erreur survenue dans une fonction qu'il a appelée. */
const WINDOW_ERROR_HEADER = 'Exception in Tkinter callback\n'
const TKINTER_FILE = /[\\/]tkinter[\\/]__init__\.py$/

/** La dernière erreur du texte vient-elle d'une fonction appelée par Tkinter (et non du programme) ? */
function isWindowError(stderr: string): boolean {
  const first = parsePythonError(stderr)?.frames[0]
  return first !== undefined && first.name === '__call__' && TKINTER_FILE.test(first.file)
}

/**
 * Dernière erreur **complète** survenue dans une fonction appelée par une fenêtre, à partir de son
 * en-tête ; null s'il n'y en a pas. Tkinter l'affiche et continue : le programme ne s'arrête pas.
 * Le texte arrive par morceaux : une dernière ligne sans retour à la ligne n'est pas encore sûre.
 */
export function lastWindowError(stderr: string): string | null {
  const complete = stderr.slice(0, stderr.lastIndexOf('\n') + 1)
  let end = complete.length
  while (end > 0) {
    const start = complete.lastIndexOf(WINDOW_ERROR_HEADER, end - 1)
    if (start === -1) return null
    const text = complete.slice(start, end)
    if (isWindowError(text)) return text
    end = start
  }
  return null
}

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
    code,
    inWindow: isWindowError(stderr)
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
