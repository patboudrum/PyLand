import type { DesignLibrary } from '../../../../shared/designer/design'
import type { PendingRemoval } from '../../hooks/useDesigner'
import Modal from '../Modal'

/** « Nouvelle fenêtre » : choix de la bibliothèque, qui ne change plus ensuite. */
export function NewWindowDialog({
  onCancel,
  onChoose
}: {
  onCancel: () => void
  onChoose: (library: DesignLibrary) => void
}): React.JSX.Element {
  return (
    <Modal title="Nouvelle fenêtre" onEscape={onCancel}>
      <p className="modal-text">
        PyLand crée un nouveau programme, avec une fenêtre vide à dessiner. Quelle bibliothèque
        veux-tu utiliser ? Ce choix ne change plus ensuite.
      </p>
      <div className="library-choices">
        <button
          type="button"
          className="library-choice"
          data-autofocus
          onClick={() => onChoose('tkinter')}
        >
          <strong>Tkinter</strong>
          <span>Aspect classique. Fournie avec Python : le programme marche partout.</span>
        </button>
        <button type="button" className="library-choice" onClick={() => onChoose('customtkinter')}>
          <strong>CustomTkinter</strong>
          <span>Aspect moderne, clair ou sombre. Livrée avec PyLand, à installer ailleurs.</span>
        </button>
      </div>
      <div className="modal-buttons">
        <button type="button" className="modal-button" onClick={onCancel}>
          Annuler
        </button>
      </div>
    </Modal>
  )
}

/** Confirmation quand le code de l'élève utilise encore l'élément à supprimer. */
export function RemoveElementDialog({
  removal,
  onAnswer
}: {
  removal: PendingRemoval
  onAnswer: (remove: boolean) => void
}): React.JSX.Element {
  const { name, lines } = removal
  const where = lines.length === 1 ? `à la ligne ${lines[0]}` : `aux lignes ${lines.join(', ')}`
  return (
    <Modal title={`Supprimer « ${name} » ?`} onEscape={() => onAnswer(false)}>
      <p className="modal-text">
        Ton code l’utilise encore, {where}. PyLand ne modifie pas ton code : après la suppression,
        corrige-le, sinon ton programme affichera une erreur.
      </p>
      <div className="modal-buttons">
        <button
          type="button"
          className="modal-button"
          data-autofocus
          onClick={() => onAnswer(false)}
        >
          Annuler
        </button>
        <button
          type="button"
          className="modal-button modal-button-danger"
          onClick={() => onAnswer(true)}
        >
          Supprimer
        </button>
      </div>
    </Modal>
  )
}
