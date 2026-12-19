import { useEffect, useRef, useState } from 'react'
import { describeHelp } from '../../../shared/helpDisplay'
import type { HelpApi } from '../hooks/useHelp'
import LessonMarkdown from './LessonMarkdown'

/** Présentation seule (sans état propre) : testée par rendu statique. */
export function LessonHelpView({
  help,
  hintCount,
  confirming,
  onAskHint,
  onAskSolution,
  onConfirmSolution,
  onCancelSolution
}: {
  help: HelpApi
  hintCount: number
  /** La confirmation « Voir la solution ? » est affichée. */
  confirming: boolean
  onAskHint: () => void
  /** Clic sur « Voir la solution » : demande la confirmation. */
  onAskSolution: () => void
  onConfirmSolution: () => void
  onCancelSolution: () => void
}): React.JSX.Element | null {
  if (hintCount === 0) return null
  const view = describeHelp(help.hints.length, hintCount, help.solution !== null)

  return (
    <section className="lesson-help" aria-label="Aide">
      <h2 className="lesson-help-title">Besoin d’un coup de main ?</h2>

      {help.hints.map((text, index) => (
        <section key={index} className="lesson-hint" aria-label={`Indice ${index + 1}`}>
          <h3>💡 Indice {index + 1}</h3>
          <LessonMarkdown text={text} />
        </section>
      ))}

      {view.nextHint !== null && (
        <button type="button" className="help-button" disabled={help.loading} onClick={onAskHint}>
          💡 Demander l’indice {view.nextHint}
        </button>
      )}

      {view.solutionLocked && (
        <p className="lesson-muted">La solution sera possible après les {hintCount} indices.</p>
      )}

      {view.canAskSolution && !confirming && (
        <button
          type="button"
          className="help-solution-button"
          disabled={help.loading}
          onClick={onAskSolution}
        >
          Voir la solution
        </button>
      )}

      {view.canAskSolution && confirming && (
        <div className="help-confirm" role="group" aria-label="Confirmation">
          <p>
            Es-tu sûr·e de vouloir voir la solution ? Tu apprendras davantage en essayant encore un
            peu : relis l’indice 3, puis clique sur Vérifier.
          </p>
          <div className="help-confirm-buttons">
            <button type="button" className="help-button" onClick={onCancelSolution}>
              Je continue à chercher
            </button>
            <button
              type="button"
              className="help-solution-button"
              disabled={help.loading}
              onClick={onConfirmSolution}
            >
              Oui, voir la solution
            </button>
          </div>
        </div>
      )}

      {help.solution !== null && (
        <section className="lesson-solution" aria-label="Solution">
          <h3>Solution</h3>
          <pre>
            <code>{help.solution}</code>
          </pre>
          <p className="lesson-muted">
            Essaie de la comprendre ligne par ligne, puis écris-la toi-même dans l’éditeur.
          </p>
        </section>
      )}

      {help.error && (
        <p className="lesson-error" role="alert">
          {help.error}
        </p>
      )}
    </section>
  )
}

/** Indices progressifs et solution en dernier recours (principe 5). */
function LessonHelp({
  help,
  hintCount
}: {
  help: HelpApi
  hintCount: number
}): React.JSX.Element | null {
  const [confirming, setConfirming] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const firstRun = useRef(true)
  const hintsOpened = help.hints.length
  const solutionShown = help.solution !== null

  // Ce qui vient d'apparaître (indice, confirmation, solution) est souvent sous la zone visible du
  // panneau : on le fait défiler jusqu'à l'écran. Pas au premier affichage de la leçon.
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false
      return
    }
    const shown = container.current?.querySelectorAll(
      '.lesson-hint, .help-confirm, .lesson-solution'
    )
    shown?.[shown.length - 1]?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
  }, [hintsOpened, confirming, solutionShown])

  return (
    <div ref={container}>
      <LessonHelpView
        help={help}
        hintCount={hintCount}
        confirming={confirming}
        onAskHint={() => void help.askHint()}
        onAskSolution={() => setConfirming(true)}
        onConfirmSolution={() => {
          setConfirming(false)
          void help.askSolution()
        }}
        onCancelSolution={() => setConfirming(false)}
      />
    </div>
  )
}

export default LessonHelp
