import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import CodeEditor, { type CodeEditorHandle } from './components/CodeEditor'
import LessonPanel from './components/LessonPanel'
import ModeSwitch from './components/ModeSwitch'
import RunControls from './components/RunControls'
import StepBar from './components/StepBar'
import VariablesPanel from './components/VariablesPanel'
import DesignerPanel from './components/designer/DesignerPanel'
import { NewWindowDialog, LostNamesDialog } from './components/designer/DesignerDialogs'
import ViewSwitch from './components/designer/ViewSwitch'
import Console from './components/Console'
import FileDialog from './components/FileDialog'
import UnsavedDialog from './components/UnsavedDialog'
import ResetDialog from './components/ResetDialog'
import { countLearningDays, localDay } from '../../shared/learningDays'
import { displayName } from '../../shared/document'
import { lessonFolderToUse } from '../../shared/lessonFolder'
import { NO_LESSON_PROGRESS, NO_STAGE_HELP } from '../../shared/progress'
import { currentStage, passedStages } from '../../shared/stages'
import { showsLessonPanel, type AppMode } from '../../shared/mode'
import { canRestart, lessonToResume, resolveMode } from '../../shared/resume'
import { PythonBadge, PythonInstallGuide } from './components/PythonStatus'
import { usePythonDetection } from './hooks/usePythonDetection'
import { useHistoryKeys } from './hooks/useHistoryKeys'
import type { HistoryAction } from '../../shared/historyKeys'
import { useDesigner, type DesignerView } from './hooks/useDesigner'
import { linesOfPart } from '../../shared/designer/program'
import { useDocument } from './hooks/useDocument'
import { useLessonDraft, type DraftTarget } from './hooks/useLessonDraft'
import { useLessonFolder } from './hooks/useLessonFolder'
import { useLessons } from './hooks/useLessons'
import { useRun } from './hooks/useRun'
import { useHelp } from './hooks/useHelp'
import { useProgress } from './hooks/useProgress'
import { useToolUnlock } from './hooks/useToolUnlock'
import { useVerification } from './hooks/useVerification'
import { errorLineToShow } from '../../shared/runError'
import { isToolUnlocked, isToolVisible, type ToolId } from '../../shared/tools'
import { STEP_SHORTCUT, stepLineToShow } from '../../shared/stepDisplay'
import { VERIFY_SHORTCUT } from '../../shared/verifyDisplay'

