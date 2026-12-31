import { STEP_SHORTCUT } from '../../../shared/stepDisplay'

interface RunControlsProps {
  running: boolean
  canRun: boolean
  onToggleRun: () => void
  onStartSteps: () => void
}

/** Boutons d'exécution de l'en-tête : Exécuter et Pas à pas, puis Arrêter. */
function RunControls({
  running,
  canRun,
  onToggleRun,
  onStartSteps
}: RunControlsProps): React.JSX.Element {
  return (
    <>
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
