import { useState } from 'react'
import CodeEditor from './components/CodeEditor'
import { PythonBadge, PythonInstallGuide } from './components/PythonStatus'
import { usePythonDetection } from './hooks/usePythonDetection'
import { useRun } from './hooks/useRun'

const CODE_DE_DEPART = 'print("Bonjour PyLand")\n'

function App(): React.JSX.Element {
  const [code, setCode] = useState(CODE_DE_DEPART)
  const { state, recheck } = usePythonDetection()
  const { state: runState, run } = useRun()

  const needsInstall =
    !state.loading &&
    (state.detection.status === 'absent' || state.detection.status === 'trop-ancien')

  return (
    <div className="app">
      <header className="app-header">
        <span>PyLand</span>
        <button
          type="button"
          className="run-button"
          disabled={runState.running || state.loading}
          onClick={() => run(code)}
        >
          ▶ Exécuter
        </button>
        <PythonBadge state={state} />
      </header>
      <div className="app-editor">
        <CodeEditor value={code} onChange={setCode} />
      </div>
      {/* Zone de sortie provisoire : la vraie console arrive en sous-étape 2B. */}
      <pre className="run-output">
        {runState.startError && <span className="out-stderr">{runState.startError}</span>}
        {runState.output.map((chunk, i) => (
          <span key={i} className={chunk.stream === 'stderr' ? 'out-stderr' : undefined}>
            {chunk.text}
          </span>
        ))}
        {runState.exit && (
          <span className="out-info">
            {'\n'}
            {runState.exit.error
              ? `Python n’a pas pu démarrer : ${runState.exit.error}`
              : `[Terminé, code de sortie ${runState.exit.exitCode ?? runState.exit.signal}]`}
          </span>
        )}
      </pre>
      {needsInstall && <PythonInstallGuide detection={state.detection} onRecheck={recheck} />}
    </div>
  )
}

export default App
