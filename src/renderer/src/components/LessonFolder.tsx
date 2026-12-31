/** Rappelle que la leçon a son propre dossier, et permet de l'ouvrir pour voir ses fichiers. */
function LessonFolder({
  files,
  error,
  onOpen
}: {
  /** Fichiers fournis avec la leçon. */
  files: string[]
  error: string | null
  onOpen: () => void
}): React.JSX.Element {
  return (
    <section className="lesson-folder" aria-label="Dossier de la leçon">
      <p>
        Dans cette leçon, ton programme lit et écrit ses fichiers dans un dossier à lui.
        {files.length > 0 && ` Il contient déjà : ${files.join(', ')}.`}
      </p>
      <button type="button" className="help-button" onClick={onOpen}>
        Ouvrir le dossier
      </button>
      {error && (
        <p className="lesson-error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}

export default LessonFolder
