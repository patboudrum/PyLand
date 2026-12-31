// Dossier durable d'une leçon : règles d'interface (fonctions pures).

import { showsLessonPanel, type AppMode } from './mode'

/**
 * Leçon dont le dossier sert de dossier courant au programme lancé, ou `null`.
 *
 * Le code doit être celui de la leçon : son document, ou un document sans fichier (l'élève a cliqué
 * sur Nouveau pour tout réécrire). Un fichier ouvert à part garde son propre dossier.
 */
export function lessonFolderToUse(input: {
  mode: AppMode
  lessonId: string | null
  isLessonDocument: boolean
  documentName: string | null
}): string | null {
  if (!showsLessonPanel(input.mode)) return null
  return input.isLessonDocument || input.documentName === null ? input.lessonId : null
}
