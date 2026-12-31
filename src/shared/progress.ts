// Types de la progression de l'élève (enregistrée dans une base SQLite locale, étape 7B).
//
// Le renderer ne reçoit qu'une vue d'ensemble en lecture (`ProgressSnapshot`). Il ne peut rien
// écrire lui-même : les leçons réussies, les indices ouverts et la solution vue sont notés par le
// processus principal, au moment où ils ont lieu (vérification réussie, indice ou solution envoyé).
// Seuls le mode (Apprendre / Créer) et le brouillon du code d'une leçon sont écrits à la demande de
// l'interface (étape 7C).

import type { BadgeId } from './badges'
import type { AppMode } from './mode'

/** Taille maximale du brouillon d'une leçon (en caractères) ; au-delà, il n'est pas enregistré. */
export const MAX_DRAFT_LENGTH = 200_000

/** Aide ouverte pour une étape d'un projet guidé. */
export interface StageHelp {
  hintsUsed: number
  solutionViewed: boolean
}

/** Ce que PyLand sait d'une leçon pour cet élève. */
export interface LessonProgress {
  /** La leçon a été réussie (une leçon réussie le reste). */
  validated: boolean
  /** Plus grand numéro d'indice ouvert (0 : aucun). */
  hintsUsed: number
  /** La solution a été affichée. */
  solutionViewed: boolean
  /** Vérifications ratées avant la réussite (absent : aucune). */
  failedChecks?: number
  /** Projet guidé : nombre d'étapes réussies (absent : aucune). */
  stagesPassed?: number
  /** Projet guidé : aide ouverte, par numéro d'étape (absent : aucune). */
  stageHelp?: Record<number, StageHelp>
}

export interface ProgressSnapshot {
  /** Les leçons dont PyLand garde une trace, par identifiant. Les autres : rien de noté. */
  lessons: Record<string, LessonProgress>
  /** Dernière leçon ouverte par l'élève (`null` : aucune). */
  lastLessonId: string | null
  /** Dernier mode choisi par l'élève (`null` : jamais choisi). */
  mode: AppMode | null
  /** Jours où une vérification a réussi (« 2026-12-31 »), du plus ancien au plus récent. */
  learningDays: string[]
  /** Badges obtenus. */
  badges: BadgeId[]
  /**
   * Message à montrer à l'élève quand la progression n'est pas (ou plus) enregistrée
   * normalement : fichier abîmé, version plus récente, disque inaccessible... `null` : tout va bien.
   */
  warning: string | null
}

/** Progression vide : rien n'a été fait. */
export const NO_LESSON_PROGRESS: LessonProgress = {
  validated: false,
  hintsUsed: 0,
  solutionViewed: false
}

/** Aucune aide ouverte pour cette étape. */
export const NO_STAGE_HELP: StageHelp = { hintsUsed: 0, solutionViewed: false }
