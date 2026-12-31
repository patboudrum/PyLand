import { BADGES, type BadgeId } from '../../../shared/badges'
import ValidatedMark from './ValidatedMark'

/** Badges obtenus et à obtenir, repliés par défaut pour ne pas distraire. */
function BadgeList({ earned }: { earned: readonly BadgeId[] }): React.JSX.Element {
  return (
    <details className="badge-list">
      <summary>
        Badges : {earned.length} sur {BADGES.length}
      </summary>
      <ul>
        {BADGES.map(({ id, name, goal }) => {
          const has = earned.includes(id)
          return (
            <li key={id} className={has ? 'badge badge-earned' : 'badge'}>
              <strong>
                {has && <ValidatedMark label="obtenu" title="Badge obtenu" />} {name}
              </strong>
              <span>{goal}</span>
            </li>
          )
        })}
      </ul>
    </details>
  )
}

export default BadgeList
