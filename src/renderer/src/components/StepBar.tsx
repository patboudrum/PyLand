import { STEP_SHORTCUT, type StepPhase } from '../../../shared/stepDisplay'

interface StepBarProps {
  phase: StepPhase
  onStep: () => void
  onStepOver: () => void
  onResume: () => void
}

/** Barre au-dessus du code pendant le pas à pas : comment faire avancer le programme. */
function StepBar({ phase, onStep, onStepOver, onResume }: StepBarProps): React.JSX.Element {
  // `aria-disabled` plutôt que `disabled` : entre deux lignes, le bouton garde le focus du clavier.
  const paused = phase === 'pause'
  const buttons = [
    {
      label: '↓ Ligne suivante',
      title: `Exécute la ligne surlignée, en entrant dans tes fonctions (${STEP_SHORTCUT})`,
      onClick: onStep
    },
    {
      label: '↷ Passer la fonction',
      title: 'Exécute la ligne surlignée d’un coup, sans entrer dans tes fonctions',
      onClick: onStepOver
    },
    {
      label: 'Continuer',
      title: 'Va jusqu’au prochain point d’arrêt, ou jusqu’à la fin du programme',
      onClick: onResume
    }
  ]
  return (
    <div className="step-bar" role="toolbar" aria-label="Pas à pas">
      {buttons.map(({ label, title, onClick }) => (
        <button
          key={label}
          type="button"
          className="step-button"
          aria-disabled={!paused}
          title={title}
          onClick={() => paused && onClick()}
        >
          {label}
        </button>
      ))}
      <span className="step-bar-hint">Point d’arrêt : clique à gauche d’un numéro de ligne.</span>
    </div>
  )
}

export default StepBar
