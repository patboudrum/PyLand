import type { HistoryAction } from '../../../../shared/historyKeys'
import type { DesignerView } from '../../hooks/useDesigner'

const LABELS: Record<DesignerView, string> = {
  code: 'Code',
  dessin: 'Dessin',
  deux: 'Les deux'
}

/** Barre au-dessus de l'éditeur : Code, Dessin ou les deux, et (mode Créer) Nouvelle fenêtre. */
function ViewSwitch({
  view,
  locked,
  busy,
  history,
  onHistory,
  onChange,
  onNewWindow
}: {
  view: DesignerView
  /** Pendant le pas à pas, on reste sur le code. */
  locked: boolean
  /** Une boîte de dialogue ou une lecture de fichier est en cours. */
  busy: boolean
  /** Ce qu'on peut annuler ou rétablir ; null quand le dessin n'est pas affiché. */
  history: { canUndo: boolean; canRedo: boolean } | null
  onHistory: (action: HistoryAction) => void
  onChange: (view: DesignerView) => void
  /** Absent en mode Apprendre : un nouveau programme ferait quitter la leçon. */
  onNewWindow?: () => void
}): React.JSX.Element {
  return (
    <div className="view-bar">
      <div className="mode-switch" role="group" aria-label="Affichage">
        {(Object.keys(LABELS) as DesignerView[]).map((v) => (
          <button
            key={v}
            type="button"
            className={v === view ? 'mode-button mode-button-active' : 'mode-button'}
            aria-pressed={v === view}
            disabled={locked && v !== 'code'}
            title={
              locked && v !== 'code' ? 'Termine le pas à pas pour revenir au dessin.' : undefined
            }
            onClick={() => onChange(v)}
          >
            {LABELS[v]}
          </button>
        ))}
      </div>
      {onNewWindow && (
        <button
          type="button"
          className="file-button"
          disabled={busy}
          title="Nouveau programme avec une fenêtre à dessiner"
          onClick={onNewWindow}
        >
          Nouvelle fenêtre
        </button>
      )}
      {history && (
        <div className="view-history">
          <button
            type="button"
            className="file-button"
            disabled={!history.canUndo}
            title="Annuler la dernière modification (Ctrl+Z)"
            onClick={() => onHistory('annuler')}
          >
            Annuler
          </button>
          <button
            type="button"
            className="file-button"
            disabled={!history.canRedo}
            title="Rétablir ce qui vient d’être annulé (Ctrl+Y)"
            onClick={() => onHistory('retablir')}
          >
            Rétablir
          </button>
        </div>
      )}
    </div>
  )
}

export default ViewSwitch
