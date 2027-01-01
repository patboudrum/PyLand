import { useCallback, useMemo, useState } from 'react'
import {
  allElements,
  type Container,
  type Design,
  type DesignLibrary,
  type ElementKind
} from '../../../shared/designer/design'
import {
  addElement,
  emptyDesign,
  findElement,
  gridOf,
  insertTrack,
  lostNames,
  MAX_TRACKS,
  moveElement,
  removeElement,
  removeTrack,
  setSetting,
  type Axis
} from '../../../shared/designer/editDesign'
import {
  linesUsing,
  newProgram,
  outsideNames,
  readDesign,
  updateProgram,
  type ReadDesignResult
} from '../../../shared/designer/program'
import { addFunction, newFunctionProblem } from '../../../shared/designer/studentFunctions'

/** `deux` : le dessin et le code en même temps. */
export type DesignerView = 'code' | 'dessin' | 'deux'

export type Selection =
  | { kind: 'element'; name: string }
  | { kind: 'track'; axis: Axis; index: number; container: Container }
  | null

/** Un changement du dessin, calculé à partir du dessin actuel. null : impossible à cette place. */
export type DesignChange = (design: Design) => Design | null

export interface ChangeOptions {
  /** Suite de la même frappe : un seul Ctrl+Z annulera le tout. */
  continuing?: boolean
  /** Sélection une fois le changement fait (un élément renommé, par exemple). */
  select?: Selection
}

/**
 * Changement à confirmer : il fait disparaître des noms que le code de l'élève utilise encore, ou le
 * contenu d'un cadre.
 */
export interface PendingChange {
  action: 'supprimer' | 'renommer'
  /** Élément supprimé, ou noms qui disparaissent. */
  name: string
  /** Éléments du cadre qui partent avec lui. */
  content: string[]
  /** Lignes du code qui utilisent encore un nom qui disparaît. */
  lines: number[]
  change: DesignChange
  select: Selection | undefined
}

export interface Designer {
  /** Le programme entier, pour connaître les fonctions de l'élève. */
  code: string
  /** Ce que contient la zone « Interface » du programme, relu à chaque changement du code. */
  result: ReadDesignResult
  view: DesignerView
  showView: (view: DesignerView) => void
  selection: Selection
  select: (selection: Selection) => void
  /** Pourquoi le dernier geste a été refusé. */
  message: string | null
  clearMessage: () => void
  add: (kind: ElementKind, row: number, column: number, container: Container) => void
  /** Sans `container`, l'élément reste dans sa grille. */
  move: (name: string, row: number, column: number, container?: Container) => void
  askRemove: (name: string) => void
  /** Change une propriété. Demande d'abord confirmation si le code utilise un nom qui disparaît. */
  change: (change: DesignChange, options?: ChangeOptions) => void
  /** Pourquoi ce changement serait refusé, ou null. */
  problem: (change: DesignChange) => string | null
  /** Écrit une nouvelle fonction, la relie à l'élément, puis la montre dans le code. */
  createFunction: (elementName: string, functionName: string) => void
  pendingChange: PendingChange | null
  answerChange: (confirmed: boolean) => void
  insertTrack: (axis: Axis, index: number, container: Container) => void
  removeTrack: (axis: Axis, index: number, container: Container) => void
  /** Ouvre un nouveau programme avec une fenêtre vide, dans cet affichage. */
  create: (library: DesignLibrary, view: DesignerView) => Promise<void>
}

interface DesignerOptions {
  code: string
  documentId: number
  startFromText: (content: string) => Promise<number | null>
  /** Remplace le texte de l'éditeur, en gardant les points d'arrêt et l'historique (Ctrl+Z). */
  replaceCode: (code: string, continuing: boolean) => void
  /** Amène le curseur à la fin d'une ligne du code. */
  editLine: (line: number) => void
}

const TAKEN = 'Cette case est déjà occupée.'
const NO_ROOM = 'Il n’y a pas la place : une case est déjà occupée, ou la grille est trop petite.'

/**
 * Le concepteur d'interface. Le code reste la seule source : le dessin est relu depuis le programme,
 * et chaque geste réécrit aussitôt la zone « Interface ». Il n'y a donc jamais deux versions.
 */
