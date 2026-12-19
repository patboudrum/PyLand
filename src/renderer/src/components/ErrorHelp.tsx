import type { RunError } from '../../../shared/runError'
import LessonMarkdown from './LessonMarkdown'

interface ErrorHelpProps {
  error: RunError
  /** Appelé quand l'élève clique sur « Ligne N » : l'éditeur y place le curseur. */
  onGoToLine: (line: number) => void
}

/**
 * Explication en français de l'erreur qui a arrêté le programme, affichée sous le message de
 * Python. Les textes viennent de `erreurs.yaml` (donc d'un fichier modifiable) : ils passent par
 * le même affichage protégé que les leçons.
 */
function ErrorHelp({ error, onGoToLine }: ErrorHelpProps): React.JSX.Element {
  const { explanation, line, source } = error
  return (
    <section className="error-help" aria-label="Explication de l’erreur">
      <div className="error-help-kicker">Que s’est-il passé ?</div>
      <h3 className="error-help-title">{explanation.title}</h3>
      {line !== null && (
        <button type="button" className="error-help-line" onClick={() => onGoToLine(line)}>
          Ligne {line}
          {source ? ` : ${source}` : ''}
        </button>
      )}
      <LessonMarkdown text={explanation.explanation} className="error-help-text" />
      {explanation.suggestion && (
        <p className="error-help-suggestion">
          Tu voulais peut-être écrire <code>{explanation.suggestion}</code> ?
        </p>
      )}
      {explanation.hints.length > 0 && (
        <>
          <div className="error-help-sub">À essayer :</div>
          <ul className="error-help-hints">
            {explanation.hints.map((hint, i) => (
              <li key={i}>
                <LessonMarkdown text={hint} className="error-help-text" />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

export default ErrorHelp
