/** Coche « leçon réussie » (ou chapitre terminé), avec un texte pour les lecteurs d'écran. */
function ValidatedMark({
  label = 'réussie',
  title = 'Leçon réussie'
}: {
  label?: string
  title?: string
}): React.JSX.Element {
  return (
    <span className="validated-mark" title={title}>
      <span aria-hidden="true">✔</span>
      <span className="visually-hidden"> ({label})</span>
    </span>
  )
}

export default ValidatedMark
