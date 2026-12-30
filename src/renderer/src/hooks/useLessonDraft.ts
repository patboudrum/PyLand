import { useCallback, useEffect, useRef } from 'react'
import { draftAction } from '../../../shared/resume'

/** Pause de frappe avant d'enregistrer le brouillon. */
const DEBOUNCE_MS = 600

/** La leçon dont l'éditeur contient actuellement le travail de l'élève. */
export interface DraftTarget {
  lessonId: string
  /** Code de départ de la leçon : y revenir supprime le brouillon. */
  startCode: string
  /** Identifie le document de la leçon (`lessonId` + numéro de document) : un autre document = une autre cible. */
  key: string
}

/**
 * Enregistre le code de l'élève comme **brouillon** de sa leçon (étape 7C), après une courte pause
 * de frappe, pour qu'il le retrouve au prochain lancement.
 *
 * - `target` est `null` quand l'éditeur ne contient pas le travail d'une leçon (après « Nouveau »
 *   ou « Ouvrir ») : rien n'est alors enregistré.
 * - Ce qui est en attente est envoyé tout de suite quand la cible change (autre leçon, autre
 *   document) et à la fermeture de la page, pour ne rien perdre.
 * - Un code revenu au code de départ supprime le brouillon ; le code déjà connu (restauré ou de
 *   départ) n'est jamais réécrit.
 * - Un échec d'enregistrement est silencieux : le brouillon est un filet de sécurité, il ne doit
 *   jamais gêner l'élève.
 *
 * Renvoie une fonction qui abandonne ce qui attend d'être envoyé (réinitialisation de la
 * progression : un brouillon en attente ne doit pas réapparaître après l'effacement).
 */
export function useLessonDraft(target: DraftTarget | null, code: string): () => void {
  const latestCode = useRef(code)
  /** Code déjà enregistré (ou de départ / restauré) pour la cible actuelle. */
  const known = useRef<string | null>(null)
  const pending = useRef<{ lessonId: string; startCode: string; code: string } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    latestCode.current = code
  })

  /** Envoie tout de suite ce qui est en attente. */
  const flush = useCallback((): void => {
    if (timer.current !== null) {
      clearTimeout(timer.current)
      timer.current = null
    }
    const waiting = pending.current
    pending.current = null
    if (waiting === null) return
    known.current = waiting.code
    const send =
      draftAction(waiting.code, waiting.startCode) === 'clear'
        ? window.api.clearDraft(waiting.lessonId)
        : window.api.saveDraft(waiting.lessonId, waiting.code)
    void send.catch(() => undefined)
  }, [])

  const key = target?.key ?? null
  const lessonId = target?.lessonId ?? null
  const startCode = target?.startCode ?? ''

  // Nouvelle cible : le code affiché est son point de départ. Au départ de l'ancienne, on envoie
  // ce qui attendait (la fonction de nettoyage s'exécute avant tout nouveau passage).
  useEffect(() => {
    known.current = latestCode.current
    return flush
  }, [key, flush])

  useEffect(() => {
    if (lessonId === null) return
    if (code === known.current) {
      // Revenu à ce qui est déjà enregistré : rien à envoyer.
      if (timer.current !== null) clearTimeout(timer.current)
      timer.current = null
      pending.current = null
      return
    }
    pending.current = { lessonId, startCode, code }
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = setTimeout(flush, DEBOUNCE_MS)
  }, [code, lessonId, startCode, flush])

  const discard = useCallback((): void => {
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = null
    pending.current = null
  }, [])

  // Fermeture ou rechargement de la fenêtre.
  useEffect(() => {
    window.addEventListener('beforeunload', flush)
    return () => window.removeEventListener('beforeunload', flush)
  }, [flush])

  return discard
}
