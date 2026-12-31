// Types partagés pour la vérification d'une leçon (bouton Vérifier).
//
// Deux niveaux : le résultat « brut » de pytest, test par test (`RawVerification`, interne au
// processus principal), puis le résultat par critère de la leçon (`LessonVerification`), qui est
// ce que reçoit l'interface.

import type { BadgeId } from './badges'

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

/** État d'un critère de la leçon après vérification. */
export interface CriterionResult {
  /** Texte du critère, tel qu'affiché dans le panneau de leçon (même ordre que `LessonContent.criteria`). */
  text: string
  /**
   * `reussi` : coché. `echoue` : le test a échoué. `non-execute` : le test n'a pas pu aller au bout
   * (limite de temps, annulation) : ni coché, ni marqué en échec.
   */
  state: 'reussi' | 'echoue' | 'non-execute'
  /** Pour un échec : explication destinée à l'élève, quand l'auteur de la leçon en a écrit une. */
  message?: string
}

/** Résultat de « Vérifier », critère par critère. */
export type LessonVerification =
  /** Tous les critères sont réussis : la leçon est validée. */
  | { status: 'reussie'; criteria: CriterionResult[] }
  /** La vérification est allée au bout, mais certains critères ne sont pas réussis. */
  | {
      status: 'echec'
      criteria: CriterionResult[]
      /** Projet guidé : étape (à partir de 1) réussie pour la première fois par cette vérification. */
      stagePassed?: number
    }
  /** Limite de temps globale dépassée : les critères sans résultat sont `non-execute`. */
  | { status: 'delai'; criteria: CriterionResult[] }
  | { status: 'annule'; criteria: CriterionResult[] }
  | { status: 'erreur-de-lecon'; message: string }
  | { status: 'erreur'; message: string; detail?: string }

/** Réponse du canal `lessons:verify`. */
export type VerifyStartResult =
  /** `newBadges` : badges gagnés grâce à cette vérification (absent : aucun). */
  | { ok: true; result: LessonVerification; newBadges?: BadgeId[] }
  | {
      ok: false
      reason: 'deja-en-cours' | 'python-absent' | 'environnement' | 'lecon' | 'erreur'
      message: string
      detail?: string
    }
