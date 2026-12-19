import { useCallback, useEffect, useState } from 'react'
import type { OutputStream, RunExitEvent } from '../../../shared/run'

export interface OutputChunk {
  stream: OutputStream
  text: string
}

export interface RunState {
  running: boolean
  output: OutputChunk[]
  exit: Omit<RunExitEvent, 'runId'> | null
  /** Message si le lancement lui-même a échoué (Python absent, déjà en cours...). */
  startError: string | null
}

const INITIAL: RunState = { running: false, output: [], exit: null, startError: null }

/** Lance du code Python et suit sa sortie en direct. */
export function useRun(): {
  state: RunState
  run: (code: string) => void
  stop: () => void
  clear: () => void
} {
  const [state, setState] = useState<RunState>(INITIAL)

  useEffect(() => {
    const offOutput = window.api.onRunOutput(({ stream, text }) =>
      setState((s) => ({ ...s, output: [...s.output, { stream, text }] }))
    )
    const offExit = window.api.onRunExit(({ exitCode, signal, error, stopped }) =>
      setState((s) => ({ ...s, running: false, exit: { exitCode, signal, error, stopped } }))
    )
    return () => {
      offOutput()
      offExit()
    }
  }, [])

  const run = useCallback((code: string) => {
    setState({ ...INITIAL, running: true })
    window.api
      .runCode(code)
      .then((result) => {
        if (!result.ok) {
          setState({
            ...INITIAL,
            startError: result.message ?? `Impossible de lancer le programme (${result.reason}).`
          })
        }
      })
      .catch((error) => setState({ ...INITIAL, startError: String(error) }))
  }, [])

  const stop = useCallback(() => {
    void window.api.stopCode()
  }, [])

  const clear = useCallback(() => {
    setState((s) => (s.running ? { ...s, output: [], exit: null } : INITIAL))
  }, [])

  return { state, run, stop, clear }
}
