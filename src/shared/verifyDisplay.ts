// Règles d'affichage du résultat de « Vérifier » (fonctions pures, sans dépendance).

import type { CriterionResult, LessonVerification, VerifyStartResult } from './verify'

/** Texte neutre sous un critère échoué quand l'auteur de la leçon n'a écrit aucun message. */
export const NEUTRAL_FAILURE_TEXT = 'Pas encore.'

/** Raccourci clavier de Vérifier. */
export const VERIFY_SHORTCUT = 'F6'

/** Échec de la demande elle-même (environnement impossible à préparer, Python absent...). */
export type VerifyFailure = Extract<VerifyStartResult, { ok: false }>

export interface CriterionView {
  text: string
  /** `inconnu` : pas encore vérifié (ou résultat d'une autre version de la leçon). */
  state: 'inconnu' | CriterionResult['state']
  message?: string
}

/**
 * Un critère de la leçon avec son état après la dernière vérification. Les critères sont associés
 * par position (l'ordre de `meta.yaml`) ; si leur nombre ne correspond pas (leçon modifiée entre-temps),
 * le résultat est ignoré.
 */
export function viewCriteria(
  criteria: { text: string }[],
  verification: LessonVerification | null
): CriterionView[] {
  const results =
    verification && 'criteria' in verification && verification.criteria.length === criteria.length
      ? verification.criteria
      : null
  return criteria.map((criterion, index) => {
    const result = results?.[index]
    if (!result) return { text: criterion.text, state: 'inconnu' }
    return {
      text: criterion.text,
      state: result.state,
      ...(result.message ? { message: result.message } : {})
    }
  })
}

export type BannerTone = 'success' | 'warning' | 'error' | 'info'

export interface VerifyBanner {
  tone: BannerTone
  text: string
  /** Détail technique, replié par défaut. */
  detail?: string
}

/** Message d'ensemble sous la liste des critères. `null` : rien à dire (pas encore vérifié). */
export function describeOutcome(
  verification: LessonVerification | null,
  failure: VerifyFailure | null
): VerifyBanner | null {
  if (failure) {
    const retry = failure.reason === 'environnement' ? ' Clique sur Vérifier pour réessayer.' : ''
    return {
      tone: 'error',
      text: `${failure.message}${retry}`,
      ...(failure.detail ? { detail: failure.detail } : {})
    }
  }
  if (!verification) return null
  switch (verification.status) {
    case 'reussie':
      return { tone: 'success', text: 'Bravo, la leçon est réussie !' }
    case 'echec': {
      const left = verification.criteria.filter((c) => c.state !== 'reussi').length
      return {
        tone: 'warning',
        text: `Pas encore : il reste ${left} ${left > 1 ? 'critères' : 'critère'} à réussir.`
      }
    }
    case 'delai':
      return {
        tone: 'warning',
        text: 'La vérification a pris trop de temps et a été arrêtée. Vérifie que ton programme se termine bien (pas de boucle sans fin).'
      }
    case 'annule':
      return { tone: 'info', text: 'Vérification annulée.' }
    case 'erreur-de-lecon':
      return {
        tone: 'error',
        text: 'Cette leçon a un problème : ce n’est pas de ta faute. Prévient la personne qui l’a écrite.',
        detail: verification.message
      }
    case 'erreur':
      return {
        tone: 'error',
        text: verification.message,
        ...(verification.detail ? { detail: verification.detail } : {})
      }
  }
}
