import { useState } from 'react'
import { describeProblems, formatDuration } from '../../../shared/lessonDisplay'
import { describeStageOutcome, viewStages } from '../../../shared/stages'
import { describeOutcome, viewCriteria } from '../../../shared/verifyDisplay'
import type { LessonsApi } from '../hooks/useLessons'
import type { HelpApi } from '../hooks/useHelp'
import type { LessonFolderApi } from '../hooks/useLessonFolder'
import type { VerificationApi } from '../hooks/useVerification'
import LessonCriteria from './LessonCriteria'
import LessonFolder from './LessonFolder'
import LessonHelp from './LessonHelp'
import LessonMarkdown from './LessonMarkdown'
import { RestartButton, RestartConfirm } from './LessonRestart'
import LessonStages from './LessonStages'
import LessonVerify from './LessonVerify'
import ValidatedMark from './ValidatedMark'

/** Panneau de gauche : liste des chapitres et leçons, ou texte de la leçon en cours. */
function LessonPanel({
  lessons,
  visible,
  verification,
  help,
  folder,
  canVerify,
  onVerify,
  validated,
  stagesPassed,
  canRestart,
  onRestart,
  onReset
}: {
  lessons: LessonsApi
  /** Leçons réussies pendant cette session. */
  validated: ReadonlySet<string>
  /** Projet guidé : nombre d'étapes réussies (0 pour une leçon ordinaire). */
  stagesPassed: number
  verification: VerificationApi
  /** Indices et solution de la leçon en cours. */
  help: HelpApi
  /** Dossier durable de la leçon en cours (affiché si elle en a un). */
  folder: LessonFolderApi
  /** Vérifier est possible (Python disponible). */
  canVerify: boolean
  onVerify: () => void
  /** « Recommencer » est possible : l'éditeur contient la leçon et son code a changé. */
  canRestart: boolean
  /** Remet le code de départ de la leçon dans l'éditeur (la confirmation est demandée ici). */
  onRestart: () => void
  /** Demande à effacer la progression de toutes les leçons (la confirmation est demandée après). */
  onReset: () => void
  /** Faux en mode Créer : le panneau est masqué mais reste monté (la vue en cours est conservée). */
  visible: boolean
}): React.JSX.Element {
  const { catalog, current, error, opening, listOpen, setListOpen, refresh, open } = lessons
  // La liste est visible tant qu'aucune leçon n'est ouverte, ou quand l'élève revient dessus.
  const showList = listOpen || current === null
  // La confirmation appartient à une leçon : en ouvrir une autre la ferme (rien à réinitialiser).
  const [confirmingFor, setConfirmingFor] = useState<string | null>(null)
  const confirmingRestart = current !== null && confirmingFor === current.id

  const { result, failure } = verification
  const stageViews = current?.stages
    ? viewStages(current.stages, current.criteria, stagesPassed, result)
    : null
  const banner = stageViews
    ? describeStageOutcome(stageViews, result, failure)
    : describeOutcome(result, failure)

  const choose = async (id: string): Promise<void> => {
    if (current?.id === id) {
      setListOpen(false) // déjà dans l'éditeur : on ne remet pas le code de départ
      return
    }
    await open(id) // ouvrir une leçon fait aussi passer le panneau sur son texte
  }

  return (
    <aside
      className={visible ? 'lesson-panel' : 'lesson-panel lesson-panel-hidden'}
      aria-label="Leçons"
    >
      {showList ? (
        <>
          <div className="lesson-panel-header">
            <span>Leçons</span>
            <button
              type="button"
              className="lesson-refresh"
              title="Relire le dossier des leçons"
              aria-label="Relire le dossier des leçons"
              onClick={() => void refresh()}
            >
              ↻
            </button>
          </div>
          <div className="lesson-panel-body">
            {error && (
              <p className="lesson-error" role="alert">
                {error}
              </p>
            )}
            {catalog === null && !error && <p className="lesson-muted">Chargement…</p>}
            {catalog?.chapters.length === 0 && (
              <p className="lesson-muted">Aucune leçon n’est disponible pour le moment.</p>
            )}
            {catalog?.chapters.map((chapter) => (
              <section key={chapter.id} className="lesson-chapter">
                <h2>{chapter.title}</h2>
                {chapter.description && <p className="lesson-muted">{chapter.description}</p>}
                <ul>
                  {chapter.lessons.map((lesson) => (
                    <li key={lesson.id}>
                      <button
                        type="button"
                        className={
                          lesson.id === current?.id
                            ? 'lesson-item lesson-item-current'
                            : 'lesson-item'
                        }
                        disabled={opening}
                        onClick={() => void choose(lesson.id)}
                      >
                        <span>
                          {validated.has(lesson.id) && <ValidatedMark />} {lesson.title}
                        </span>
                        {lesson.durationMinutes !== null && (
                          <span className="lesson-duration">
                            {formatDuration(lesson.durationMinutes)}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {catalog && catalog.problems.length > 0 && (
              <details className="lesson-problems">
                <summary>Problèmes dans les leçons ({describeProblems(catalog.problems)})</summary>
                <ul>
                  {catalog.problems.map((problem, index) => (
                    <li key={index}>
                      <strong>
                        {problem.level === 'erreur' ? 'Erreur' : 'Avertissement'}
                        {problem.where && ` — ${problem.where}`}
                      </strong>
                      <br />
                      {problem.message}
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {catalog !== null && catalog.chapters.length > 0 && (
              <button type="button" className="lesson-reset" onClick={onReset}>
                Réinitialiser la progression…
              </button>
            )}
          </div>
        </>
      ) : (
        current && (
          <>
            <div className="lesson-panel-header">
              <button type="button" className="lesson-back" onClick={() => setListOpen(true)}>
                ‹ Toutes les leçons
              </button>
              <RestartButton available={canRestart} onClick={() => setConfirmingFor(current.id)} />
            </div>
            {confirmingRestart && canRestart && (
              <RestartConfirm
                files={current.folder?.files ?? []}
                onCancel={() => setConfirmingFor(null)}
                onConfirm={() => {
                  setConfirmingFor(null)
                  onRestart()
                }}
              />
            )}
            <div className="lesson-panel-body">
              <p className="lesson-chapter-name">{current.chapterTitle}</p>
              <h1 className="lesson-title">{current.title}</h1>
              {validated.has(current.id) && (
                <p className="lesson-validated">
                  <ValidatedMark /> Tu as réussi {stageViews ? 'ce projet' : 'cette leçon'}.
                </p>
              )}
              {current.durationMinutes !== null && (
                <p className="lesson-muted">
                  Durée : environ {formatDuration(current.durationMinutes)}
                </p>
              )}
              <LessonMarkdown text={current.text} />
              {current.folder && (
                <LessonFolder
                  files={current.folder.files}
                  error={folder.error}
                  onOpen={() => void folder.openFolder()}
                />
              )}
              {stageViews ? (
                <LessonStages
                  key={current.id}
                  stages={stageViews}
                  help={help}
                  hintCount={current.hintCount}
                />
              ) : (
                <>
                  <LessonHelp key={current.id} help={help} hintCount={current.hintCount} />
                  <LessonCriteria criteria={viewCriteria(current.criteria, result)} />
                </>
              )}
            </div>
            <LessonVerify
              verification={verification}
              banner={banner}
              canVerify={canVerify}
              onVerify={onVerify}
            />
          </>
        )
      )}
    </aside>
  )
}

export default LessonPanel
