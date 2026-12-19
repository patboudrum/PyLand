// Types partagés pour la vérification d'une leçon (bouton Vérifier).
//
// 5B : résultat « brut » de pytest, test par test. L'association avec les critères de la leçon
// (cochés / non cochés) vient en 5C.

export type RawTestOutcome = 'passed' | 'failed' | 'error' | 'skipped'

export interface RawTestResult {
  /** Nom de la fonction de test dans `tests.py` (« test_affiche_bonjour »). */
  name: string
  outcome: RawTestOutcome
  /** Raison de l'échec, telle que la donne pytest (vide si le test a réussi). */
  message?: string
}

/** Ce qui s'est passé quand pytest a été lancé sur le code de l'élève. */
export type RawVerification =
  /** pytest est allé au bout (tous les tests sont réussis, ou certains ont échoué). */
  | { status: 'termine'; tests: RawTestResult[] }
  /** La vérification a dépassé sa limite de temps globale ; `tests` = ceux qui avaient fini. */
  | { status: 'delai'; tests: RawTestResult[] }
  /** L'élève (ou la fermeture de PyLand) a annulé la vérification. */
  | { status: 'annule'; tests: RawTestResult[] }
  /** `tests.py` lui-même est cassé (erreur de syntaxe, import impossible...) : problème de leçon, pas de l'élève. */
  | { status: 'erreur-de-lecon'; message: string }
  /** pytest n'a pas pu fonctionner (plantage, installation abîmée...). */
  | { status: 'erreur'; message: string; detail?: string }

/** Réponse du canal `lessons:verify`. */
export type VerifyStartResult =
  | { ok: true; result: RawVerification }
  | {
      ok: false
      reason: 'deja-en-cours' | 'python-absent' | 'environnement' | 'lecon' | 'erreur'
      message: string
      detail?: string
    }
