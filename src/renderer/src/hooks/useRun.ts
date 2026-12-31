import { useCallback, useEffect, useRef, useState } from 'react'
import { appendOutput, type OutputChunk } from '../../../shared/output'
import type { RunExitEvent, RunStartResult } from '../../../shared/run'
import { STEP_START, type StepState } from '../../../shared/stepDisplay'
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
  /** Où en est l'exécution pas à pas ; null si le programme n'est pas exécuté ainsi. */
  step: StepState | null
}

const INITIAL: RunState = {
  running: false,
  output: [],
  truncated: false,
  exit: null,
  startError: null,
  error: null,
  step: null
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
   * dont le dossier sert au programme (voir `lessonFolderToUse`). `breakpoints` : null pour
   * une exécution normale ; sinon, pas à pas, avec ces points d'arrêt (lignes).
   * Renvoie le résultat du lancement (null si l'appel a échoué).
   */
  run: (
    code: string,
    lessonId: string | null,
    folderLessonId: string | null,
    breakpoints: number[] | null
  ) => Promise<RunStartResult | null>
  /** Pas à pas : exécute la ligne en pause. */
  step: () => void
  /** Pas à pas : exécute la ligne sans entrer dans les fonctions. */
  stepOver: () => void
  /** Pas à pas : continue jusqu'au prochain point d'arrêt, ou jusqu'au bout. */
  resume: () => void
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
    const offPause = window.api.onRunPause(({ line, scopes }) => {
      setState((s) =>
        s.step
          ? {
              ...s,
              step: {
                phase: 'pause',
                pause: { line, scopes },
                previous: s.step.pause ?? s.step.previous
              }
            }
          : s
      )
    })
    const offExit = window.api.onRunExit(({ exitCode, signal, error, stopped, programName }) => {
      setState((s) => ({
        ...s,
        running: false,
        step: null,
        exit: { exitCode, signal, error, stopped }
      }))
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
      offPause()
      offExit()
    }
  }, [])

  const run = useCallback(
    async (
      code: string,
      lessonId: string | null,
      folderLessonId: string | null,
      breakpoints: number[] | null
    ): Promise<RunStartResult | null> => {
      generation.current++
      errorText.current = ''
      lastCode.current = code
      lastLessonId.current = lessonId
      setState({ ...INITIAL, running: true, step: breakpoints ? STEP_START : null })
      try {
        const result = await (breakpoints
          ? window.api.runCodeStepByStep(code, folderLessonId, breakpoints)
          : window.api.runCode(code, folderLessonId))
        if (!result.ok && result.reason === 'annule') {
          setState({ ...INITIAL, exit: { exitCode: null, signal: null, stopped: true } })
        } else if (!result.ok) {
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

  const runLine = useCallback((send: () => Promise<boolean>) => {
    setState((s) => (s.step ? { ...s, step: { ...s.step, phase: 'ligne' } } : s))
    void send()
  }, [])
  const step = useCallback(() => runLine(window.api.stepCode), [runLine])
  const stepOver = useCallback(() => runLine(window.api.stepOverCode), [runLine])

  const resume = useCallback(() => {
    setState((s) =>
      s.step ? { ...s, step: { phase: 'continue', pause: null, previous: s.step.pause } } : s
    )
    void window.api.resumeCode()
  }, [])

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

  return { state, run, step, stepOver, resume, stop, sendInput, clear }
}
