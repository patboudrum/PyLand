import { describeNewBadges } from '../../../shared/badges'
import { VERIFY_SHORTCUT, type VerifyBanner } from '../../../shared/verifyDisplay'
import type { VerificationApi } from '../hooks/useVerification'

/** Bas du panneau de leçon : bouton Vérifier (ou Annuler) et message sur le résultat. */
function LessonVerify({
  verification,
  banner: outcome,
  canVerify,
  onVerify
}: {
  verification: VerificationApi
  /** Message sur le résultat de la dernière vérification (null : rien à dire). */
  banner: VerifyBanner | null
  /** Faux si Python manque, ou en cours de détection. */
  canVerify: boolean
  onVerify: () => void
}): React.JSX.Element {
  const { running, slow, cancel } = verification
  const banner = running ? null : outcome
  const badgesText = describeNewBadges(verification.newBadges)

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
            {badgesText !== null && <p className="verify-badges">{badgesText}</p>}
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
