/**
 * Bouton « Recommencer » (dans l'en-tête de la leçon). Il remet le code de départ de la leçon
 * dans l'éditeur ; comme cela remplace le travail de l'élève, une confirmation est demandée.
 */
export function RestartButton({
  available,
  onClick
}: {
  /** Le code a changé depuis le départ et l'éditeur contient bien la leçon. */
  available: boolean
  onClick: () => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      className="lesson-restart"
      disabled={!available}
      title={
        available ? 'Remettre le code de départ de la leçon' : 'Le code est déjà celui du départ'
      }
      onClick={onClick}
    >
      ↺ Recommencer
    </button>
  )
}

/** Confirmation affichée sous l'en-tête. */
export function RestartConfirm({
  onConfirm,
  onCancel
}: {
  onConfirm: () => void
  onCancel: () => void
}): React.JSX.Element {
  return (
    <div className="restart-confirm" role="group" aria-label="Confirmation">
      <p>
        Remettre le code de départ ? Ton code actuel sera remplacé (tu pourras annuler avec Ctrl+Z
        dans l’éditeur).
      </p>
      <div className="help-confirm-buttons">
        <button type="button" className="help-button" onClick={onCancel}>
          Non, je garde mon code
        </button>
        <button type="button" className="help-solution-button" onClick={onConfirm}>
          Oui, recommencer
        </button>
      </div>
    </div>
  )
}
