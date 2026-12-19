/** Coche « leçon réussie », avec un texte pour les lecteurs d'écran. */
function ValidatedMark({ label = 'réussie' }: { label?: string }): React.JSX.Element {
  return (
    <span className="validated-mark" title="Leçon réussie">
      <span aria-hidden="true">✔</span>
      <span className="visually-hidden"> ({label})</span>
    </span>
  )
}

export default ValidatedMark
