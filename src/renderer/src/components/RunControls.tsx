import { STEP_SHORTCUT, type StepPhase } from '../../../shared/stepDisplay'

interface RunControlsProps {
  running: boolean
  /** Où en est le pas à pas ; null si le programme tourne normalement ou pas du tout. */
  stepPhase: StepPhase | null
  canRun: boolean
  onToggleRun: () => void
  onStartSteps: () => void
  onStep: () => void
  onResume: () => void
}

/** Boutons d'exécution de l'en-tête : Exécuter et Pas à pas, puis ceux du programme en cours. */
function RunControls({
  running,
  stepPhase,
  canRun,
  onToggleRun,
  onStartSteps,
  onStep,
  onResume
}: RunControlsProps): React.JSX.Element {
  // `aria-disabled` plutôt que `disabled` : entre deux lignes, le bouton garde le focus du clavier.
  const paused = stepPhase === 'pause'
  return (
    <>
      {running && stepPhase !== null && (
        <>
          <button
            type="button"
            className="step-button"
            aria-disabled={!paused}
            title={`Exécute la ligne surlignée, puis s’arrête devant la suivante (${STEP_SHORTCUT})`}
            onClick={() => paused && onStep()}
          >
            ↓ Ligne suivante
          </button>
          <button
            type="button"
            className="step-button"
            aria-disabled={!paused}
            title="Laisse le programme aller jusqu’au bout"
            onClick={() => paused && onResume()}
          >
            Continuer
          </button>
        </>
      )}
      {!running && (
        <button
          type="button"
          className="step-button"
          disabled={!canRun}
          title={`Exécute le programme une ligne à la fois (${STEP_SHORTCUT})`}
          onClick={onStartSteps}
        >
          Pas à pas
        </button>
      )}
      <button
        type="button"
        className={running ? 'run-button run-button-stop' : 'run-button'}
        disabled={!running && !canRun}
        onClick={onToggleRun}
      >
        {running ? '■ Arrêter' : '▶ Exécuter'}
      </button>
    </>
  )
}

export default RunControls
