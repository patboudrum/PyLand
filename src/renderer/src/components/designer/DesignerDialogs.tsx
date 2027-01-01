import type { DesignLibrary } from '../../../../shared/designer/design'
import type { PendingChange } from '../../hooks/useDesigner'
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

/** Confirmation avant de perdre le contenu d'un cadre, ou un nom que le code utilise encore. */
export function LostNamesDialog({
  pending,
  onAnswer
}: {
  pending: PendingChange
  onAnswer: (confirmed: boolean) => void
}): React.JSX.Element {
  const { action, name, content, lines } = pending
  const removing = action === 'supprimer'
  const verb = removing ? 'Supprimer' : 'Renommer'
  const where = lines.length === 1 ? `à la ligne ${lines[0]}` : `aux lignes ${lines.join(', ')}`
  return (
    <Modal title={`${verb} « ${name} » ?`} onEscape={() => onAnswer(false)}>
      {content.length > 0 && (
        <p className="modal-text">Ce que le cadre contient part avec lui : {content.join(', ')}.</p>
      )}
      {lines.length > 0 && (
        <p className="modal-text">
          Ton code {content.length > 0 ? 'utilise encore ces éléments' : 'l’utilise encore'},{' '}
          {where}. PyLand ne modifie pas ton code : après{' '}
          {removing ? 'la suppression' : 'le changement de nom'}, corrige-le, sinon ton programme
          affichera une erreur.
        </p>
      )}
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
          className={`modal-button ${removing ? 'modal-button-danger' : 'modal-button-primary'}`}
          onClick={() => onAnswer(true)}
        >
          {verb}
        </button>
      </div>
    </Modal>
  )
}