function App(): React.JSX.Element {
  const doc = useDocument()
  const progress = useProgress()
  const lessons = useLessons(doc.startFromText, progress.reload)
  // Mode : le choix de cette session, sinon celui du dernier lancement (étape 7C), sinon Apprendre.
  const [modeChoice, setModeChoice] = useState<AppMode | null>(null)
  const mode = resolveMode(modeChoice, progress.mode)
  const changeMode = useCallback((next: AppMode): void => {
    setModeChoice(next)
    void window.api.setMode(next).catch(() => undefined) // un échec n'a pas d'importance pour l'élève
  }, [])
  const { state, recheck } = usePythonDetection()
  const { state: runState, run, step, stepOver, resume, stop, sendInput, clear } = useRun()
  const editorRef = useRef<CodeEditorHandle>(null)
  // Document dont le programme a été lancé en dernier : la ligne fautive n'a de sens que pour lui.
  const [runDocumentId, setRunDocumentId] = useState<number | null>(null)
  // Le processus principal note la réussite ; on relit ensuite la progression pour la montrer.
  const verification = useVerification(lessons.current?.id ?? null, () => void progress.reload())
  const currentLessonProgress = lessons.current ? progress.lessons[lessons.current.id] : undefined
  // Projet guidé : étapes réussies, et étape en cours (null pour une leçon ordinaire).
  const stages = lessons.current?.stages ?? null
  const stagesPassed = stages ? passedStages(stages, currentLessonProgress, verification.result) : 0
  const stage = stages ? currentStage(stages, stagesPassed) : null
  const savedHelp =
    stage === null
      ? (currentLessonProgress ?? NO_LESSON_PROGRESS)
      : (currentLessonProgress?.stageHelp?.[stage] ?? NO_STAGE_HELP)
  const help = useHelp(
    lessons.current?.id ?? null,
    stage,
    lessons.current?.hintCount ?? 0,
    progress.loaded ? savedHelp : null
  )
  const [dismissedWarning, setDismissedWarning] = useState<string | null>(null)

  const needsInstall =
    !state.loading &&
    (state.detection.status === 'absent' || state.detection.status === 'trop-ancien')

  const canRun = !state.loading
  const { code, markSaved, documentId } = doc
  // Pas à pas : visible en mode Créer, ou une fois débloqué par sa leçon (étape 11). Si les leçons
  // ne peuvent pas être lues, il reste visible.
  const chapters = lessons.catalog?.chapters ?? (lessons.error !== null ? [] : null)
  const unlocked = (tool: ToolId): boolean | null =>
    progress.loaded && chapters !== null ? isToolUnlocked(tool, chapters, progress.lessons) : null
  const stepUnlocked = unlocked('pas-a-pas')
  const showSteps = isToolVisible(mode, stepUnlocked)
  const { announced: stepAnnounced, dismiss: dismissStepAnnouncement } = useToolUnlock(stepUnlocked)
  const currentLessonId = lessons.current?.id ?? null
  const lessonFolder = useLessonFolder(currentLessonId)
  const folderLessonId = lessonFolderToUse({
    mode,
    lessonId: currentLessonId,
    isLessonDocument: lessons.lessonDocumentId === documentId,
    documentName: doc.name
  })
  const errorLine = errorLineToShow(runState.error, runDocumentId, documentId, code)
  const stepLine = stepLineToShow(runState.step, runDocumentId, documentId)
  // Pendant le pas à pas, le code à l'écran doit rester celui qui s'exécute.
  const codeLocked = runState.step !== null && runDocumentId === documentId
  const start = useCallback(
    (stepByStep: boolean): void => {
      if (!canRun) return
      if (stepByStep) dismissStepAnnouncement()
      // Si le document a un fichier, le lancement l'enregistre d'abord (enregistrement automatique).
      setRunDocumentId(documentId)
      // La leçon ouverte compte seulement en mode Apprendre : en Créer, le code n'est pas pour elle.
      void run(
        code,
        showsLessonPanel(mode) ? currentLessonId : null,
        folderLessonId,
        stepByStep ? (editorRef.current?.getBreakpoints() ?? []) : null
      ).then((result) => {
        if (result?.ok && result.file) markSaved(code, result.file.name)
      })
    },
    [
      canRun,
      dismissStepAnnouncement,
      code,
      documentId,
      markSaved,
      run,
      mode,
      currentLessonId,
      folderLessonId,
      setRunDocumentId
    ]
  )
  const toggleRun = useCallback((): void => {
    if (runState.running) stop()
    else start(false)
  }, [runState.running, stop, start])
  const stepPhase = runState.step?.phase ?? null
  const startOrStep = useCallback((): void => {
    if (runState.running) {
      if (stepPhase === 'pause') step()
    } else if (showSteps) start(true)
  }, [runState.running, stepPhase, showSteps, start, step])

  // Concepteur d'interface (étape 16B) : visible en mode Créer, ou une fois débloqué par sa leçon.
  const designUnlocked = unlocked('concepteur')
  const { announced: designAnnounced, dismiss: dismissDesignAnnouncement } =
    useToolUnlock(designUnlocked)
  const { setCode: setDocumentCode } = doc
  const replaceCode = useCallback(
    (next: string, continuing: boolean): void => {
      if (!editorRef.current?.replaceText(next, continuing)) setDocumentCode(next)
    },
    [setDocumentCode]
  )
  // L'éditeur vient peut-être d'apparaître : on le laisse prendre sa taille avant d'y aller.
  const editLine = useCallback((line: number): void => {
    setTimeout(() => editorRef.current?.goToLine(line, true), 100)
  }, [])
  const designer = useDesigner({
    code,
    documentId,
    startFromText: doc.startFromText,
    replaceCode,
    editLine
  })
  // Choix de la bibliothèque d'une nouvelle fenêtre : l'affichage à montrer ensuite, ou null.
  const [choosingLibrary, setChoosingLibrary] = useState<DesignerView | null>(null)
  const hasDesign = designer.result.status !== 'absente'
  // En mode Apprendre, seulement pour un programme qui contient une fenêtre dessinée : créer une
  // fenêtre ouvre un nouveau programme, et ferait quitter la leçon.
  const canCreateDesign = mode === 'creer'
  const canDesign = isToolVisible(mode, designUnlocked) && (canCreateDesign || hasDesign)
  // Pendant le pas à pas, c'est le code qu'on suit.
  const showDesign = canDesign && hasDesign && designer.view !== 'code' && !codeLocked
  const showBoth = showDesign && designer.view === 'deux'
  const { selection, clearMessage } = designer
  // Annuler, rétablir : un seul historique, celui du code, que l'on dessine ou que l'on écrive.
  const [history, setHistory] = useState({ canUndo: false, canRedo: false })
  const onHistoryChange = useCallback(
    (canUndo: boolean, canRedo: boolean): void =>
      setHistory((old) =>
        old.canUndo === canUndo && old.canRedo === canRedo ? old : { canUndo, canRedo }
      ),
    []
  )
  const changeHistory = useCallback(
    (action: HistoryAction): void => {
      clearMessage()
      editorRef.current?.history(action)
    },
    [clearMessage]
  )
  useHistoryKeys(showDesign, changeHistory)
  const designLines = useMemo(
    () => (showBoth ? linesOfPart(code, selection) : undefined),
    [showBoth, code, selection]
  )
  const showLine = (line: number): void => {
    if (!showDesign || showBoth) {
      editorRef.current?.goToLine(line)
      return
    }
    designer.showView('code')
    // L'éditeur était caché : il faut le laisser reprendre sa taille avant d'y chercher la ligne.
    setTimeout(() => editorRef.current?.goToLine(line), 100)
  }

  // « Revoir la leçon » (dans l'explication d'une erreur) : passe en mode Apprendre et montre la leçon.
  // Si l'élève annule la question « Enregistrer ? », il reste où il était.
  const { open: openLesson, setListOpen, current: currentLesson } = lessons
  const reviewLesson = useCallback(
    async (id: string): Promise<void> => {
      if (currentLesson?.id === id) {
        // Déjà dans l'éditeur : on ne remet pas son code de départ.
        setListOpen(false)
        changeMode('apprendre')
      } else if (await openLesson(id)) {
        changeMode('apprendre')
      }
    },
    [currentLesson, openLesson, setListOpen, changeMode]
  )

  // Brouillon : tant que l'éditeur contient le travail de la leçon en cours, son code est enregistré
  // (après une courte pause de frappe) pour être retrouvé au prochain lancement.
  const lessonDocumentActive = currentLesson !== null && lessons.lessonDocumentId === documentId
  const draftLessonId = lessonDocumentActive ? currentLesson.id : null
  const draftStartCode = lessonDocumentActive ? currentLesson.startCode : ''
  const draftTarget = useMemo<DraftTarget | null>(
    () =>
      draftLessonId === null
        ? null
        : {
            lessonId: draftLessonId,
            startCode: draftStartCode,
            key: `${draftLessonId}#${documentId}`
          },
    [draftLessonId, draftStartCode, documentId]
  )
  const discardDraft = useLessonDraft(draftTarget, code)

  // Recommencer : remet le code de départ dans le document de la leçon (annulable avec Ctrl+Z), et
  // les fichiers fournis avec elle dans leur état d'origine (les autres ne sont pas touchés).
  const { setCode } = doc
  const { restoreFiles } = lessonFolder
  const hasProvidedFiles = (currentLesson?.folder?.files.length ?? 0) > 0
  const restartLesson = useCallback((): void => {
    if (draftLessonId === null) return
    editorRef.current?.markUndoPoint()
    editorRef.current?.clearBreakpoints()
    setCode(draftStartCode)
    if (hasProvidedFiles) void restoreFiles()
  }, [draftLessonId, draftStartCode, setCode, hasProvidedFiles, restoreFiles])

  // Réinitialiser la progression (après confirmation) : tout ce que l'interface garde en mémoire sur
  // les leçons est aussi oublié. Un fichier enregistré par l'élève reste ouvert dans l'éditeur.
  const [reset, setReset] = useState<{ busy: boolean; error: string | null } | null>(null)
  const { discardDocument, name: documentName } = doc
  const { close: closeLesson } = lessons
  const { reset: resetHelp } = help
  const { cancel: cancelVerification } = verification
  const { reload: reloadProgress } = progress
  const resetProgress = async (): Promise<void> => {
    setReset({ busy: true, error: null })
    // Rien ne doit réécrire la progression après son effacement.
    cancelVerification()
    discardDraft()
    const done = await window.api.resetProgress().catch(() => false)
    if (!done) {
      setReset({ busy: false, error: 'La progression n’a pas pu être effacée. Réessaie.' })
      return
    }
    if (lessonDocumentActive && documentName === null) await discardDocument()
    closeLesson()
    resetHelp()
    await reloadProgress()
    setReset(null)
  }

  // Reprise au lancement : la dernière leçon est rouverte (avec son brouillon et ses indices).
  const lessonIds = useMemo(
    () => lessons.catalog?.chapters.flatMap((c) => c.lessons.map((l) => l.id)) ?? null,
    [lessons.catalog]
  )
  const resumeId = lessonToResume({
    progressLoaded: progress.loaded,
    lessonIds,
    lastLessonId: progress.lastLessonId,
    mode,
    alreadyStarted: currentLesson !== null || documentId !== 0 || doc.dirty
  })
  // La décision est prise une seule fois, dès que la progression et la liste des leçons sont lues :
  // passer ensuite de Créer à Apprendre ne rouvre jamais une leçon de force.
  const resumeChecked = useRef(false)
  const dataReady = progress.loaded && lessonIds !== null
  useEffect(() => {
    if (resumeChecked.current || !dataReady) return
    resumeChecked.current = true
    if (resumeId !== null) void Promise.resolve().then(() => openLesson(resumeId))
  }, [dataReady, resumeId, openLesson])

  // Vérifier : seulement avec une leçon en cours, en mode Apprendre, et si Python est disponible.
  const canVerify = lessons.current !== null && showsLessonPanel(mode) && canRun && !needsInstall
  const { verify, running: verifying } = verification
  const verifyCode = useCallback((): void => {
    if (canVerify && !verifying) void verify(code)
  }, [canVerify, verifying, verify, code])

  // F5 : Exécuter, ou Arrêter si un programme tourne. F6 : Vérifier.
  // F10 : Pas à pas, puis Ligne suivante.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'F5') {
        event.preventDefault()
        toggleRun()
      } else if (event.key === VERIFY_SHORTCUT) {
        event.preventDefault()
        verifyCode()
      } else if (event.key === STEP_SHORTCUT) {
        event.preventDefault()
        startOrStep()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleRun, verifyCode, startOrStep])

  // Le dernier mode et la dernière leçon sont connus après quelques millisecondes : on attend plutôt
  // que d'afficher un instant la mauvaise disposition.
  if (!progress.loaded) return <div className="app" />

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-title">
          <span>PyLand</span>
          <ModeSwitch mode={mode} onChange={changeMode} />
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
          <RunControls
            running={runState.running}
            canRun={canRun}
            showSteps={showSteps}
            onToggleRun={toggleRun}
            onStartSteps={() => start(true)}
          />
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
      {stepAnnounced && showsLessonPanel(mode) && (
        <div className="tool-unlocked" role="status">
          <span>
            Nouvel outil : <strong>Pas à pas</strong> ({STEP_SHORTCUT}), à côté d’Exécuter. Il fait
            avancer ton programme une ligne à la fois.
          </span>
          <button type="button" onClick={dismissStepAnnouncement} aria-label="Fermer le message">
            ×
          </button>
        </div>
      )}
      {designAnnounced && showsLessonPanel(mode) && (
        <div className="tool-unlocked" role="status">
          <span>
            Nouvel outil : le <strong>concepteur</strong>. Il dessine une fenêtre et écrit son code
            à ta place. En mode Créer, commence par <strong>Nouvelle fenêtre</strong>.
          </span>
          <button type="button" onClick={dismissDesignAnnouncement} aria-label="Fermer le message">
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
          progress={progress.lessons}
          lastLessonId={progress.lastLessonId}
          learningDays={countLearningDays(progress.learningDays, localDay(new Date()))}
          badges={progress.badges}
          stagesPassed={stagesPassed}
          canRestart={
            !codeLocked &&
            canRestart(code, currentLesson?.startCode ?? '', lessonDocumentActive, hasProvidedFiles)
          }
          folder={lessonFolder}
          onRestart={restartLesson}
          onReset={() => setReset({ busy: false, error: null })}
        />
        <div className="app-main">
          {stepPhase && (
            <StepBar phase={stepPhase} onStep={step} onStepOver={stepOver} onResume={resume} />
          )}
          {canDesign && (
            <ViewSwitch
              view={showDesign ? designer.view : 'code'}
              locked={codeLocked}
              busy={doc.busy}
              // Un programme sans fenêtre dessinée n'a rien à montrer : on propose d'en créer une.
              onChange={(next) =>
                next !== 'code' && !hasDesign ? setChoosingLibrary(next) : designer.showView(next)
              }
              history={showDesign ? history : null}
              onHistory={changeHistory}
              onNewWindow={
                canCreateDesign ? () => setChoosingLibrary(showBoth ? 'deux' : 'dessin') : undefined
              }
            />
          )}
          <div className={showBoth ? 'app-work app-work-both' : 'app-work'}>
            {showDesign && <DesignerPanel designer={designer} onShowLine={showLine} />}
            <div
              className={showDesign && !showBoth ? 'app-editor app-editor-hidden' : 'app-editor'}
            >
              <CodeEditor
                ref={editorRef}
                value={doc.code}
                onChange={doc.setCode}
                documentId={doc.documentId}
                errorLine={errorLine}
                stepLine={stepLine}
                designLines={designLines}
                onHistoryChange={onHistoryChange}
                readOnly={codeLocked}
                showBreakpointMargin={showSteps || stepPhase !== null}
                onBreakpointsChange={(lines) => {
                  if (codeLocked) void window.api.setBreakpoints(lines)
                }}
              />
            </div>
            {runState.step && <VariablesPanel step={runState.step} />}
          </div>
          <Console
            state={runState}
            onClear={clear}
            onInput={sendInput}
            onGoToLine={showLine}
            onOpenLesson={(id) => void reviewLesson(id)}
            visibleLessonId={showsLessonPanel(mode) ? currentLessonId : null}
          />
        </div>
      </div>
      {doc.unsavedName !== null && (
        <UnsavedDialog name={doc.unsavedName} onAnswer={doc.answerUnsaved} />
      )}
      {choosingLibrary !== null && (
        <NewWindowDialog
          onCancel={() => setChoosingLibrary(null)}
          onChoose={(library) => {
            setChoosingLibrary(null)
            void designer.create(library, choosingLibrary)
          }}
        />
      )}
      {designer.pendingChange && (
        <LostNamesDialog pending={designer.pendingChange} onAnswer={designer.answerChange} />
      )}
      {reset !== null && (
        <ResetDialog
          busy={reset.busy}
          error={reset.error}
          onCancel={() => {
            if (!reset.busy) setReset(null)
          }}
          onConfirm={() => void resetProgress()}
        />
      )}
      <FileDialog />
      {needsInstall && <PythonInstallGuide detection={state.detection} onRecheck={recheck} />}
    </div>
  )
}

export default App
