import { useState } from 'react'
import CodeEditor from './components/CodeEditor'
import { PythonBadge, PythonInstallGuide } from './components/PythonStatus'
import { usePythonDetection } from './hooks/usePythonDetection'

const CODE_DE_DEPART = 'print("Bonjour PyLand")\n'

function App(): React.JSX.Element {
  const [code, setCode] = useState(CODE_DE_DEPART)
  const { state, recheck } = usePythonDetection()

  const needsInstall =
    !state.loading &&
    (state.detection.status === 'absent' || state.detection.status === 'trop-ancien')

  return (
    <div className="app">
      <header className="app-header">
        <span>PyLand</span>
        <PythonBadge state={state} />
      </header>
      <div className="app-editor">
        <CodeEditor value={code} onChange={setCode} />
      </div>
      {needsInstall && <PythonInstallGuide detection={state.detection} onRecheck={recheck} />}
    </div>
  )
}

export default App
