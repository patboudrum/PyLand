import { useCallback, useEffect, useRef, useState } from 'react'
import { appendOutput, type OutputChunk } from '../../../shared/output'
import type { RunExitEvent, RunStartResult } from '../../../shared/run'
import { appendErrorText, buildRunError, type RunError } from '../../../shared/runError'

export type { OutputChunk }

export interface RunState {
  running: boolean
  output: OutputChunk[]
  /** Vrai si le début de la sortie a été supprimé parce qu'elle était trop volumineuse. */
  truncated: boolean
  exit: Omit<RunExitEvent, 'runId'> | null
  /** Message si le lancement lui-même a échoué (Python absent, déjà en cours...). */
  startError: string | null
  /** Explication de l'erreur qui a arrêté le programme (arrive juste après la fin du programme). */
  error: RunError | null
}

const INITIAL: RunState = {
  running: false,
  output: [],
  truncated: false,
  exit: null,
  startError: null,
  error: null
}

function addOutput(state: RunState, chunk: OutputChunk): RunState {
  const { chunks, truncated } = appendOutput(state.output, chunk)
  return { ...state, output: chunks, truncated: state.truncated || truncated }
}

/** Lance du code Python et suit sa sortie en direct. */
export function useRun(): {
  state: RunState
  /**
   * Lance le programme. `lessonId` : la leçon que l'élève est en train de faire (null en mode Créer),
   * pour que l'explication d'une erreur propose la bonne leçon à revoir. `folderLessonId` : la leçon
   * dont le dossier sert au programme (voir `lessonFolderToUse`).
   * Renvoie le résultat du lancement (null si l'appel a échoué).
   */
  run: (
    code: string,
    lessonId: string | null,
    folderLessonId: string | null
  ) => Promise<RunStartResult | null>
  stop: () => void
  sendInput: (text: string) => void
  clear: () => void
} {
  const [state, setState] = useState<RunState>(INITIAL)
  // Ce que l'explication de l'erreur demande, en dehors de l'état affiché :
  // le texte d'erreur du programme en cours, son code, et un numéro qui change quand on repart de zéro
  // (nouveau lancement, Effacer), pour écarter une explication qui arriverait trop tard.
  const errorText = useRef('')
  const lastCode = useRef('')
  const lastLessonId = useRef<string | null>(null)
  const generation = useRef(0)

  useEffect(() => {
    const offOutput = window.api.onRunOutput(({ stream, text }) => {
      if (stream === 'stderr') errorText.current = appendErrorText(errorText.current, text)
      setState((s) => addOutput(s, { stream, text }))
    })
    const offExit = window.api.onRunExit(({ exitCode, signal, error, stopped, programName }) => {
      setState((s) => ({ ...s, running: false, exit: { exitCode, signal, error, stopped } }))
      // Un programme arrêté par l'élève, ou qui n'a pas pu démarrer, n'a pas d'erreur à expliquer.
      if (stopped || error || exitCode === 0 || errorText.current === '') return
      const stderr = errorText.current
      const code = lastCode.current
      const lessonId = lastLessonId.current
      const mine = generation.current
      window.api
        .explainError(stderr, lessonId)
        .then((result) => {
          if (mine !== generation.current) return
          const runError = buildRunError(stderr, programName ?? '', code, result)
          if (runError) setState((s) => ({ ...s, error: runError }))
        })
        .catch(() => undefined) // pas d'explication : la console garde le message de Python
    })
    return () => {
      offOutput()
      offExit()
    }
  }, [])

  const run = useCallback(
    async (
      code: string,
      lessonId: string | null,
      folderLessonId: string | null
    ): Promise<RunStartResult | null> => {
      generation.current++
      errorText.current = ''
      lastCode.current = code
      lastLessonId.current = lessonId
      setState({ ...INITIAL, running: true })
      try {
        const result = await window.api.runCode(code, folderLessonId)
        if (!result.ok) {
          setState({
            ...INITIAL,
            startError: result.message ?? `Impossible de lancer le programme (${result.reason}).`
          })
        }
        return result
      } catch (error) {
        setState({ ...INITIAL, startError: String(error) })
        return null
      }
    },
    []
  )

  const stop = useCallback(() => {
    void window.api.stopCode()
  }, [])

  const sendInput = useCallback((text: string) => {
    setState((s) => (s.running ? addOutput(s, { stream: 'stdin', text: text + '\n' }) : s))
    void window.api.sendInput(text + '\n')
  }, [])

  const clear = useCallback(() => {
    generation.current++
    errorText.current = ''
    setState((s) =>
      s.running ? { ...s, output: [], truncated: false, exit: null, error: null } : INITIAL
    )
  }, [])

  return { state, run, stop, sendInput, clear }
}
