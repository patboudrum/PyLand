import type { PythonDetection } from '../../../shared/python'
import type { PythonState } from '../hooks/usePythonDetection'
import { PYTHON_MIN_VERSION } from '../../../shared/python'
import { PYTHON_DOWNLOAD_URL, getInstallGuide } from '../../../shared/installGuide'

/** Petite pastille affichée dans l'en-tête. */
export function PythonBadge({ state }: { state: PythonState }): React.JSX.Element {
  if (state.loading) return <span className="python-badge">Vérification de Python…</span>
  const d = state.detection
  if (d.status === 'ok') {
    const warning = d.tkinter
      ? undefined
      : 'Tkinter n’est pas installé : les fenêtres graphiques ne fonctionneront pas.'
    return (
      <span className="python-badge python-badge-ok" title={warning ?? d.executable}>
        Python {d.version}
        {warning && ' ⚠'}
      </span>
    )
  }
  return <span className="python-badge python-badge-error">Python manquant</span>
}

/** Écran affiché quand Python est absent ou trop ancien. */
export function PythonInstallGuide({
  detection,
  onRecheck
}: {
  detection: PythonDetection
  onRecheck: () => void
}): React.JSX.Element {
  const guide = getInstallGuide(window.api.platform)
  const minimum = `${PYTHON_MIN_VERSION.major}.${PYTHON_MIN_VERSION.minor}`

  return (
    <div className="install-guide">
      <div className="install-guide-card">
        <h1>Il manque Python pour utiliser PyLand</h1>
        {detection.status === 'trop-ancien' ? (
          <p>
            Python {detection.version} est installé, mais PyLand a besoin de Python {minimum} ou
            plus récent.
          </p>
        ) : (
          <p>
            PyLand n’a pas trouvé Python sur cet ordinateur. Il faut Python {minimum} ou plus
            récent.
          </p>
        )}

        <h2>Installation sur {guide.systeme}</h2>
        <ol>
          {guide.etapes.map((etape) => (
            <li key={etape}>{etape}</li>
          ))}
        </ol>
        {guide.commande && <pre className="install-command">{guide.commande}</pre>}

        <p>
          <a href={PYTHON_DOWNLOAD_URL} target="_blank" rel="noreferrer">
            Ouvrir python.org/downloads
          </a>
        </p>
        <button type="button" onClick={onRecheck}>
          Revérifier
        </button>
      </div>
    </div>
  )
}
