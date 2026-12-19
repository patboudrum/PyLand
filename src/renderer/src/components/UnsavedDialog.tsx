import type { UnsavedChoice } from '../../../shared/files'
import Modal from './Modal'

/** « Enregistrer les modifications ? » : s'affiche avant de perdre du travail (Nouveau, Ouvrir, fermeture...). */
function UnsavedDialog({
  name,
  onAnswer
}: {
  /** Nom du programme (ou « Sans titre »). */
  name: string
  onAnswer: (choice: UnsavedChoice) => void
}): React.JSX.Element {
  return (
    <Modal title="Enregistrer les modifications ?" onEscape={() => onAnswer('annuler')}>
      <p className="modal-text">
        Tu as modifié « {name} ». Si tu ne l’enregistres pas, tes changements seront perdus.
      </p>
      <div className="modal-buttons">
        <button
          type="button"
          className="modal-button"
          onClick={() => onAnswer('ne-pas-enregistrer')}
        >
          Ne pas enregistrer
        </button>
        <button type="button" className="modal-button" onClick={() => onAnswer('annuler')}>
          Annuler
        </button>
        <button
          type="button"
          className="modal-button modal-button-primary"
          data-autofocus
          onClick={() => onAnswer('enregistrer')}
        >
          Enregistrer
        </button>
      </div>
    </Modal>
  )
}

export default UnsavedDialog
