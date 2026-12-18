import Editor from '@monaco-editor/react'

interface CodeEditorProps {
  value: string
  onChange: (value: string) => void
}

function CodeEditor({ value, onChange }: CodeEditorProps): React.JSX.Element {
  return (
    <Editor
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
        scrollBeyondLastLine: false
      }}
    />
  )
}

export default CodeEditor
