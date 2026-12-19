import { useEffect, useRef } from 'react'
import type { RunState } from '../hooks/useRun'

interface ConsoleProps {
  state: RunState
  onClear: () => void
}

/** Distance (en pixels) du bas en dessous de laquelle on considère que l'élève lit la fin. */
const STICK_THRESHOLD = 24

function exitMessage(exit: NonNullable<RunState['exit']>): string {
  if (exit.error) return `Python n’a pas pu démarrer : ${exit.error}`
  if (exit.stopped) return 'Programme arrêté.'
  if (exit.exitCode === 0) return 'Programme terminé.'
  return `Programme terminé avec une erreur (code ${exit.exitCode ?? exit.signal}).`
}

/** Console de sortie : texte normal, erreurs en rouge, défilement automatique. */
function Console({ state, onClear }: ConsoleProps): React.JSX.Element {
  const bodyRef = useRef<HTMLPreElement>(null)
  const stickToBottom = useRef(true)

  const onScroll = (): void => {
    const el = bodyRef.current
    if (!el) return
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < STICK_THRESHOLD
  }

  useEffect(() => {
    const el = bodyRef.current
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight
  }, [state.output, state.exit, state.startError])

  const isEmpty = state.output.length === 0 && !state.exit && !state.startError

  return (
    <section className="console" aria-label="Console">
      <div className="console-header">
        <span>Console</span>
        <button type="button" className="console-clear" onClick={onClear} disabled={isEmpty}>
          Effacer
        </button>
      </div>
      <pre className="console-body" ref={bodyRef} onScroll={onScroll}>
        {isEmpty && (
          <span className="out-info">Clique sur « Exécuter » (F5) pour lancer ton programme.</span>
        )}
        {state.startError && <span className="out-stderr">{state.startError}</span>}
        {state.output.map((chunk, i) => (
          <span key={i} className={chunk.stream === 'stderr' ? 'out-stderr' : undefined}>
            {chunk.text}
          </span>
        ))}
        {state.exit && (
          <span className="out-info">
            {'\n'}
            {exitMessage(state.exit)}
          </span>
        )}
      </pre>
    </section>
  )
}

export default Console
