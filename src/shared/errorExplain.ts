// Types partagés pour l'explication des erreurs Python (processus principal -> interface).

/** Explication en français d'une erreur du programme de l'élève. */
export interface ErrorExplanation {
  /** Nom court du type d'erreur Python (`NameError`). */
  type: string
  /** Message de Python, tel quel (en anglais). */
  message: string
  /** Nom que Python propose (« Did you mean: 'x'? »), s'il y en a un. */
  suggestion?: string
  /** Titre court, en français. */
  title: string
  /** Explication (Markdown), propre à l'erreur : les noms du programme y sont déjà insérés. */
  explanation: string
  /** Pistes à essayer, de la plus simple à la plus fine (peut être vide). */
  hints: string[]
  /**
   * Leçon à revoir pour cette erreur, si elle existe. Choisie parmi les liens de la leçon ouverte
   * (`lecons_liees_erreurs`), puis ceux de `erreurs.yaml` ; jamais la leçon déjà ouverte.
   */
  lesson?: { id: string; title: string }
  /** Faux si PyLand n'a pas d'explication écrite pour cette erreur (texte général). */
  known: boolean
}

export type ErrorExplainResult =
  | { explained: true; explanation: ErrorExplanation }
  /** Rien à expliquer : pas d'erreur Python dans le texte, ou arrêt voulu (`KeyboardInterrupt`, `SystemExit`). */
  | { explained: false }
