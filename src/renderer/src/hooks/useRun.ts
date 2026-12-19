import { useCallback, useEffect, useState } from 'react'
import { appendOutput, type OutputChunk } from '../../../shared/output'
import type { RunExitEvent, RunStartResult } from '../../../shared/run'

export type { OutputChunk }

export interface RunState {
  running: boolean
  output: OutputChunk[]
  /** Vrai si le début de la sortie a été supprimé parce qu'elle était trop volumineuse. */
  truncated: boolean
  exit: Omit<RunExitEvent, 'runId'> | null
  /** Message si le lancement lui-même a échoué (Python absent, déjà en cours...). */
  startError: string | null
}

const INITIAL: RunState = {
  running: false,
  output: [],
  truncated: false,
  exit: null,
  startError: null
}

function addOutput(state: RunState, chunk: OutputChunk): RunState {
  const { chunks, truncated } = appendOutput(state.output, chunk)
  return { ...state, output: chunks, truncated: state.truncated || truncated }
}

/** Lance du code Python et suit sa sortie en direct. */
export function useRun(): {
  state: RunState
  /** Lance le programme. Renvoie le résultat du lancement (null si l'appel a échoué). */
  run: (code: string) => Promise<RunStartResult | null>
  stop: () => void
  sendInput: (text: string) => void
  clear: () => void
} {
  const [state, setState] = useState<RunState>(INITIAL)

  useEffect(() => {
    const offOutput = window.api.onRunOutput(({ stream, text }) =>
      setState((s) => addOutput(s, { stream, text }))
    )
    const offExit = window.api.onRunExit(({ exitCode, signal, error, stopped }) =>
      setState((s) => ({ ...s, running: false, exit: { exitCode, signal, error, stopped } }))
    )
    return () => {
      offOutput()
      offExit()
    }
  }, [])

  const run = useCallback(async (code: string): Promise<RunStartResult | null> => {
    setState({ ...INITIAL, running: true })
    try {
      const result = await window.api.runCode(code)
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
  }, [])

  const stop = useCallback(() => {
    void window.api.stopCode()
  }, [])

  const sendInput = useCallback((text: string) => {
    setState((s) => (s.running ? addOutput(s, { stream: 'stdin', text: text + '\n' }) : s))
    void window.api.sendInput(text + '\n')
  }, [])

  const clear = useCallback(() => {
    setState((s) => (s.running ? { ...s, output: [], truncated: false, exit: null } : INITIAL))
  }, [])

  return { state, run, stop, sendInput, clear }
}
