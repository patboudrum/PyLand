import Editor from '@monaco-editor/react'

interface CodeEditorProps {
  value: string
  onChange: (value: string) => void
  /** Change à chaque nouveau document : l'éditeur crée alors un nouveau texte, avec un historique (Ctrl+Z) vierge. */
  documentId: number
}

function CodeEditor({ value, onChange, documentId }: CodeEditorProps): React.JSX.Element {
  return (
    <Editor
      path={`pyland-document-${documentId}`}
      language="python"
      theme="vs-dark"
      value={value}
      onChange={(newValue) => onChange(newValue ?? '')}
      options={{
        fontSize: 16,
        minimap: { enabled: false },
        automaticLayout: true,
        tabSize: 4,
        insertSpaces: true,
        scrollBeyondLastLine: false,
        // Les suggestions viennent de Pyright (qui connaît Python), pas des mots déjà tapés.
        wordBasedSuggestions: 'off',
        quickSuggestions: { other: true, comments: false, strings: false },
        suggestOnTriggerCharacters: true
      }}
    />
  )
}

export default CodeEditor
