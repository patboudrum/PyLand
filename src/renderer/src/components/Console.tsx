import { useEffect, useRef, useState } from 'react'
import { stepMessage } from '../../../shared/stepDisplay'
import type { OutputChunk, RunState } from '../hooks/useRun'
import ErrorHelp from './ErrorHelp'

interface ConsoleProps {
  state: RunState
  onClear: () => void
  /** Appelé avec la réponse tapée par l'élève (sans le retour à la ligne). */
  onInput: (text: string) => void
  /** Appelé quand l'élève clique sur le numéro de ligne de l'explication d'une erreur. */
  onGoToLine: (line: number) => void
  /** Appelé quand l'élève clique sur « Revoir la leçon » dans l'explication d'une erreur. */
  onOpenLesson: (lessonId: string) => void
  /** Leçon actuellement affichée dans le panneau (null en mode Créer ou sans leçon). */
  visibleLessonId: string | null
}

/** Distance (en pixels) du bas en dessous de laquelle on considère que l'élève lit la fin. */
const STICK_THRESHOLD = 24

const STREAM_CLASS: Record<OutputChunk['stream'], string | undefined> = {
  stdout: undefined,
  stderr: 'out-stderr',
  stdin: 'out-stdin'
}

/** Délai après lequel une ligne du pas à pas qui dure attend sans doute une réponse à `input()`. */
const STEP_INPUT_DELAY_MS = 300

function exitMessage(exit: NonNullable<RunState['exit']>): string {
  if (exit.error?.startsWith('L’exécution pas à pas')) return exit.error
  if (exit.error) return `Python n’a pas pu démarrer : ${exit.error}`
  if (exit.stopped) return 'Programme arrêté.'
  if (exit.exitCode === 0) return 'Programme terminé.'
  return `Programme terminé avec une erreur (code ${exit.exitCode ?? exit.signal}).`
}

/** Console de sortie : texte normal, erreurs en rouge, défilement automatique. */
function Console({
  state,
  onClear,
  onInput,
  onGoToLine,
  onOpenLesson,
  visibleLessonId
}: ConsoleProps): React.JSX.Element {
  const bodyRef = useRef<HTMLDivElement>(null)
  const helpRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const stickToBottom = useRef(true)
  const [answer, setAnswer] = useState('')

  const onScroll = (): void => {
    const el = bodyRef.current
    if (!el) return
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < STICK_THRESHOLD
  }

  useEffect(() => {
    const el = bodyRef.current
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight
  }, [state.output, state.exit, state.startError])

  // Quand l'explication d'une erreur arrive, on montre son début (le titre), pas sa fin.
  useEffect(() => {
    const body = bodyRef.current
    const help = helpRef.current
    if (!body || !help || !state.error) return
    // Mesuré par rapport à la console elle-même (`offsetTop` partirait du haut de la page).
    const top = help.getBoundingClientRect().top - body.getBoundingClientRect().top
    const wanted = body.scrollTop + top - 4
    body.scrollTop = Math.min(wanted, body.scrollHeight - body.clientHeight)
    stickToBottom.current = false
  }, [state.error])

  // À chaque lancement, le curseur est dans le champ de saisie : l'élève peut répondre tout de suite.
  useEffect(() => {
    if (state.running) inputRef.current?.focus()
  }, [state.running])

  // Pas à pas : l'élève vient de cliquer sur « Ligne suivante ». Si la ligne dure, elle pose sans
  // doute une question : le curseur revient dans le champ de saisie.
  const stepPhase = state.step?.phase
  useEffect(() => {
    if (stepPhase !== 'ligne' && stepPhase !== 'continue') return
    const timer = setTimeout(() => inputRef.current?.focus(), STEP_INPUT_DELAY_MS)
    return () => clearTimeout(timer)
  }, [stepPhase])

  const submit = (event: React.FormEvent): void => {
    event.preventDefault()
    onInput(answer)
    setAnswer('')
    stickToBottom.current = true
  }

  const stepText = stepMessage(state.step, state.code)
  const isEmpty = state.output.length === 0 && !state.exit && !state.startError

  return (
    <section className={state.error ? 'console console-with-help' : 'console'} aria-label="Console">
      <div className="console-header">
        <span>Console</span>
        {stepText && (
          <span className="console-step" role="status">
            {stepText}
          </span>
        )}
        <button type="button" className="console-clear" onClick={onClear} disabled={isEmpty}>
          Effacer
        </button>
      </div>
      <div className="console-body" ref={bodyRef} onScroll={onScroll}>
        <pre className="console-text">
          {isEmpty && !state.running && (
            <span className="out-info">
              Clique sur « Exécuter » (F5) pour lancer ton programme.
            </span>
          )}
          {state.startError && <span className="out-stderr">{state.startError}</span>}
          {state.truncated && (
            <span className="out-info">
              [Sortie très longue : le début a été supprimé pour garder l’application fluide.]
              {'\n'}
            </span>
          )}
          {state.output.map((chunk, i) => (
            <span key={i} className={STREAM_CLASS[chunk.stream]}>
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
        {state.error && (
          <div ref={helpRef}>
            <ErrorHelp
              error={state.error}
              onGoToLine={onGoToLine}
              onOpenLesson={onOpenLesson}
              visibleLessonId={visibleLessonId}
            />
          </div>
        )}
      </div>
      <form className="console-input" onSubmit={submit}>
        <span aria-hidden="true">›</span>
        <input
          ref={inputRef}
          type="text"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          disabled={!state.running}
          placeholder={
            state.running
              ? 'Tape ta réponse puis appuie sur Entrée'
              : 'La saisie est disponible pendant l’exécution'
          }
          aria-label="Réponse envoyée au programme"
          autoComplete="off"
          spellCheck={false}
        />
      </form>
    </section>
  )
}

export default Console
