// Exécution pas à pas : ce que l'interface en montre. Fonctions pures, sans dépendance Node ni DOM.

import type { StepPause } from './stepper'

/** Raccourci : Pas à pas, puis Ligne suivante. */
export const STEP_SHORTCUT = 'F10'

/**
 * Où en est l'exécution pas à pas :
 * - `preparation` : le programme n'a pas encore atteint sa première ligne ;
 * - `pause` : il attend « Ligne suivante » ou « Continuer » ;
 * - `ligne` : la ligne s'exécute (elle peut attendre une réponse à `input()`) ;
 * - `continue` : il va jusqu'au prochain point d'arrêt, ou jusqu'au bout.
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

/** Nombre de points d'arrêt accepté : bien plus qu'un élève n'en posera. */
export const MAX_BREAKPOINTS = 500

/** Un point d'arrêt n'a de sens que sur une ligne qui s'exécute : ni vide, ni un simple commentaire. */
export function canHoldBreakpoint(lineText: string): boolean {
  return /^\s*[^\s#]/.test(lineText)
}

/** Vérifie une liste de lignes reçue de l'interface ; null si elle est invalide. */
export function parseBreakpoints(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length > MAX_BREAKPOINTS) return null
  return value.every((line) => Number.isInteger(line) && line > 0) ? (value as number[]) : null
}

/** Une ligne qui appelle `mainloop()` : le programme y attend tant que sa fenêtre est ouverte. */
const MAINLOOP = /^[^#]*\bmainloop\s*\(/

/**
 * Ce que l'élève peut lire dans la console pendant le pas à pas ; null s'il n'y a rien à dire.
 * `code` : le programme lancé, pour savoir s'il attend que l'élève utilise sa fenêtre.
 */
export function stepMessage(step: StepState | null, code: string = ''): string | null {
  switch (step?.phase) {
    case 'preparation':
      return 'Préparation du pas à pas… La première fois, cela peut prendre une minute.'
    case 'pause':
      return step.pause && `En pause devant la ligne ${step.pause.line}.`
    case 'ligne': {
      const lines = code.split(/\r?\n/)
      if (MAINLOOP.test(lines[(step.pause?.line ?? 0) - 1] ?? '')) {
        return 'Ta fenêtre est ouverte : utilise-la pour continuer, ou ferme-la.'
      }
      // À la fin d'une fonction appelée par la fenêtre, le programme attend de nouveau celle-ci.
      if (step.pause?.scopes[0]?.functionName && lines.some((line) => MAINLOOP.test(line))) {
        return 'La ligne s’exécute… Si ta fenêtre est ouverte, utilise-la pour continuer.'
      }
      return 'La ligne s’exécute… Si le programme pose une question, réponds ci-dessous.'
    }
    default:
      return null
  }
}
