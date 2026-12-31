import { useCallback, useEffect, useRef, useState } from 'react'
import type { BadgeId } from '../../../shared/badges'
import type { VerifyFailure } from '../../../shared/verifyDisplay'
import type { LessonVerification } from '../../../shared/verify'

/** Au bout de ce délai, on explique que la première vérification prépare l'environnement. */
const SLOW_AFTER_MS = 3000

export interface VerificationApi {
  running: boolean
  /** Vrai quand la vérification dure : la première fois, PyLand prépare son environnement (≈ 10 s). */
  slow: boolean
  /** Résultat de la dernière vérification de la leçon en cours. */
  result: LessonVerification | null
  /** Échec de la demande elle-même (environnement impossible à préparer...). */
  failure: VerifyFailure | null
  /** Badges gagnés grâce à la dernière vérification. */
  newBadges: readonly BadgeId[]
  verify: (code: string) => Promise<void>
  cancel: () => void
}

interface Stored {
  /** Leçon à laquelle appartient cet état : s'il ne s'agit plus de la leçon en cours, il est ignoré. */
  lessonId: string | null
  running: boolean
  slow: boolean
  result: LessonVerification | null
  failure: VerifyFailure | null
  newBadges: readonly BadgeId[]
}

const empty = (lessonId: string | null): Stored => ({
  lessonId,
  running: false,
  slow: false,
  result: null,
  failure: null,
  newBadges: []
})

/**
 * « Vérifier » pour la leçon en cours. Le résultat appartient à une leçon : en ouvrir une autre
 * l'efface (et annule une vérification en cours). Le résultat précédent reste affiché pendant une
 * nouvelle vérification, pour éviter que les coches clignotent.
 */
export function useVerification(
  lessonId: string | null,
  /** Appelé après chaque vérification terminée : la progression a pu changer. */
  onVerified?: (lessonId: string) => void
): VerificationApi {
  const [stored, setStored] = useState<Stored>(() => empty(lessonId))
  // Autre leçon : on repart de zéro tout de suite (ajustement pendant l'affichage, comme le conseille React).
  if (stored.lessonId !== lessonId) setStored(empty(lessonId))
  const state = stored.lessonId === lessonId ? stored : empty(lessonId)

  const lessonRef = useRef(lessonId)
  const onVerifiedRef = useRef(onVerified)
  /** Change à chaque vérification et à chaque changement de leçon : écarte les réponses périmées. */
  const generation = useRef(0)
  /** Vrai tant que le processus principal n'a pas répondu (même si la réponse est devenue inutile). */
  const pending = useRef(false)

  useEffect(() => {
    lessonRef.current = lessonId
    generation.current++
    if (pending.current) void window.api.cancelVerification()
  }, [lessonId])

  // Rappel à part : changer de rappel ne doit jamais annuler une vérification.
  useEffect(() => {
    onVerifiedRef.current = onVerified
  }, [onVerified])

  const verify = useCallback(async (code: string): Promise<void> => {
    const id = lessonRef.current
    if (id === null || pending.current) return
    pending.current = true
    const mine = ++generation.current
    setStored((s) => ({
      ...(s.lessonId === id ? s : empty(id)),
      running: true,
      slow: false,
      failure: null
    }))
    const timer = setTimeout(() => {
      if (generation.current === mine)
        setStored((s) => (s.lessonId === id ? { ...s, slow: true } : s))
    }, SLOW_AFTER_MS)

    let outcome: { result: LessonVerification | null; failure: VerifyFailure | null }
    let newBadges: readonly BadgeId[] = []
    try {
      const response = await window.api.verifyLesson(id, code)
      if (response.ok) newBadges = response.newBadges ?? []
      outcome = response.ok
        ? { result: response.result, failure: null }
        : { result: null, failure: response }
    } catch (e) {
      outcome = {
        result: null,
        failure: { ok: false, reason: 'erreur', message: `La vérification a échoué : ${String(e)}` }
      }
    } finally {
      clearTimeout(timer)
      pending.current = false
    }
    // Une réussite est réelle même si l'élève a changé de leçon à cet instant : on la signale d'abord.
    // Un échec aussi : une étape déjà réussie d'un projet compte pour le jour d'apprentissage.
    const status = outcome.result?.status
    if (status === 'reussie' || status === 'echec') onVerifiedRef.current?.(id)
    if (generation.current !== mine) return // l'élève a changé de leçon entre-temps
    setStored((s) => ({
      lessonId: id,
      running: false,
      slow: false,
      // En cas d'échec de la demande, on garde le résultat précédent.
      result: outcome.result ?? s.result,
      failure: outcome.failure,
      newBadges
    }))
  }, [])

  const cancel = useCallback((): void => {
    void window.api.cancelVerification()
  }, [])

  return {
    running: state.running,
    slow: state.slow,
    result: state.result,
    failure: state.failure,
    newBadges: state.newBadges,
    verify,
    cancel
  }
}
