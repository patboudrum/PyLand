import { useEffect, useRef, useState } from 'react'
import type { Container, ElementKind } from '../../../shared/designer/design'

/** Ce qu'on tient : un nouvel élément de la palette, ou un élément déjà dessiné. */
export type DragSource =
  | { kind: 'new'; element: ElementKind; label: string }
  | { kind: 'move'; name: string; label: string; grabRow: number; grabColumn: number }

export interface GridCell {
  /** La grille de la case : un cadre, ou null pour la fenêtre. */
  container: Container
  row: number
  column: number
}

/** En dessous, le geste est un clic, pas un déplacement. */
const MIN_DISTANCE = 5

/**
 * La case sous la souris, même si un élément la recouvre : celle du cadre le plus à l'intérieur.
 * `moved` : l'élément qu'on tient ; un cadre ne se dépose pas dans ses propres cases.
 */
function cellAt(x: number, y: number, moved: string | null): GridCell | null {
  for (const node of document.elementsFromPoint(x, y)) {
    if (!(node instanceof HTMLElement) || node.dataset['row'] === undefined) continue
    if (moved !== null && node.closest(`[data-element="${CSS.escape(moved)}"]`)) continue
    return {
      container: node.dataset['container'] || null,
      row: Number(node.dataset['row']),
      column: Number(node.dataset['column'])
    }
  }
  return null
}

interface GridDrag {
  /** Non null dès que la souris a vraiment bougé. */
  dragging: DragSource | null
  /** Case visée (coin en haut à gauche de l'élément), ou null en dehors de la grille. */
  target: GridCell | null
  /** Étiquette qui suit la souris. */
  ghostRef: React.RefObject<HTMLDivElement | null>
  begin: (event: React.PointerEvent, source: DragSource) => void
}

/** Glisser-déposer vers la grille, à la souris ou au doigt. Échap annule. */
export function useGridDrag(onDrop: (source: DragSource, cell: GridCell) => void): GridDrag {
  const [held, setHeld] = useState<{ source: DragSource; x: number; y: number } | null>(null)
  const [moving, setMoving] = useState(false)
  const [target, setTarget] = useState<GridCell | null>(null)
  const ghostRef = useRef<HTMLDivElement | null>(null)
  const onDropRef = useRef(onDrop)
  useEffect(() => {
    onDropRef.current = onDrop
  }, [onDrop])

  useEffect(() => {
    if (!held) return
    const { source, x: startX, y: startY } = held
    let started = false
    const cellUnder = (event: PointerEvent): GridCell | null => {
      const moved = source.kind === 'move' ? source.name : null
      const cell = cellAt(event.clientX, event.clientY, moved)
      if (!cell || source.kind === 'new') return cell
      // Un élément étalé garde sous la souris la case par laquelle on l'a pris.
      return {
        container: cell.container,
        row: Math.max(0, cell.row - source.grabRow),
        column: Math.max(0, cell.column - source.grabColumn)
      }
    }
    const end = (): void => {
      setHeld(null)
      setMoving(false)
      setTarget(null)
    }
    const onMove = (event: PointerEvent): void => {
      if (!started && Math.hypot(event.clientX - startX, event.clientY - startY) < MIN_DISTANCE)
        return
      started = true
      setMoving(true)
      if (ghostRef.current)
        ghostRef.current.style.transform = `translate(${event.clientX + 12}px, ${event.clientY + 12}px)`
      const cell = cellUnder(event)
      const same = (old: GridCell | null): boolean =>
        old?.container === cell?.container && old?.row === cell?.row && old?.column === cell?.column
      setTarget((old) => (same(old) ? old : cell))
    }
    const onUp = (event: PointerEvent): void => {
      const cell = started ? cellUnder(event) : null
      end()
      if (!started) return
      // Le « clic » qui suit un déplacement ne doit rien sélectionner d'autre.
      const swallow = (click: MouseEvent): void => click.stopPropagation()
      window.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0)
      if (cell) onDropRef.current(source, cell)
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      end()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', end)
    window.addEventListener('blur', end)
    window.addEventListener('keydown', onKeyDown, { capture: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', end)
      window.removeEventListener('blur', end)
      window.removeEventListener('keydown', onKeyDown, { capture: true })
    }
  }, [held])

  return {
    dragging: held && moving ? held.source : null,
    target,
    ghostRef,
    begin: (event, source) => {
      if (event.button !== 0) return
      setHeld({ source, x: event.clientX, y: event.clientY })
    }
  }
}
