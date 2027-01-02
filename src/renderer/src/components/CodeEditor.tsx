import Editor, { type OnMount } from '@monaco-editor/react'
import { useCallback, useEffect, useImperativeHandle, useRef } from 'react'
import type { HistoryAction } from '../../../shared/historyKeys'
import { textChange } from '../../../shared/textChange'
import { canHoldBreakpoint, MAX_BREAKPOINTS } from '../../../shared/stepDisplay'

type MonacoEditor = Parameters<OnMount>[0]
type MonacoApi = Parameters<OnMount>[1]
type DecorationsCollection = ReturnType<MonacoEditor['createDecorationsCollection']>

export interface CodeEditorHandle {
  /** Place le curseur au début (ou à la fin) d'une ligne et y amène la vue. */
  goToLine: (line: number, atEnd?: boolean) => void
  /**
   * Sépare ce qui précède de ce qui suit dans l'historique (Ctrl+Z). À appeler juste avant de
   * remplacer le texte de l'extérieur (Recommencer) : sinon Monaco fusionne ce remplacement avec la
   * dernière frappe et Ctrl+Z ferait perdre un mot de plus.
   */
  markUndoPoint: () => void
  /**
   * Remplace le texte en ne touchant que la partie différente : les points d'arrêt et le curseur
   * restent à leur place, et Ctrl+Z annule ce seul changement. Faux si l'éditeur n'est pas prêt.
   */
  replaceText: (text: string, continuing?: boolean) => boolean
  /** Annule ou rétablit la dernière modification, comme Ctrl+Z et Ctrl+Y dans le code. */
  history: (action: HistoryAction) => void
  /** Lignes des points d'arrêt (ils suivent le texte quand l'élève modifie son code). */
  getBreakpoints: () => number[]
  /** À appeler quand tout le texte est remplacé : les points d'arrêt n'ont plus de sens. */
  clearBreakpoints: () => void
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
  /** Lignes de ce qui est choisi dans le dessin, allumées en bleu. */
  designLines?: readonly number[]
  /** Vrai pendant le pas à pas : le code affiché doit rester celui qui s'exécute. */
  readOnly?: boolean
  /** Montre la marge des points d'arrêt (outil débloqué, étape 11). */
  showBreakpointMargin?: boolean
  /** Appelé quand l'élève pose ou retire un point d'arrêt. */
  onBreakpointsChange?: (lines: number[]) => void
  /** Ce que l'historique permet maintenant. Une fonction stable : elle est lue au montage. */
  onHistoryChange?: (canUndo: boolean, canRedo: boolean) => void
  ref?: React.Ref<CodeEditorHandle>
}

const NO_LINES: readonly number[] = []

