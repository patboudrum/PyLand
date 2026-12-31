// Exécution pas à pas : ce que l'interface en montre. Fonctions pures, sans dépendance Node ni DOM.

import type { StepPause } from './stepper'

/** Raccourci : Pas à pas, puis Ligne suivante. */
export const STEP_SHORTCUT = 'F10'

/**
 * Où en est l'exécution pas à pas :
 * - `preparation` : le programme n'a pas encore atteint sa première ligne ;
 * - `pause` : il attend « Ligne suivante » ou « Continuer » ;
 * - `ligne` : la ligne s'exécute (elle peut attendre une réponse à `input()`) ;
 * - `continue` : il va jusqu'au bout, sans autre pause.
 */
export type StepPhase = 'preparation' | 'pause' | 'ligne' | 'continue'

export interface StepState {
  phase: StepPhase
  /** Dernière pause : sa ligne reste surlignée pendant qu'elle s'exécute. */
  pause: StepPause | null
  /** Pause d'avant : sert à montrer quelles variables viennent de changer. */
  previous: StepPause | null
}

export const STEP_START: StepState = { phase: 'preparation', pause: null, previous: null }

/**
 * Ligne à surligner dans l'éditeur : seulement s'il montre toujours le programme lancé. Pendant
 * « Continuer », plus aucune : on ne sait pas où en est le programme.
 */
export function stepLineToShow(
  step: StepState | null,
  runDocumentId: number | null,
  documentId: number
): number | null {
  return step !== null && runDocumentId === documentId ? (step.pause?.line ?? null) : null
}

/** Ce que l'élève peut lire dans la console pendant le pas à pas ; null s'il n'y a rien à dire. */
export function stepMessage(step: StepState | null): string | null {
  switch (step?.phase) {
    case 'preparation':
      return 'Préparation du pas à pas… La première fois, cela peut prendre une minute.'
    case 'pause':
      return step.pause && `En pause devant la ligne ${step.pause.line}.`
    case 'ligne':
      return 'La ligne s’exécute… Si le programme pose une question, réponds ci-dessous.'
    default:
      return null
  }
}
