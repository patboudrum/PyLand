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
        available
          ? 'Remettre le code de départ de la leçon'
          : 'Le code est déjà celui du départ, ou le programme s’exécute pas à pas'
      }
      onClick={onClick}
    >
      ↺ Recommencer
    </button>
  )
}

/** Confirmation affichée sous l'en-tête. */
export function RestartConfirm({
  files = [],
  onConfirm,
  onCancel
}: {
  /** Fichiers fournis avec la leçon : ils seront aussi remis dans leur état d'origine. */
  files?: string[]
  onConfirm: () => void
  onCancel: () => void
}): React.JSX.Element {
  return (
    <div className="restart-confirm" role="group" aria-label="Confirmation">
      <p>
        Remettre le code de départ ? Ton code actuel sera remplacé (tu pourras annuler avec Ctrl+Z
        dans l’éditeur).
      </p>
      {files.length > 0 && (
        <p>
          Les fichiers fournis avec la leçon ({files.join(', ')}) reviendront aussi à leur état
          d’origine, sans annulation possible. Tes autres fichiers ne changent pas.
        </p>
      )}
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
