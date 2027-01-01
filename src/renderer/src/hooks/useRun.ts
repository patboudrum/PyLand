import { useCallback, useEffect, useRef, useState } from 'react'
import { appendOutput, type OutputChunk } from '../../../shared/output'
import { UNNAMED_PROGRAM_NAME, type RunExitEvent, type RunStartResult } from '../../../shared/run'
import { STEP_START, type StepState } from '../../../shared/stepDisplay'
import {
  appendErrorText,
  buildRunError,
  lastWindowError,
  type RunError
} from '../../../shared/runError'

export type { OutputChunk }

export interface RunState {
  running: boolean
  output: OutputChunk[]
  /** Vrai si le début de la sortie a été supprimé parce qu'elle était trop volumineuse. */
  truncated: boolean
  exit: Omit<RunExitEvent, 'runId'> | null
  /** Message si le lancement lui-même a échoué (Python absent, déjà en cours...). */
  startError: string | null
  /**
   * Explication de la dernière erreur : celle qui a arrêté le programme, ou celle d'une fonction
   * appelée par sa fenêtre (elle arrive alors pendant que le programme tourne).
   */
  error: RunError | null
  /** Où en est l'exécution pas à pas ; null si le programme n'est pas exécuté ainsi. */
  step: StepState | null
  /** Le code du dernier programme lancé. */
  code: string
}

/** Regroupe les lignes d'une erreur de fenêtre avant de demander son explication. */
const WINDOW_ERROR_DELAY_MS = 150

const INITIAL: RunState = {
  running: false,
  output: [],
  truncated: false,
  exit: null,
  startError: null,
  error: null,
  step: null,
  code: ''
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
  /** Erreur de fenêtre déjà expliquée : la même, répétée à chaque clic, n'est pas redemandée. */
  const explainedWindowError = useRef<string | null>(null)

  useEffect(() => {
    let programName = UNNAMED_PROGRAM_NAME
    let timer: ReturnType<typeof setTimeout> | null = null

    const explain = (stderr: string): void => {
      const code = lastCode.current
      const mine = generation.current
      window.api
        .explainError(stderr, lastLessonId.current)
        .then((result) => {
          if (mine !== generation.current) return
          const runError = buildRunError(stderr, programName, code, result)
          if (runError) setState((s) => ({ ...s, error: runError }))
        })
        .catch(() => undefined) // pas d'explication : la console garde le message de Python
    }
    // Erreur dans une fonction appelée par la fenêtre : le programme continue, on l'explique aussitôt.
    const explainWindowError = (): void => {
      if (timer) clearTimeout(timer)
      timer = null
      const text = lastWindowError(errorText.current)
      if (text === null || text === explainedWindowError.current) return
      explainedWindowError.current = text
      explain(text)
    }

    const offOutput = window.api.onRunOutput(({ stream, text, programName: name }) => {
      programName = name
      if (stream === 'stderr') {
        errorText.current = appendErrorText(errorText.current, text)
        // Jamais repoussé : une erreur répétée sans arrêt est quand même expliquée.
        timer ??= setTimeout(explainWindowError, WINDOW_ERROR_DELAY_MS)
      }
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
    const offExit = window.api.onRunExit(({ exitCode, signal, error, stopped }) => {
      setState((s) => ({
        ...s,
        running: false,
        step: null,
        exit: { exitCode, signal, error, stopped }
      }))
      // Un programme arrêté par l'élève, terminé normalement ou qui n'a pas pu démarrer n'a pas
      // d'erreur d'arrêt à expliquer ; seulement, peut-être, celle d'une fenêtre.
      if (stopped || error || exitCode === 0 || errorText.current === '') explainWindowError()
      else {
        if (timer) clearTimeout(timer)
        timer = null
        explain(errorText.current)
      }
    })
    return () => {
      if (timer) clearTimeout(timer)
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
      explainedWindowError.current = null
      lastCode.current = code
      lastLessonId.current = lessonId
      setState({ ...INITIAL, running: true, step: breakpoints ? STEP_START : null, code })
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
    explainedWindowError.current = null
    setState((s) =>
      s.running ? { ...s, output: [], truncated: false, exit: null, error: null } : INITIAL
    )
  }, [])

  return { state, run, step, stepOver, resume, stop, sendInput, clear }
}
