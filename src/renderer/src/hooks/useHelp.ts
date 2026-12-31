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
 *
 * `stage` : étape en cours d'un projet guidé (null pour une leçon ordinaire). Chaque étape a sa propre
 * aide, gardée à part sous la clé « leçon#étape ».
 */
export function useHelp(
  lessonId: string | null,
  stage: number | null,
  hintCount: number,
  saved: SavedHelp | null
): HelpApi {
  const key = lessonId === null || stage === null ? lessonId : `${lessonId}#${stage}`
  const [byLesson, setByLesson] = useState<Record<string, LessonHelp>>({})
  const [loading, setLoading] = useState(false)
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null)
  /** Vrai tant qu'une demande n'a pas reçu sa réponse : un double clic ne demande pas deux indices. */
  const pending = useRef(false)
  /** Leçons dont l'aide enregistrée a déjà été rechargée (une seule fois par session). */
  const restored = useRef(new Set<string>())
  const savedHints = saved?.hintsUsed ?? 0
  const savedSolution = saved?.solutionViewed ?? false
  const savedKnown = saved !== null
  const current = (key !== null ? byLesson[key] : undefined) ?? NONE

  useEffect(() => {
    if (lessonId === null || key === null || !savedKnown || restored.current.has(key)) return
    restored.current.add(key)
    const count = Math.min(savedHints, hintCount)
    if (count === 0 && !savedSolution) return
    const id = lessonId
    void (async () => {
      pending.current = true
      setLoading(true)
      try {
        const hints: string[] = []
        for (let n = 1; n <= count; n++) {
          const response = await window.api.getHint(id, n, stage)
          if (!response.ok) break // leçon modifiée depuis : on montre ce qui existe encore
          hints.push(response.text)
        }
        let solution: string | null = null
        if (savedSolution) {
          const response = await window.api.getSolution(id, stage)
          if (response.ok) solution = response.code
        }
        setByLesson((all) => {
          const existing = all[key]
          // L'élève a déjà demandé quelque chose pendant ce temps : on ne l'écrase pas.
          if (existing && (existing.hints.length > 0 || existing.solution !== null)) return all
          return { ...all, [key]: { hints, solution } }
        })
      } catch {
        // pas de message : l'élève peut simplement redemander les indices
      } finally {
        pending.current = false
        setLoading(false)
      }
    })()
  }, [lessonId, stage, key, savedKnown, savedHints, savedSolution, hintCount])

  const askHint = useCallback(async (): Promise<void> => {
    if (lessonId === null || key === null || pending.current) return
    const next = (byLesson[key]?.hints.length ?? 0) + 1
    if (next > hintCount) return
    pending.current = true
    setLoading(true)
    setFailure(null)
    try {
      const response = await window.api.getHint(lessonId, next, stage)
      if (response.ok) {
        // La réponse est rangée sous la leçon qui l'a demandée, même si l'élève en a changé depuis.
        setByLesson((all) => {
          const previous = all[key] ?? NONE
          if (previous.hints.length !== next - 1) return all
          return { ...all, [key]: { ...previous, hints: [...previous.hints, response.text] } }
        })
      } else {
        setFailure({ key, message: response.message })
      }
    } catch (e) {
      setFailure({ key, message: `Impossible de lire l’indice : ${String(e)}` })
    } finally {
      pending.current = false
      setLoading(false)
    }
  }, [lessonId, stage, key, byLesson, hintCount])

  const askSolution = useCallback(async (): Promise<void> => {
    if (lessonId === null || key === null || pending.current) return
    // Même règle que l'interface : jamais avant que tous les indices soient ouverts.
    if ((byLesson[key]?.hints.length ?? 0) < hintCount) return
    pending.current = true
    setLoading(true)
    setFailure(null)
    try {
      const response = await window.api.getSolution(lessonId, stage)
      if (response.ok) {
        setByLesson((all) => ({
          ...all,
          [key]: { ...(all[key] ?? NONE), solution: response.code }
        }))
      } else setFailure({ key, message: response.message })
    } catch (e) {
      setFailure({ key, message: `Impossible de lire la solution : ${String(e)}` })
    } finally {
      pending.current = false
      setLoading(false)
    }
  }, [lessonId, stage, key, byLesson, hintCount])

  const reset = useCallback((): void => {
    restored.current.clear()
    setByLesson({})
    setFailure(null)
  }, [])

  return {
    hints: current.hints,
    solution: current.solution,
    loading,
    error: failure !== null && failure.key === key ? failure.message : null,
    askHint,
    askSolution,
    reset
  }
}
