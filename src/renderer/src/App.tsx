import { useCallback, useEffect, useRef, useState } from 'react'
import CodeEditor, { type CodeEditorHandle } from './components/CodeEditor'
import LessonPanel from './components/LessonPanel'
import ModeSwitch from './components/ModeSwitch'
import Console from './components/Console'
import { displayName } from '../../shared/document'
import { NO_LESSON_PROGRESS } from '../../shared/progress'
import { DEFAULT_MODE, showsLessonPanel, type AppMode } from '../../shared/mode'
import { PythonBadge, PythonInstallGuide } from './components/PythonStatus'
import { usePythonDetection } from './hooks/usePythonDetection'
import { useDocument } from './hooks/useDocument'
import { useLessons } from './hooks/useLessons'
import { useRun } from './hooks/useRun'
import { useHelp } from './hooks/useHelp'
import { useProgress } from './hooks/useProgress'
import { useVerification } from './hooks/useVerification'
import { errorLineToShow } from '../../shared/runError'
import { VERIFY_SHORTCUT } from '../../shared/verifyDisplay'

function App(): React.JSX.Element {
  const doc = useDocument()
  const lessons = useLessons(doc.startFromText)
  const [mode, setMode] = useState<AppMode>(DEFAULT_MODE)
  const { state, recheck } = usePythonDetection()
  const { state: runState, run, stop, sendInput, clear } = useRun()
  const editorRef = useRef<CodeEditorHandle>(null)
  // Document dont le programme a été lancé en dernier : la ligne fautive n'a de sens que pour lui.
  const [runDocumentId, setRunDocumentId] = useState<number | null>(null)
  const progress = useProgress()
  // Le processus principal note la réussite ; on relit ensuite la progression pour la montrer.
  const verification = useVerification(lessons.current?.id ?? null, () => void progress.reload())
  const currentLessonProgress = lessons.current ? progress.lessons[lessons.current.id] : undefined
  const help = useHelp(
    lessons.current?.id ?? null,
    lessons.current?.hintCount ?? 0,
    progress.loaded ? (currentLessonProgress ?? NO_LESSON_PROGRESS) : null
  )
  const [dismissedWarning, setDismissedWarning] = useState<string | null>(null)

  const needsInstall =
    !state.loading &&
    (state.detection.status === 'absent' || state.detection.status === 'trop-ancien')

  const canRun = !state.loading
  const { code, markSaved, documentId } = doc
  const currentLessonId = lessons.current?.id ?? null
  const errorLine = errorLineToShow(runState.error, runDocumentId, documentId, code)
  const toggleRun = useCallback((): void => {
    if (runState.running) stop()
    else if (canRun) {
      // Si le document a un fichier, le lancement l'enregistre d'abord (enregistrement automatique).
      setRunDocumentId(documentId)
      // La leçon ouverte compte seulement en mode Apprendre : en Créer, le code n'est pas pour elle.
      void run(code, showsLessonPanel(mode) ? currentLessonId : null).then((result) => {
        if (result?.ok && result.file) markSaved(code, result.file.name)
      })
    }
  }, [runState.running, canRun, code, documentId, markSaved, run, stop, mode, currentLessonId])

  // « Revoir la leçon » (dans l'explication d'une erreur) : passe en mode Apprendre et montre la leçon.
  // Si l'élève annule la question « Enregistrer ? », il reste où il était.
  const { open: openLesson, setListOpen, current: currentLesson } = lessons
  const reviewLesson = useCallback(
    async (id: string): Promise<void> => {
      if (currentLesson?.id === id) {
        // Déjà dans l'éditeur : on ne remet pas son code de départ.
        setListOpen(false)
        setMode('apprendre')
      } else if (await openLesson(id)) {
        setMode('apprendre')
      }
    },
    [currentLesson, openLesson, setListOpen]
  )

  // Vérifier : seulement avec une leçon en cours, en mode Apprendre, et si Python est disponible.
  const canVerify = lessons.current !== null && showsLessonPanel(mode) && canRun && !needsInstall
  const { verify, running: verifying } = verification
  const verifyCode = useCallback((): void => {
    if (canVerify && !verifying) void verify(code)
  }, [canVerify, verifying, verify, code])

  // F5 : Exécuter, ou Arrêter si un programme tourne. F6 : Vérifier.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'F5') {
        event.preventDefault()
        toggleRun()
      } else if (event.key === VERIFY_SHORTCUT) {
        event.preventDefault()
        verifyCode()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleRun, verifyCode])

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-title">
          <span>PyLand</span>
          <ModeSwitch mode={mode} onChange={setMode} />
          <span
            className="doc-name"
            title={doc.dirty ? 'Modifications non enregistrées' : undefined}
          >
            {displayName(doc.name)}
            {doc.dirty && <span className="doc-dirty"> ●</span>}
          </span>
        </div>
        <div className="app-actions">
          <button type="button" className="file-button" disabled={doc.busy} onClick={doc.newFile}>
            Nouveau
          </button>
          <button type="button" className="file-button" disabled={doc.busy} onClick={doc.openFile}>
            Ouvrir
          </button>
          <button type="button" className="file-button" disabled={doc.busy} onClick={doc.saveFile}>
            Enregistrer
          </button>
          <button
            type="button"
            className="file-button"
            disabled={doc.busy}
            onClick={doc.saveFileAs}
          >
            Enregistrer sous…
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
      {progress.warning && progress.warning !== dismissedWarning && (
        <div className="progress-warning" role="status">
          <span>{progress.warning}</span>
          <button
            type="button"
            onClick={() => setDismissedWarning(progress.warning)}
            aria-label="Fermer le message"
          >
            ×
          </button>
        </div>
      )}
      {doc.error && (
        <div className="file-error" role="alert">
          <span>{doc.error}</span>
          <button type="button" onClick={doc.clearError} aria-label="Fermer le message">
            ×
          </button>
        </div>
      )}
      <div className="app-body">
        <LessonPanel
          lessons={lessons}
          visible={showsLessonPanel(mode)}
          verification={verification}
          help={help}
          canVerify={canVerify}
          onVerify={verifyCode}
          validated={progress.validated}
        />
        <div className="app-main">
          <div className="app-editor">
            <CodeEditor
              ref={editorRef}
              value={doc.code}
              onChange={doc.setCode}
              documentId={doc.documentId}
              errorLine={errorLine}
            />
          </div>
          <Console
            state={runState}
            onClear={clear}
            onInput={sendInput}
            onGoToLine={(line) => editorRef.current?.goToLine(line)}
            onOpenLesson={(id) => void reviewLesson(id)}
            visibleLessonId={showsLessonPanel(mode) ? currentLessonId : null}
          />
        </div>
      </div>
      {needsInstall && <PythonInstallGuide detection={state.detection} onRecheck={recheck} />}
    </div>
  )
}

export default App
