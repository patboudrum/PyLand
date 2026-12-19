import { describeOutcome, VERIFY_SHORTCUT } from '../../../shared/verifyDisplay'
import type { VerificationApi } from '../hooks/useVerification'

/** Bas du panneau de leçon : bouton Vérifier (ou Annuler) et message sur le résultat. */
function LessonVerify({
  verification,
  canVerify,
  onVerify
}: {
  verification: VerificationApi
  /** Faux si Python manque, ou en cours de détection. */
  canVerify: boolean
  onVerify: () => void
}): React.JSX.Element {
  const { running, slow, result, failure, cancel } = verification
  const banner = running ? null : describeOutcome(result, failure)

  return (
    <div className="lesson-verify">
      {/* Zone annoncée par les lecteurs d'écran à chaque changement. */}
      <div aria-live="polite">
        {running && (
          <p className="verify-banner verify-banner-info">
            Vérification en cours…
            {slow && (
              <span className="verify-slow">
                {' '}
                La première fois, PyLand prépare la correction automatique : cela prend une dizaine
                de secondes.
              </span>
            )}
          </p>
        )}
        {banner && (
          <div className={`verify-banner verify-banner-${banner.tone}`}>
            <p>{banner.text}</p>
            {banner.detail && (
              <details>
                <summary>Détail technique</summary>
                <pre>{banner.detail}</pre>
              </details>
            )}
          </div>
        )}
      </div>
      {running ? (
        <button type="button" className="verify-button verify-button-cancel" onClick={cancel}>
          Annuler la vérification
        </button>
      ) : (
        <button
          type="button"
          className="verify-button"
          disabled={!canVerify}
          title={`Vérifier mon code (${VERIFY_SHORTCUT})`}
          onClick={onVerify}
        >
          ✔ Vérifier <span className="verify-shortcut">{VERIFY_SHORTCUT}</span>
        </button>
      )}
    </div>
  )
}

export default LessonVerify
