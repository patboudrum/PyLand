import { STEP_SHORTCUT } from '../../../shared/stepDisplay'

interface RunControlsProps {
  running: boolean
  canRun: boolean
  /** Le pas à pas est débloqué (étape 11) ; sinon son bouton est absent. */
  showSteps: boolean
  onToggleRun: () => void
  onStartSteps: () => void
}

/** Boutons d'exécution de l'en-tête : Exécuter et Pas à pas, puis Arrêter. */
function RunControls({
  running,
  canRun,
  showSteps,
  onToggleRun,
  onStartSteps
}: RunControlsProps): React.JSX.Element {
  return (
    <>
      {showSteps && !running && (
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
