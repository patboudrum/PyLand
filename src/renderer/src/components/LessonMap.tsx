import type { BadgeId } from '../../../shared/badges'
import { buildCourseMap, describePassed, describeStage } from '../../../shared/courseMap'
import { describeLearningDays, type LearningDays } from '../../../shared/learningDays'
import { formatDuration } from '../../../shared/lessonDisplay'
import type { ChapterSummary } from '../../../shared/lessons'
import type { LessonProgress } from '../../../shared/progress'
import BadgeList from './BadgeList'
import ValidatedMark from './ValidatedMark'

/** Chapitres que l'élève a lui-même dépliés (vrai) ou repliés (faux). */
export type ChapterChoices = Readonly<Record<string, boolean>>

/** Carte du parcours : avancement, bouton Continuer, puis chapitres et leçons. */
function LessonMap({
  chapters,
  progress,
  lastLessonId,
  learningDays,
  badges,
  currentId,
  opening,
  choices,
  onChoices,
  onChoose
}: {
  chapters: ChapterSummary[]
  progress: Readonly<Record<string, LessonProgress>>
  lastLessonId: string | null
  /** Jours d'apprentissage : série et total. */
  learningDays: LearningDays
  /** Badges obtenus. */
  badges: readonly BadgeId[]
  /** Leçon ouverte en ce moment. */
  currentId: string | null
  opening: boolean
  /** Gardé par le panneau : la carte est démontée quand une leçon s'affiche. */
  choices: ChapterChoices
  onChoices: (choices: ChapterChoices) => void
  onChoose: (id: string) => void
}): React.JSX.Element {
  const map = buildCourseMap(chapters, progress, lastLessonId, currentId)
  const { next } = map
  const daysText = describeLearningDays(learningDays)
  return (
    <>
      <div className="course-summary">
        <p id="course-count">{describePassed(map.passed, map.total)}</p>
        <progress value={map.passed} max={map.total} aria-labelledby="course-count" />
        {daysText !== null && <p className="course-days">{daysText}</p>}
        {next ? (
          <button
            type="button"
            className="course-continue"
            disabled={opening}
            onClick={() => onChoose(next.id)}
          >
            {map.fresh ? 'Commencer' : 'Continuer'} : {next.title}
          </button>
        ) : (
          <p className="course-done">Bravo, tu as réussi toutes les leçons !</p>
        )}
        <BadgeList earned={badges} />
      </div>
      {map.chapters.map(({ chapter, passed, total, done, openByDefault }) => {
        // Le choix de l'élève vaut tant que l'état du chapitre (terminé ou non) ne change pas.
        const key = `${chapter.id}:${done}`
        const open = choices[key] ?? openByDefault
        return (
          <details
            key={chapter.id}
            className="lesson-chapter"
            open={open}
            onToggle={(event) => {
              const now = event.currentTarget.open
              // `toggle` arrive aussi quand c'est PyLand qui déplie : ce n'est pas un choix.
              if (now !== open) onChoices({ ...choices, [key]: now })
            }}
          >
            <summary>
              <h2>{chapter.title}</h2>
              <span className="chapter-count" title={describePassed(passed, total)}>
                {done && <ValidatedMark label="terminé" title="Chapitre terminé" />} {passed}/
                {total}
              </span>
            </summary>
            {chapter.description && <p className="lesson-muted">{chapter.description}</p>}
            <ul>
              {chapter.lessons.map((lesson) => {
                const stage = describeStage(lesson, progress[lesson.id])
                return (
                  <li key={lesson.id}>
                    <button
                      type="button"
                      className={
                        lesson.id === currentId ? 'lesson-item lesson-item-current' : 'lesson-item'
                      }
                      disabled={opening}
                      onClick={() => onChoose(lesson.id)}
                    >
                      <span>
                        {progress[lesson.id]?.validated && <ValidatedMark />} {lesson.title}
                      </span>
                      {stage !== null ? (
                        <span className="lesson-duration lesson-stage">{stage}</span>
                      ) : (
                        lesson.durationMinutes !== null && (
                          <span className="lesson-duration">
                            {formatDuration(lesson.durationMinutes)}
                          </span>
                        )
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </details>
        )
      })}
    </>
  )
}

export default LessonMap
