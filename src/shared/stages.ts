// Projets guidés : une leçon découpée en étapes vérifiées (étape 12). Fonctions pures.
//
// Tous les tests du projet sont lancés à chaque vérification. Une étape est réussie quand ses
// critères **et ceux des étapes précédentes** le sont : le programme grandit sans rien perdre.
// Les étapes se comptent à partir de 1 ; une étape réussie le reste.

import type { LessonStage } from './lessons'
import type { LessonProgress } from './progress'
import type { CriterionResult, LessonVerification } from './verify'
import {
  describeOutcome,
  viewCriteria,
  type CriterionView,
  type VerifyBanner,
  type VerifyFailure
} from './verifyDisplay'

/** Nombre d'étapes réussies d'affilée depuis la première. `sizes` : critères de chaque étape. */
export function countPassedStages(
  sizes: readonly number[],
  criteria: readonly CriterionResult[]
): number {
  let end = 0
  for (const [index, size] of sizes.entries()) {
    const own = criteria.slice(end, end + size)
    if (own.length < size || own.some((c) => c.state !== 'reussi')) return index
    end += size
  }
  return sizes.length
}

/**
 * Étapes déjà réussies. La dernière vérification compte aussi : elle est connue un instant avant que
 * la progression soit relue.
 */
export function passedStages(
  stages: readonly LessonStage[],
  progress: LessonProgress | undefined,
  verification: LessonVerification | null
): number {
  if (progress?.validated || verification?.status === 'reussie') return stages.length
  const justPassed = verification?.status === 'echec' ? (verification.stagePassed ?? 0) : 0
  return Math.min(stages.length, Math.max(progress?.stagesPassed ?? 0, justPassed))
}

/** Étape sur laquelle l'élève travaille ; la dernière quand tout est réussi. */
export function currentStage(stages: readonly LessonStage[], passed: number): number {
  return Math.min(passed + 1, stages.length)
}

export interface StageView {
  number: number
  title: string
  text: string
  /** `a-revoir` : étape déjà réussie, mais que le programme ne réussit plus. */
  state: 'reussie' | 'a-revoir' | 'en-cours' | 'verrouillee'
  criteria: CriterionView[]
}

/** Les étapes d'un projet, avec leurs critères tels qu'il faut les montrer. */
export function viewStages(
  stages: readonly LessonStage[],
  criteria: { text: string }[],
  passed: number,
  verification: LessonVerification | null
): StageView[] {
  const current = currentStage(stages, passed)
  const all = viewCriteria(criteria, verification)
  // L'étape qui vient de s'ouvrir a déjà été testée, mais l'élève ne l'a pas encore lue : ne pas
  // l'accueillir avec des croix rouges.
  const justPassed = verification?.status === 'echec' ? (verification.stagePassed ?? 0) : 0
  let start = 0
  return stages.map((stage, index) => {
    const number = index + 1
    let own = all.slice(start, start + stage.criteriaCount)
    start += stage.criteriaCount
    const base = { number, title: stage.title, text: stage.text }
    if (number > current) return { ...base, state: 'verrouillee', criteria: [] }
    if (number > passed) {
      if (justPassed > 0) own = own.map((c) => ({ text: c.text, state: 'inconnu' }))
      return { ...base, state: 'en-cours', criteria: own }
    }
    if (own.some((c) => c.state === 'echoue')) return { ...base, state: 'a-revoir', criteria: own }
    return {
      ...base,
      state: 'reussie',
      criteria: own.map((c) => ({ text: c.text, state: 'reussi' }))
    }
  })
}

/** Message d'ensemble après « Vérifier », pour un projet. Ne parle que des étapes déjà ouvertes. */
export function describeStageOutcome(
  views: readonly StageView[],
  verification: LessonVerification | null,
  failure: VerifyFailure | null
): VerifyBanner | null {
  if (failure || verification === null) return describeOutcome(verification, failure)
  if (verification.status === 'reussie') {
    return { tone: 'success', text: 'Bravo, le projet est terminé !' }
  }
  if (verification.status !== 'echec') return describeOutcome(verification, null)
  if (verification.stagePassed) {
    const next = views[verification.stagePassed]
    return {
      tone: 'success',
      text:
        `Étape ${verification.stagePassed} réussie !` +
        (next ? ` Voici l’étape ${next.number} : ${next.title}.` : '')
    }
  }
  const broken = views.find((v) => v.state === 'a-revoir')
  if (broken) {
    return {
      tone: 'warning',
      text: `L’étape ${broken.number} marchait, mais plus maintenant. Regarde ses critères : qu’as-tu changé ?`
    }
  }
  const open = views.find((v) => v.state === 'en-cours')
  const left = open?.criteria.filter((c) => c.state !== 'reussi').length ?? 0
  if (!open || left === 0) return describeOutcome(verification, null)
  return {
    tone: 'warning',
    text: `Étape ${open.number} : il reste ${left} ${left > 1 ? 'critères' : 'critère'} à réussir.`
  }
}
