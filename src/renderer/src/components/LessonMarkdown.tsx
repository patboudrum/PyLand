import Markdown, { type Components } from 'react-markdown'

// Le texte d'une leçon vient d'un fichier qui peut être écrit par un tiers (enseignant, contributeur) :
// - le HTML brut n'est jamais affiché (`skipHtml`) ;
// - les liens ne sont pas cliquables (un clic ne doit jamais faire quitter la page de PyLand) ;
// - les images sont ignorées pour l'instant.
const components: Components = {
  a: ({ children }) => <span className="md-link">{children}</span>,
  img: () => null
}

/** Texte de leçon (Markdown) affiché dans le panneau. */
function LessonMarkdown({ text }: { text: string }): React.JSX.Element {
  return (
    <div className="lesson-md">
      <Markdown skipHtml components={components}>
        {text}
      </Markdown>
    </div>
  )
}

export default LessonMarkdown
