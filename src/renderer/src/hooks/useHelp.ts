import { useCallback, useEffect, useRef, useState } from 'react'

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
  /** Oublie tout ce qui a été ouvert (réinitialisation de la progression). */
  reset: () => void
}

/** Ce que la progression enregistrée sait de l'aide d'une leçon (`null` : pas encore lue). */
export interface SavedHelp {
  hintsUsed: number
  solutionViewed: boolean
}

interface LessonHelp {
  hints: string[]
  solution: string | null
}

const NONE: LessonHelp = { hints: [], solution: null }

/**
 * Indices et solution de la leçon en cours. Les textes sont demandés au processus principal un à
 * un, à la demande de l'élève (ils ne partent jamais avec la leçon). Ce qui a été ouvert est gardé
 * leçon par leçon. Le processus principal note les indices ouverts et la solution vue dans la
 * progression enregistrée ; quand une leçon s'ouvre pour la première fois dans cette session, on
 * **redemande** les textes déjà ouverts (`saved`), pour que l'élève retrouve son aide d'un
 * lancement à l'autre.
 */
export function useHelp(
  lessonId: string | null,
  hintCount: number,
  saved: SavedHelp | null
): HelpApi {
  const [byLesson, setByLesson] = useState<Record<string, LessonHelp>>({})
  const [loading, setLoading] = useState(false)
  const [failure, setFailure] = useState<{ lessonId: string; message: string } | null>(null)
  /** Vrai tant qu'une demande n'a pas reçu sa réponse : un double clic ne demande pas deux indices. */
  const pending = useRef(false)
  /** Leçons dont l'aide enregistrée a déjà été rechargée (une seule fois par session). */
  const restored = useRef(new Set<string>())
  const savedHints = saved?.hintsUsed ?? 0
  const savedSolution = saved?.solutionViewed ?? false
  const savedKnown = saved !== null
  const current = (lessonId !== null ? byLesson[lessonId] : undefined) ?? NONE

  useEffect(() => {
    if (lessonId === null || !savedKnown || restored.current.has(lessonId)) return
    restored.current.add(lessonId)
    const count = Math.min(savedHints, hintCount)
    if (count === 0 && !savedSolution) return
    const id = lessonId
    void (async () => {
      pending.current = true
      setLoading(true)
      try {
        const hints: string[] = []
        for (let n = 1; n <= count; n++) {
          const response = await window.api.getHint(id, n)
          if (!response.ok) break // leçon modifiée depuis : on montre ce qui existe encore
          hints.push(response.text)
        }
        let solution: string | null = null
        if (savedSolution) {
          const response = await window.api.getSolution(id)
          if (response.ok) solution = response.code
        }
        setByLesson((all) => {
          const existing = all[id]
          // L'élève a déjà demandé quelque chose pendant ce temps : on ne l'écrase pas.
          if (existing && (existing.hints.length > 0 || existing.solution !== null)) return all
          return { ...all, [id]: { hints, solution } }
        })
      } catch {
        // pas de message : l'élève peut simplement redemander les indices
      } finally {
        pending.current = false
        setLoading(false)
      }
    })()
  }, [lessonId, savedKnown, savedHints, savedSolution, hintCount])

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

  const reset = useCallback((): void => {
    restored.current.clear()
    setByLesson({})
    setFailure(null)
  }, [])

  return {
    hints: current.hints,
    solution: current.solution,
    loading,
    error: failure !== null && failure.lessonId === lessonId ? failure.message : null,
    askHint,
    askSolution,
    reset
  }
}
