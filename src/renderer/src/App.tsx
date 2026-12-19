import { useCallback, useEffect, useRef, useState } from 'react'
import CodeEditor from './components/CodeEditor'
import Console from './components/Console'
import { PythonBadge, PythonInstallGuide } from './components/PythonStatus'
import { usePythonDetection } from './hooks/usePythonDetection'
import { useFiles } from './hooks/useFiles'
import { useRun } from './hooks/useRun'

const CODE_DE_DEPART = 'print("Bonjour PyLand")\n'

function App(): React.JSX.Element {
  const [code, setCode] = useState(CODE_DE_DEPART)
  const codeRef = useRef(code)
  useEffect(() => {
    codeRef.current = code
  }, [code])
  const getCode = useCallback(() => codeRef.current, [])
  const files = useFiles(getCode, setCode)
  const { state, recheck } = usePythonDetection()
  const { state: runState, run, stop, sendInput, clear } = useRun()

  const needsInstall =
    !state.loading &&
    (state.detection.status === 'absent' || state.detection.status === 'trop-ancien')

  const canRun = !state.loading
  const toggleRun = useCallback((): void => {
    if (runState.running) stop()
    else if (canRun) run(code)
  }, [runState.running, canRun, code, run, stop])

  // F5 : Exécuter, ou Arrêter si un programme tourne.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'F5') {
        event.preventDefault()
        toggleRun()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleRun])

  return (
    <div className="app">
      <header className="app-header">
        <span>PyLand</span>
        <div className="app-actions">
          <button
            type="button"
            className="file-button"
            disabled={files.busy}
            onClick={files.openFile}
          >
            Ouvrir
          </button>
          <button
            type="button"
            className="file-button"
            disabled={files.busy}
            onClick={files.saveFile}
          >
            Enregistrer
          </button>
          <button
            type="button"
            className={runState.running ? 'run-button run-button-stop' : 'run-button'}
            disabled={!runState.running && !canRun}
            onClick={toggleRun}
          >
            {runState.running ? '■ Arrêter' : '▶ Exécuter'}
          </button>
        </div>
        <PythonBadge state={state} />
      </header>
      {files.error && (
        <div className="file-error" role="alert">
          <span>{files.error}</span>
          <button type="button" onClick={files.clearError} aria-label="Fermer le message">
            ×
          </button>
        </div>
      )}
      <div className="app-editor">
        <CodeEditor value={code} onChange={setCode} />
      </div>
      <Console state={runState} onClear={clear} onInput={sendInput} />
      {needsInstall && <PythonInstallGuide detection={state.detection} onRecheck={recheck} />}
    </div>
  )
}

export default App
