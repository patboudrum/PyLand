import { NEUTRAL_FAILURE_TEXT, type CriterionView } from '../../../shared/verifyDisplay'

const ICONS: Record<CriterionView['state'], string> = {
  inconnu: '☐',
  'non-execute': '☐',
  reussi: '✔',
  echoue: '✘'
}

const STATE_LABELS: Record<CriterionView['state'], string> = {
  inconnu: 'pas encore vérifié',
  'non-execute': 'pas vérifié',
  reussi: 'réussi',
  echoue: 'à corriger'
}

/** « À réussir » : les critères de la leçon, cochés ou non selon la dernière vérification. */
function LessonCriteria({ criteria }: { criteria: CriterionView[] }): React.JSX.Element {
  return (
    <>
      <h2 className="lesson-criteria-title">À réussir</h2>
      <ul className="lesson-criteria">
        {criteria.map((criterion, index) => (
          <li key={index} className={`criterion criterion-${criterion.state}`}>
            <span className="criterion-icon" aria-hidden="true">
              {ICONS[criterion.state]}
            </span>
            <span className="criterion-body">
              <span className="criterion-text">
                {criterion.text}
                <span className="visually-hidden"> ({STATE_LABELS[criterion.state]})</span>
              </span>
              {criterion.state === 'echoue' && (
                <span className="criterion-message">
                  {criterion.message ?? NEUTRAL_FAILURE_TEXT}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}

export default LessonCriteria
