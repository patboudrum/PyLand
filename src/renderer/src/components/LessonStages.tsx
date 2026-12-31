import { useEffect, useRef } from 'react'
import type { StageView } from '../../../shared/stages'
import type { HelpApi } from '../hooks/useHelp'
import LessonCriteria from './LessonCriteria'
import LessonHelp from './LessonHelp'
import LessonMarkdown from './LessonMarkdown'

const ICONS = { reussie: '✔', 'a-revoir': '✘', verrouillee: '🔒' }
const LABELS = { reussie: 'réussie', 'a-revoir': 'à revoir', verrouillee: 'pas encore ouverte' }

/**
 * Étapes d'un projet guidé : celle en cours montre sa consigne, son aide et ses critères ; les
 * étapes réussies sont repliées ; les suivantes ne montrent que leur titre.
 */
function LessonStages({
  stages,
  help,
  hintCount
}: {
  stages: StageView[]
  /** Aide de l'étape en cours (la dernière quand le projet est terminé). */
  help: HelpApi
  hintCount: number
}): React.JSX.Element {
  // Quand tout est réussi, il n'y a plus d'étape en cours : l'aide reste sur la dernière.
  const active = stages.find((s) => s.state === 'en-cours')?.number ?? stages.length
  // Une étape cassée passe d'abord : c'est d'elle que parle le message sous le bouton Vérifier.
  const target = stages.find((s) => s.state === 'a-revoir')?.number ?? active
  const targetRef = useRef<HTMLElement>(null)
  const firstRun = useRef(true)

  // Une étape vient de s'ouvrir ou de casser, ou l'élève reprend en cours de projet : on l'amène à
  // l'écran. Au tout début du projet, on laisse voir sa présentation.
  useEffect(() => {
    const atStart = firstRun.current && target === 1
    firstRun.current = false
    if (!atStart) targetRef.current?.scrollIntoView?.({ block: 'start' })
  }, [target])

  return (
    <>
      {stages.map((stage) => {
        const { number, state } = stage
        const title = `Étape ${number} : ${stage.title}`
        const marked =
          state === 'en-cours' ? (
            title
          ) : (
            <>
              <span aria-hidden="true">{ICONS[state]}</span> {title}
              <span className="visually-hidden"> ({LABELS[state]})</span>
            </>
          )
        const body = (
          <>
            <LessonMarkdown text={stage.text} />
            {number === active && <LessonHelp key={number} help={help} hintCount={hintCount} />}
            <LessonCriteria criteria={stage.criteria} />
          </>
        )
        return (
          <section
            key={number}
            ref={number === target ? targetRef : undefined}
            className={`stage stage-${state}`}
          >
            {(state === 'en-cours' || state === 'verrouillee') && (
              <h2 className="stage-title">{marked}</h2>
            )}
            {state === 'en-cours' && body}
            {(state === 'reussie' || state === 'a-revoir') && (
              // La clé rouvre l'étape quand elle devient « à revoir », sans gêner l'élève ensuite.
              <details key={state} open={state === 'a-revoir'}>
                <summary className="stage-title">{marked}</summary>
                {body}
              </details>
            )}
          </section>
        )
      })}
    </>
  )
}

export default LessonStages
