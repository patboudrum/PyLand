// Règles d'affichage de l'aide (indices et solution) d'une leçon. Pures : testées sans interface.
//
// Principe 5 : guider sans donner la réponse. Les indices s'ouvrent dans l'ordre, un à la fois ;
// la solution n'est proposée qu'une fois **tous** les indices ouverts, et après confirmation.

export interface HelpView {
  /** Numéro du prochain indice à proposer (1 à `hintCount`), `null` quand tous sont ouverts. */
  nextHint: number | null
  /** Le bouton « Voir la solution » est proposé : tous les indices sont ouverts, solution pas encore vue. */
  canAskSolution: boolean
  /** Il faut encore ouvrir des indices avant que la solution soit possible (à dire à l'élève). */
  solutionLocked: boolean
}

/**
 * @param opened nombre d'indices déjà ouverts
 * @param hintCount nombre d'indices de la leçon
 * @param solutionShown la solution est déjà affichée
 */
export function describeHelp(opened: number, hintCount: number, solutionShown: boolean): HelpView {
  const nextHint = opened < hintCount ? opened + 1 : null
  return {
    nextHint,
    canAskSolution: nextHint === null && hintCount > 0 && !solutionShown,
    // On ne le dit qu'une fois le premier indice ouvert : avant, le bouton d'indice suffit.
    solutionLocked: nextHint !== null && opened > 0 && !solutionShown
  }
}
