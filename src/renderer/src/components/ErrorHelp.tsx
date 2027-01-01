import type { RunError } from '../../../shared/runError'
import LessonMarkdown from './LessonMarkdown'

interface ErrorHelpProps {
  error: RunError
  /** Appelé quand l'élève clique sur « Ligne N » : l'éditeur y place le curseur. */
  onGoToLine: (line: number) => void
  /** Appelé quand l'élève clique sur « Revoir la leçon » (identifiant de la leçon). */
  onOpenLesson: (lessonId: string) => void
  /** Leçon actuellement affichée dans le panneau (null en mode Créer ou sans leçon) : inutile de la proposer. */
  visibleLessonId: string | null
}

/**
 * Explication en français de la dernière erreur du programme, affichée sous le message de
 * Python. Les textes viennent de `erreurs.yaml` (donc d'un fichier modifiable) : ils passent par
 * le même affichage protégé que les leçons.
 */
function ErrorHelp({
  error,
  onGoToLine,
  onOpenLesson,
  visibleLessonId
}: ErrorHelpProps): React.JSX.Element {
  const { explanation, line, source, inWindow } = error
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
      {inWindow && (
        <p className="error-help-suggestion">
          Ici, seule la fonction appelée par ta fenêtre s’est arrêtée : la fenêtre, elle, continue
          de fonctionner.
        </p>
      )}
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
      {explanation.lesson && explanation.lesson.id !== visibleLessonId && (
        <button
          type="button"
          className="error-help-lesson"
          onClick={() => onOpenLesson(explanation.lesson!.id)}
        >
          Revoir la leçon « {explanation.lesson.title} »
        </button>
      )}
    </section>
  )
}

export default ErrorHelp
