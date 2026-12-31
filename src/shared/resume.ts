// Règles de reprise « là où l'élève s'était arrêté » (étape 7C). Pures : testées sans interface.

import { DEFAULT_MODE, showsLessonPanel, type AppMode } from './mode'

/**
 * Mode affiché : le choix fait pendant cette session, sinon le dernier mode enregistré, sinon
 * le mode par défaut.
 */
export function resolveMode(choice: AppMode | null, saved: AppMode | null): AppMode {
  return choice ?? saved ?? DEFAULT_MODE
}

export interface ResumeInput {
  /** La progression enregistrée a été lue. */
  progressLoaded: boolean
  /** Identifiants des leçons disponibles (`null` : liste pas encore lue). */
  lessonIds: readonly string[] | null
  lastLessonId: string | null
  mode: AppMode
  /** L'élève a déjà commencé quelque chose (leçon ouverte, texte tapé, fichier ouvert...). */
  alreadyStarted: boolean
}

/**
 * Leçon à rouvrir au lancement, ou `null`. On ne reprend qu'en mode Apprendre : en Créer, le
 * document n'est pas une leçon et PyLand ne restaure pas les documents. Une leçon qui n'existe
 * plus ne produit rien (la liste s'affiche, sans message d'erreur).
 */
export function lessonToResume(input: ResumeInput): string | null {
  if (!input.progressLoaded || input.lessonIds === null || input.alreadyStarted) return null
  if (!showsLessonPanel(input.mode) || input.lastLessonId === null) return null
  return input.lessonIds.includes(input.lastLessonId) ? input.lastLessonId : null
}

/** Quoi faire du brouillon quand le code change : le supprimer s'il est revenu au code de départ. */
export function draftAction(code: string, startCode: string): 'save' | 'clear' {
  return code === startCode ? 'clear' : 'save'
}

/**
 * Le bouton « Recommencer » est utile seulement si le document est celui de la leçon et que le
 * code n'est pas déjà le code de départ. Si la leçon fournit des fichiers, il reste toujours utile :
 * l'élève a pu en abîmer un sans changer son code.
 */
export function canRestart(
  code: string,
  startCode: string,
  isLessonDocument: boolean,
  hasProvidedFiles = false
): boolean {
  return isLessonDocument && (code !== startCode || hasProvidedFiles)
}
