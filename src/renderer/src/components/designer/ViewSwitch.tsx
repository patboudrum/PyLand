import type { DesignerView } from '../../hooks/useDesigner'

const LABELS: Record<DesignerView, string> = {
  code: 'Code',
  dessin: 'Dessin',
  deux: 'Les deux'
}

/** Barre au-dessus de l'éditeur, en mode Créer : Code, Dessin ou les deux, et Nouvelle fenêtre. */
function ViewSwitch({
  view,
  locked,
  busy,
  onChange,
  onNewWindow
}: {
  view: DesignerView
  /** Pendant le pas à pas, on reste sur le code. */
  locked: boolean
  /** Une boîte de dialogue ou une lecture de fichier est en cours. */
  busy: boolean
  onChange: (view: DesignerView) => void
  onNewWindow: () => void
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
      <button
        type="button"
        className="file-button"
        disabled={busy}
        title="Nouveau programme avec une fenêtre à dessiner"
        onClick={onNewWindow}
      >
        Nouvelle fenêtre
      </button>
    </div>
  )
}

export default ViewSwitch
