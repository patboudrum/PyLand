import { useCallback, useRef, useState } from 'react'

export interface HelpApi {
  /** Textes des indices déjà ouverts pour la leçon en cours, dans l'ordre. */
  hints: string[]
  /** Solution affichée pour la leçon en cours (`null` : pas demandée). */
  solution: string | null
  /** Une demande est en cours. */
  loading: boolean
  /** Message d'échec de la dernière demande (leçon introuvable...). */
  error: string | null
  /** Ouvre le prochain indice. */
  askHint: () => Promise<void>
  /** Affiche la solution (la confirmation est demandée par l'interface avant). */
  askSolution: () => Promise<void>
}

interface LessonHelp {
  hints: string[]
  solution: string | null
}

const NONE: LessonHelp = { hints: [], solution: null }

/**
 * Indices et solution de la leçon en cours. Les textes sont demandés au processus principal un à
 * un, à la demande de l'élève (ils ne partent jamais avec la leçon). Ce qui a été ouvert est gardé
 * **pour la session**, leçon par leçon : revenir sur une leçon retrouve ses indices. L'enregistrement
 * durable (SQLite) viendra à l'étape 7B.
 */
export function useHelp(lessonId: string | null, hintCount: number): HelpApi {
  const [byLesson, setByLesson] = useState<Record<string, LessonHelp>>({})
  const [loading, setLoading] = useState(false)
  const [failure, setFailure] = useState<{ lessonId: string; message: string } | null>(null)
  /** Vrai tant qu'une demande n'a pas reçu sa réponse : un double clic ne demande pas deux indices. */
  const pending = useRef(false)
  const current = (lessonId !== null ? byLesson[lessonId] : undefined) ?? NONE

  const askHint = useCallback(async (): Promise<void> => {
    if (lessonId === null || pending.current) return
    const next = (byLesson[lessonId]?.hints.length ?? 0) + 1
    if (next > hintCount) return
    pending.current = true
    setLoading(true)
    setFailure(null)
    try {
      const response = await window.api.getHint(lessonId, next)
      if (response.ok) {
        // La réponse est rangée sous la leçon qui l'a demandée, même si l'élève en a changé depuis.
        setByLesson((all) => {
          const previous = all[lessonId] ?? NONE
          if (previous.hints.length !== next - 1) return all
          return { ...all, [lessonId]: { ...previous, hints: [...previous.hints, response.text] } }
        })
      } else {
        setFailure({ lessonId, message: response.message })
      }
    } catch (e) {
      setFailure({ lessonId, message: `Impossible de lire l’indice : ${String(e)}` })
    } finally {
      pending.current = false
      setLoading(false)
    }
  }, [lessonId, byLesson, hintCount])

  const askSolution = useCallback(async (): Promise<void> => {
    if (lessonId === null || pending.current) return
    // Même règle que l'interface : jamais avant que tous les indices soient ouverts.
    if ((byLesson[lessonId]?.hints.length ?? 0) < hintCount) return
    pending.current = true
    setLoading(true)
    setFailure(null)
    try {
      const response = await window.api.getSolution(lessonId)
      if (response.ok) {
        setByLesson((all) => ({
          ...all,
          [lessonId]: { ...(all[lessonId] ?? NONE), solution: response.code }
        }))
      } else setFailure({ lessonId, message: response.message })
    } catch (e) {
      setFailure({ lessonId, message: `Impossible de lire la solution : ${String(e)}` })
    } finally {
      pending.current = false
      setLoading(false)
    }
  }, [lessonId, byLesson, hintCount])

  return {
    hints: current.hints,
    solution: current.solution,
    loading,
    error: failure !== null && failure.lessonId === lessonId ? failure.message : null,
    askHint,
    askSolution
  }
}
