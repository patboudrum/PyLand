// Exécution pas à pas : ce que l'on sait du programme quand il est en pause.

export interface StepVariable {
  name: string
  /** Valeur écrite comme en Python : `'Léa'`, `[1, 2]`. Raccourcie si elle est très longue. */
  value: string
  /** Type Python : `int`, `str`, `list`... */
  type: string
  /** Contenu d'un objet créé avec une classe de l'élève : `nom`, `age`... Absent pour le reste. */
  attributes?: StepVariable[]
}

export interface StepScope {
  /** Nom de la fonction, ou null pour le programme lui-même (hors de toute fonction). */
  functionName: string | null
  /** null si les variables n'ont pas pu être lues. */
  variables: StepVariable[] | null
}

export interface StepPause {
  /** Ligne qui va s'exécuter (à partir de 1). */
  line: number
  /** L'endroit où l'on est d'abord ; dans une fonction, le programme vient ensuite. */
  scopes: StepScope[]
}

/** Pause telle que l'interface la reçoit. */
export interface StepPauseEvent extends StepPause {
  runId: string
}
