import Modal from './Modal'

/** Confirmation avant d'effacer la progression de toutes les leçons. « Annuler » a le focus. */
function ResetDialog({
  busy,
  error,
  onCancel,
  onConfirm
}: {
  /** L'effacement est en cours. */
  busy: boolean
  /** Message si l'effacement a échoué. */
  error: string | null
  onCancel: () => void
  onConfirm: () => void
}): React.JSX.Element {
  return (
    <Modal title="Réinitialiser la progression ?" onEscape={onCancel}>
      <p className="modal-text">
        Toutes les leçons redeviendront comme si elles n’avaient jamais été faites : réussites,
        indices, solutions vues, code écrit dans les leçons, jours d’apprentissage et badges seront
        effacés.
      </p>
      <p className="modal-text">
        <strong>C’est définitif.</strong> Les fichiers que tu as enregistrés ne sont pas touchés.
      </p>
      {error && (
        <p className="modal-text lesson-error" role="alert">
          {error}
        </p>
      )}
      <div className="modal-buttons">
        <button type="button" className="modal-button" data-autofocus onClick={onCancel}>
          Annuler
        </button>
        <button
          type="button"
          className="modal-button modal-button-danger"
          disabled={busy}
          onClick={onConfirm}
        >
          Tout effacer
        </button>
      </div>
    </Modal>
  )
}

export default ResetDialog
