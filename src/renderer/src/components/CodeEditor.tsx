import Editor, { type OnMount } from '@monaco-editor/react'
import { useCallback, useEffect, useImperativeHandle, useRef } from 'react'

type MonacoEditor = Parameters<OnMount>[0]
type MonacoApi = Parameters<OnMount>[1]
type DecorationsCollection = ReturnType<MonacoEditor['createDecorationsCollection']>

export interface CodeEditorHandle {
  /** Place le curseur au début d'une ligne et y amène la vue. */
  goToLine: (line: number) => void
  /**
   * Sépare ce qui précède de ce qui suit dans l'historique (Ctrl+Z). À appeler juste avant de
   * remplacer le texte de l'extérieur (Recommencer) : sinon Monaco fusionne ce remplacement avec la
   * dernière frappe et Ctrl+Z ferait perdre un mot de plus.
   */
  markUndoPoint: () => void
}

interface CodeEditorProps {
  value: string
  onChange: (value: string) => void
  /** Change à chaque nouveau document : l'éditeur crée alors un nouveau texte, avec un historique (Ctrl+Z) vierge. */
  documentId: number
  /** Ligne à surligner en rouge (l'erreur du dernier programme), ou null. */
  errorLine?: number | null
  /** Ligne qui va s'exécuter (pas à pas), surlignée en jaune, ou null. */
  stepLine?: number | null
  /** Vrai pendant le pas à pas : le code affiché doit rester celui qui s'exécute. */
  readOnly?: boolean
  ref?: React.Ref<CodeEditorHandle>
}

function CodeEditor({
  value,
  onChange,
  documentId,
  errorLine = null,
  stepLine = null,
  readOnly = false,
  ref
}: CodeEditorProps): React.JSX.Element {
  const editorRef = useRef<MonacoEditor | null>(null)
  const monacoRef = useRef<MonacoApi | null>(null)
  const decorationsRef = useRef<DecorationsCollection | null>(null)

  // Surligne une ligne : l'erreur en rouge, la ligne du pas à pas en jaune (fond, trait dans la
  // marge, repère dans la règle de droite). Jamais les deux : l'erreur n'arrive qu'à la fin.
  const highlight = useCallback((line: number | null, kind: 'error' | 'step'): void => {
    const editor = editorRef.current
    const monaco = monacoRef.current
    if (!editor || !monaco) return
    decorationsRef.current?.clear()
    decorationsRef.current = null
    if (line === null) return
    decorationsRef.current = editor.createDecorationsCollection([
      {
        range: new monaco.Range(line, 1, line, 1),
        options: {
          isWholeLine: true,
          className: `${kind}-line`,
          linesDecorationsClassName: `${kind}-line-gutter`,
          overviewRuler: {
            color: kind === 'error' ? '#f14c4c' : '#e2b93d',
            position: monaco.editor.OverviewRulerLane.Full
          }
        }
      }
    ])
    // On amène la ligne à l'écran sans déplacer le curseur ni prendre le focus.
    editor.revealLineInCenterIfOutsideViewport(line)
  }, [])

  const line = stepLine ?? errorLine
  const lineKind = stepLine !== null ? 'step' : 'error'
  // `documentId` : un nouveau document crée un nouveau texte, qui n'a pas les repères de l'ancien.
  useEffect(() => {
    highlight(line, lineKind)
  }, [line, lineKind, documentId, highlight])

  useImperativeHandle(
    ref,
    () => ({
      goToLine(line) {
        const editor = editorRef.current
        if (!editor) return
        editor.setPosition({ lineNumber: line, column: 1 })
        editor.revealLineInCenterIfOutsideViewport(line)
        editor.focus()
      },
      markUndoPoint() {
        editorRef.current?.pushUndoStop()
      }
    }),
    []
  )

  return (
    <Editor
      path={`pyland-document-${documentId}`}
      language="python"
      theme="vs-dark"
      value={value}
      onChange={(newValue) => onChange(newValue ?? '')}
      onMount={(editor, monaco) => {
        editorRef.current = editor
        monacoRef.current = monaco
        highlight(line, lineKind)
      }}
      options={{
        fontSize: 16,
        readOnly,
        readOnlyMessage: { value: 'Arrête le programme pour modifier ton code.' },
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