function CodeEditor({
  value,
  onChange,
  documentId,
  errorLine = null,
  stepLine = null,
  designLines = NO_LINES,
  readOnly = false,
  showBreakpointMargin = true,
  onBreakpointsChange,
  onHistoryChange,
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

  const designRef = useRef<DecorationsCollection | null>(null)
  const followTimerRef = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(followTimerRef.current), [])
  const showDesignLines = useCallback((lines: readonly number[]): void => {
    window.clearTimeout(followTimerRef.current)
    const editor = editorRef.current
    const monaco = monacoRef.current
    if (!editor || !monaco) return
    designRef.current?.clear()
    designRef.current = null
    if (lines.length === 0) return
    designRef.current = editor.createDecorationsCollection(
      lines.map((n) => ({
        range: new monaco.Range(n, 1, n, 1),
        options: {
          isWholeLine: true,
          className: 'design-line',
          linesDecorationsClassName: 'design-line-gutter',
          overviewRuler: {
            color: '#4fa3ff',
            position: monaco.editor.OverviewRulerLane.Full
          }
        }
      }))
    )
    // Un clic sur le dessin sélectionne l'élément avant que le curseur ne quitte le code : on
    // attend la fin du clic pour savoir où se trouve l'élève.
    followTimerRef.current = window.setTimeout(() => {
      // Quand l'élève écrit dans le code, la vue ne doit pas bouger sous ses doigts.
      if (!editor.getModel() || editor.hasTextFocus()) return
      editor.layout() // l'éditeur vient peut-être d'apparaître : il doit connaître sa taille
      editor.revealLinesInCenterIfOutsideViewport(lines[0], lines[lines.length - 1])
    }, 0)
  }, [])

  // Points d'arrêt : des repères de Monaco, qui se déplacent avec le texte.
  const breakpointsRef = useRef<DecorationsCollection | null>(null)
  const hintRef = useRef<DecorationsCollection | null>(null)
  const onBreakpointsChangeRef = useRef(onBreakpointsChange)
  useEffect(() => {
    onBreakpointsChangeRef.current = onBreakpointsChange
  }, [onBreakpointsChange])

  const getBreakpoints = useCallback((): number[] => {
    const model = editorRef.current?.getModel()
    if (!model) return []
    const lines = (breakpointsRef.current?.getRanges() ?? []).map((r) => r.startLineNumber)
    return [...new Set(lines)]
      .filter((n) => canHoldBreakpoint(model.getLineContent(n)))
      .sort((a, b) => a - b)
  }, [])

  const showBreakpoints = useCallback((lines: number[]): void => {
    const editor = editorRef.current
    const monaco = monacoRef.current
    const model = editor?.getModel()
    if (!editor || !monaco || !model) return
    breakpointsRef.current?.clear()
    breakpointsRef.current = editor.createDecorationsCollection(
      lines.map((n) => {
        // Accroché au premier caractère de la ligne : une ligne ajoutée au-dessus le fait descendre.
        const column = model.getLineFirstNonWhitespaceColumn(n) || 1
        return {
          range: new monaco.Range(n, column, n, column + 1),
          options: {
            glyphMarginClassName: 'breakpoint',
            glyphMarginHoverMessage: { value: 'Point d’arrêt : « Continuer » s’arrête ici' },
            stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges
          }
        }
      })
    )
  }, [])

  /** Un clic dans la marge pose ou retire un point d'arrêt ; au survol, un point pâle l'annonce. */
  const setUpBreakpoints = (editor: MonacoEditor, monaco: MonacoApi): void => {
    const lineInMargin = (target: {
      type: number
      position: { lineNumber: number } | null
    }): number | null =>
      target.type === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN && target.position
        ? target.position.lineNumber
        : null
    const showHint = (n: number | null): void => {
      hintRef.current?.clear()
      const free = n !== null && canHoldBreakpoint(editor.getModel()?.getLineContent(n) ?? '')
      if (!free || getBreakpoints().includes(n)) return
      hintRef.current = editor.createDecorationsCollection([
        {
          range: new monaco.Range(n, 1, n, 1),
          options: { glyphMarginClassName: 'breakpoint-hint' }
        }
      ])
    }
    editor.onMouseMove((event) => showHint(lineInMargin(event.target)))
    editor.onMouseLeave(() => showHint(null))
    editor.onMouseDown((event) => {
      const n = lineInMargin(event.target)
      const text = n === null ? '' : (editor.getModel()?.getLineContent(n) ?? '')
      if (n === null || !event.event.leftButton || !canHoldBreakpoint(text)) return
      const lines = getBreakpoints()
      const next = lines.includes(n) ? lines.filter((other) => other !== n) : [...lines, n]
      if (next.length > MAX_BREAKPOINTS) return
      showHint(null)
      showBreakpoints(next)
      onBreakpointsChangeRef.current?.(getBreakpoints())
    })
  }

  // Un autre document commence sans point d'arrêt.
  useEffect(() => showBreakpoints([]), [documentId, showBreakpoints])

  const line = stepLine ?? errorLine
  const lineKind = stepLine !== null ? 'step' : 'error'
  // `documentId` : un nouveau document crée un nouveau texte, qui n'a pas les repères de l'ancien.
  useEffect(() => {
    highlight(line, lineKind)
  }, [line, lineKind, documentId, highlight])

  useEffect(() => {
    showDesignLines(designLines)
  }, [designLines, documentId, showDesignLines])

  useImperativeHandle(
    ref,
    () => ({
      goToLine(line, atEnd = false) {
        const editor = editorRef.current
        if (!editor) return
        const column = atEnd ? (editor.getModel()?.getLineMaxColumn(line) ?? 1) : 1
        editor.setPosition({ lineNumber: line, column })
        editor.revealLineInCenterIfOutsideViewport(line)
        editor.focus()
      },
      markUndoPoint() {
        editorRef.current?.pushUndoStop()
      },
      replaceText(text, continuing = false) {
        const editor = editorRef.current
        const monaco = monacoRef.current
        const model = editor?.getModel()
        if (!editor || !monaco || !model) return false
        const change = textChange(model.getValue(), text)
        if (!change) return true
        const start = model.getPositionAt(change.start)
        const end = model.getPositionAt(change.end)
        const range = monaco.Range.fromPositions(start, end)
        // Sans arrêt entre deux frappes qui se suivent, un seul Ctrl+Z annule les deux. L'arrêt est
        // posé avant : au moment de la frappe, on ne sait pas encore si une autre suivra.
        if (!continuing) editor.pushUndoStop()
        const done = editor.executeEdits('pyland', [{ range, text: change.text }])
        return done
      },
      history(action) {
        const model = editorRef.current?.getModel()
        void (action === 'annuler' ? model?.undo() : model?.redo())
      },
      getBreakpoints,
      clearBreakpoints: () => showBreakpoints([])
    }),
    [getBreakpoints, showBreakpoints]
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
        showDesignLines(designLines)
        setUpBreakpoints(editor, monaco)
        const tellHistory = (): void => {
          const model = editor.getModel()
          onHistoryChange?.(model?.canUndo() ?? false, model?.canRedo() ?? false)
        }
        editor.onDidChangeModelContent(tellHistory)
        editor.onDidChangeModel(tellHistory)
      }}
      options={{
        fontSize: 16,
        glyphMargin: showBreakpointMargin,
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
