import Markdown, { type Components } from 'react-markdown'

// Le texte d'une leçon vient d'un fichier qui peut être écrit par un tiers (enseignant, contributeur) :
// - le HTML brut n'est jamais affiché (`skipHtml`) ;
// - les liens ne sont pas cliquables (un clic ne doit jamais faire quitter la page de PyLand) ;
// - les images sont ignorées pour l'instant.
const components: Components = {
  a: ({ children }) => <span className="md-link">{children}</span>,
  img: () => null
}

/** Texte Markdown d'une leçon (ou d'une explication d'erreur), avec les mêmes protections. */
function LessonMarkdown({
  text,
  className = ''
}: {
  text: string
  /** Classe en plus de `lesson-md` (pour adapter la présentation à l'endroit où le texte s'affiche). */
  className?: string
}): React.JSX.Element {
  return (
    <div className={className ? `lesson-md ${className}` : 'lesson-md'}>
      <Markdown skipHtml components={components}>
        {text}
      </Markdown>
    </div>
  )
}

export default LessonMarkdown
