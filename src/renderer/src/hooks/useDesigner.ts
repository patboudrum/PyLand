import { useCallback, useMemo, useState } from 'react'
import type { Design, DesignLibrary, ElementKind } from '../../../shared/designer/design'
import {
  addElement,
  emptyDesign,
  findElement,
  insertTrack,
  MAX_TRACKS,
  moveElement,
  namesRemovedWith,
  removeElement,
  removeTrack,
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

export type DesignerView = 'code' | 'dessin'

export type Selection =
  { kind: 'element'; name: string } | { kind: 'track'; axis: Axis; index: number } | null

/** Suppression à confirmer : le code de l'élève utilise encore l'élément. */
export interface PendingRemoval {
  name: string
  lines: number[]
}

export interface Designer {
  /** Ce que contient la zone « Interface » du programme, relu à chaque changement du code. */
  result: ReadDesignResult
  view: DesignerView
  showView: (view: DesignerView) => void
  selection: Selection
  select: (selection: Selection) => void
  /** Pourquoi le dernier geste a été refusé. */
  message: string | null
  add: (kind: ElementKind, row: number, column: number) => void
  move: (name: string, row: number, column: number) => void
  askRemove: (name: string) => void
  pendingRemoval: PendingRemoval | null
  answerRemoval: (remove: boolean) => void
  insertTrack: (axis: Axis, index: number) => void
  removeTrack: (axis: Axis, index: number) => void
  /** Ouvre un nouveau programme avec une fenêtre vide, et montre le dessin. */
  create: (library: DesignLibrary) => Promise<void>
}

interface DesignerOptions {
  code: string
  documentId: number
  startFromText: (content: string) => Promise<number | null>
  /** Remplace le texte de l'éditeur, en gardant les points d'arrêt et l'historique (Ctrl+Z). */
  replaceCode: (code: string) => void
}

const TAKEN = 'Cette case est déjà occupée.'

/**
 * Le concepteur d'interface. Le code reste la seule source : le dessin est relu depuis le programme,
 * et chaque geste réécrit aussitôt la zone « Interface ». Il n'y a donc jamais deux versions.
 */
export function useDesigner({
  code,
  documentId,
  startFromText,
  replaceCode
}: DesignerOptions): Designer {
  const result = useMemo(() => readDesign(code), [code])
  const design = result.status === 'ok' ? result.design : null

  // Tout ce qui suit appartient à un document : un autre document s'ouvre toujours sur son code.
  const [stored, setStored] = useState<{ documentId: number; view: DesignerView }>({
    documentId,
    view: 'code'
  })
  const view =
    stored.documentId === documentId && result.status !== 'absente' ? stored.view : 'code'
  const [chosen, setChosen] = useState<Selection>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pendingRemoval, setPendingRemoval] = useState<PendingRemoval | null>(null)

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

  // Un élément effacé ou renommé dans le code n'est plus sélectionné.
  const selection =
    chosen?.kind === 'element' && !(design && findElement(design.window.grid, chosen.name))
      ? null
      : chosen

  /** Écrit le nouveau dessin dans le programme. Renvoie false si le geste est refusé. */
  const apply = (next: Design | null, refusal: string): boolean => {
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
    replaceCode(written.code)
    return true
  }

  const remove = (name: string): void => {
    if (design && apply(removeElement(design, name), '')) setChosen(null)
  }

  return {
    result,
    view,
    showView,
    selection,
    select,
    message,
    add: (kind, row, column) => {
      const added = design && addElement(design, kind, row, column, outsideNames(code))
      if (apply(added?.design ?? null, TAKEN) && added)
        setChosen({ kind: 'element', name: added.name })
    },
    move: (name, row, column) => {
      if (design) apply(moveElement(design, name, row, column), TAKEN)
    },
    askRemove: (name) => {
      if (!design) return
      const lines = linesUsing(code, namesRemovedWith(design, name))
      if (lines.length > 0) setPendingRemoval({ name, lines })
      else remove(name)
    },
    pendingRemoval,
    answerRemoval: (confirmed) => {
      setPendingRemoval(null)
      if (confirmed && pendingRemoval) remove(pendingRemoval.name)
    },
    insertTrack: (axis, index) => {
      const full = `La grille a ${MAX_TRACKS} ${axis === 'row' ? 'lignes' : 'colonnes'} au maximum.`
      if (design) apply(insertTrack(design, axis, index), full)
    },
    removeTrack: (axis, index) => {
      const used = `Cette ${axis === 'row' ? 'ligne' : 'colonne'} contient encore un élément : déplace-le ou supprime-le d’abord.`
      if (design && apply(removeTrack(design, axis, index), used)) setChosen(null)
    },
    create: async (library) => {
      const program = newProgram(emptyDesign(library))
      if (program.status !== 'ok') return
      const id = await startFromText(program.code)
      if (id === null) return // l'élève a annulé « Enregistrer les modifications ? »
      setChosen(null)
      setMessage(null)
      setStored({ documentId: id, view: 'dessin' })
    }
  }
}