export function useDesigner({
  code,
  documentId,
  startFromText,
  replaceCode,
  editLine
}: DesignerOptions): Designer {
  const result = useMemo(() => readDesign(code), [code])
  const design = result.status === 'ok' ? result.design : null

  // Tout ce qui suit appartient à un document. Un programme qui contient déjà une fenêtre dessinée
  // s'ouvre sur les deux affichages ; les autres, sur leur code.
  const [stored, setStored] = useState<{ documentId: number; view: DesignerView }>({
    documentId,
    view: 'code'
  })
  const view = result.status === 'absente' ? 'code' : stored.view
  const [chosen, setChosen] = useState<Selection>(null)
  const [message, setMessage] = useState<string | null>(null)
  if (stored.documentId !== documentId) {
    setStored({ documentId, view: result.status === 'absente' ? 'code' : 'deux' })
    setChosen(null)
    setMessage(null)
  }
  const [pendingChange, setPendingChange] = useState<PendingChange | null>(null)

  const showView = useCallback(
    (next: DesignerView): void => {
      setStored({ documentId, view: next })
      setMessage(null)
    },
    [documentId]
  )
  const select = useCallback((next: Selection): void => {
    setChosen(next)
    setMessage(null)
  }, [])

  const clearMessage = useCallback((): void => setMessage(null), [])

  // Un élément (ou le cadre d'une ligne) effacé ou renommé dans le code n'est plus sélectionné.
  const exists =
    design !== null &&
    (chosen?.kind === 'element'
      ? findElement(design.window.grid, chosen.name) !== null
      : chosen?.kind !== 'track' || gridOf(design, chosen.container) !== null)
  const selection = exists ? chosen : null

  /** Écrit le nouveau dessin dans le programme. Renvoie false si le geste est refusé. */
  const apply = (next: Design | null, refusal: string, continuing = false): boolean => {
    if (!next) {
      setMessage(refusal)
      return false
    }
    const written = updateProgram(code, next)
    if (written.status === 'refuse') {
      setMessage(written.problems[0].message)
      return false
    }
    setMessage(null)
    replaceCode(written.code, continuing)
    return true
  }

  const run = (change: DesignChange, { continuing, select: next }: ChangeOptions): void => {
    if (design && apply(change(design), NO_ROOM, continuing) && next !== undefined) setChosen(next)
  }

  /** Fait le changement, ou demande confirmation (voir `PendingChange`). */
  const runOrAsk = (
    change: DesignChange,
    options: ChangeOptions,
    action: PendingChange['action'],
    name?: string,
    content: string[] = []
  ): void => {
    const next = design && change(design)
    const lost = next ? lostNames(design, next) : []
    const lines = lost.length > 0 ? linesUsing(code, lost) : []
    // Un changement refusé dit pourquoi tout de suite, sans demander de confirmation.
    const harmless = lines.length === 0 && content.length === 0
    if (harmless || !next || updateProgram(code, next).status === 'refuse') run(change, options)
    else
      setPendingChange({
        action,
        name: name ?? lost.join(', '),
        content,
        lines,
        change,
        select: options.select
      })
  }

  return {
    code,
    result,
    view,
    showView,
    selection,
    select,
    message,
    clearMessage,
    add: (kind, row, column, container) => {
      const added = design && addElement(design, kind, row, column, outsideNames(code), container)
      if (apply(added?.design ?? null, TAKEN) && added)
        setChosen({ kind: 'element', name: added.name })
    },
    move: (name, row, column, container) => {
      if (design) apply(moveElement(design, name, row, column, container), TAKEN)
    },
    askRemove: (name) => {
      const inner = design && findElement(design.window.grid, name)?.grid
      const content = inner ? allElements(inner).map((element) => element.name) : []
      runOrAsk((d) => removeElement(d, name), { select: null }, 'supprimer', name, content)
    },
    change: (change, options = {}) => runOrAsk(change, options, 'renommer'),
    problem: (change) => {
      if (!design) return null
      const next = change(design)
      if (!next) return NO_ROOM
      const written = updateProgram(code, next)
      return written.status === 'refuse' ? written.problems[0].message : null
    },
    createFunction: (elementName, functionName) => {
      const element = design && findElement(design.window.grid, elementName)
      if (!element) return
      const added = addFunction(code, functionName, element)
      const refusal = newFunctionProblem(code, design, functionName)
      if (!added || refusal) {
        setMessage(refusal)
        return
      }
      const linked = updateProgram(
        added.code,
        setSetting(design, elementName, 'command', functionName)
      )
      if (linked.status === 'refuse') {
        setMessage(linked.problems[0].message)
        return
      }
      setMessage(null)
      // En deux fois pour garder les points d'arrêt placés entre la fonction et l'élément ; c'est la
      // même action pour l'élève : un seul Ctrl+Z annule les deux.
      replaceCode(added.code, false)
      replaceCode(linked.code, true)
      if (view === 'dessin') setStored({ documentId, view: 'deux' })
      editLine(added.line)
    },
    pendingChange,
    answerChange: (confirmed) => {
      setPendingChange(null)
      if (confirmed && pendingChange) run(pendingChange.change, { select: pendingChange.select })
    },
    insertTrack: (axis, index, container) => {
      const full = `La grille a ${MAX_TRACKS} ${axis === 'row' ? 'lignes' : 'colonnes'} au maximum.`
      if (design) apply(insertTrack(design, axis, index, container), full)
    },
    removeTrack: (axis, index, container) => {
      const used = `Cette ${axis === 'row' ? 'ligne' : 'colonne'} contient encore un élément : déplace-le ou supprime-le d’abord.`
      if (design && apply(removeTrack(design, axis, index, container), used)) setChosen(null)
    },
    create: async (library, view) => {
      const program = newProgram(emptyDesign(library))
      if (program.status !== 'ok') return
      const id = await startFromText(program.code)
      if (id === null) return // l'élève a annulé « Enregistrer les modifications ? »
      setChosen(null)
      setMessage(null)
      setStored({ documentId: id, view })
    }
  }
}
