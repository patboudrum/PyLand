// Les deux modes de PyLand (fonctions pures, sans dépendance).
//
// Apprendre : le panneau de leçon est ouvert. Créer : l'éditeur et la console, sans panneau.
// Changer de mode ne touche jamais au document ni à la leçon en cours.

export type AppMode = 'apprendre' | 'creer'

/** Mode au démarrage : PyLand s'adresse d'abord à des débutants. */
export const DEFAULT_MODE: AppMode = 'apprendre'

/** Ordre d'affichage du sélecteur. */
export const MODES: readonly AppMode[] = ['apprendre', 'creer']

export const MODE_LABELS: Record<AppMode, string> = {
  apprendre: 'Apprendre',
  creer: 'Créer'
}

/** Le panneau de leçon n'est visible qu'en mode Apprendre. */
export function showsLessonPanel(mode: AppMode): boolean {
  return mode === 'apprendre'
}
