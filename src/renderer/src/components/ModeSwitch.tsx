import { MODES, MODE_LABELS, type AppMode } from '../../../shared/mode'

/** Sélecteur Apprendre / Créer dans l'en-tête. */
function ModeSwitch({
  mode,
  onChange
}: {
  mode: AppMode
  onChange: (mode: AppMode) => void
}): React.JSX.Element {
  return (
    <div className="mode-switch" role="group" aria-label="Mode">
      {MODES.map((m) => (
        <button
          key={m}
          type="button"
          className={m === mode ? 'mode-button mode-button-active' : 'mode-button'}
          aria-pressed={m === mode}
          onClick={() => onChange(m)}
        >
          {MODE_LABELS[m]}
        </button>
      ))}
    </div>
  )
}

export default ModeSwitch
