import { useEffect, useRef, useState } from 'react'
import { LIBRARIES } from '../../../../shared/designer/catalog'
import type { Design, DesignElement, ElementKind } from '../../../../shared/designer/design'
import { findElement, gridSize, isFree, MAX_TRACKS } from '../../../../shared/designer/editDesign'
import type { Designer } from '../../hooks/useDesigner'
import { useGridDrag, type GridCell } from '../../hooks/useGridDrag'
import DesignCanvas from './DesignCanvas'
import PropertiesPanel from './PropertiesPanel'

const ARROWS: Record<string, [rows: number, columns: number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1]
}

/** Le dessin : palette à gauche, fenêtre au centre, propriétés à droite, aide et actions en bas. */
function DesignerPanel({
  designer,
  onShowLine
}: {
  designer: Designer
  /** Montre une ligne du code (zone que le concepteur ne comprend pas). */
  onShowLine: (line: number) => void
}): React.JSX.Element {
  const { result } = designer
  if (result.status === 'illisible')
    return (
      <div className="designer-unreadable" role="alert">
        <h2>Le dessin ne peut pas être affiché</h2>
        <p>
          Ligne {result.line} : {result.message}
        </p>
        <p>Ton programme n’est pas modifié. Corrige cette ligne, et le dessin reviendra.</p>
        <button
          type="button"
          className="modal-button modal-button-primary"
          onClick={() => onShowLine(result.line)}
        >
          Voir la ligne {result.line}
        </button>
      </div>
    )
  if (result.status === 'absente') return <></>
  const { rows, columns } = gridSize(result.design.window.grid)
  if (rows > MAX_TRACKS || columns > MAX_TRACKS)
    return (
      <div className="designer-unreadable" role="alert">
        <h2>Le dessin ne peut pas être affiché</h2>
        <p>La grille dépasse {MAX_TRACKS} lignes ou colonnes. Ton programme n’est pas modifié.</p>
      </div>
    )
  return <DesignerBoard designer={designer} design={result.design} />
}

function DesignerBoard({
  designer,
  design
}: {
  designer: Designer
  design: Design
}): React.JSX.Element {
  const { selection } = designer
  const { grid } = design.window
  const size = gridSize(grid)
  const elements = LIBRARIES[design.library].elements
  // Élément choisi dans la palette par un clic : le clic suivant, dans une case, le pose.
  const [placing, setPlacing] = useState<ElementKind | null>(null)
  const [hovered, setHovered] = useState<GridCell | null>(null)
  const boardRef = useRef<HTMLDivElement>(null)

  const {
    dragging,
    target: dropCell,
    ghostRef,
    begin
  } = useGridDrag((source, cell) => {
    if (source.kind === 'new') designer.add(source.element, cell.row, cell.column)
    else designer.move(source.name, cell.row, cell.column)
  })

  useEffect(() => {
    if (placing === null) return
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setPlacing(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [placing])

  const moved = dragging?.kind === 'move' ? findElement(grid, dragging.name) : null
  const cell = dragging ? dropCell : placing ? hovered : null
  const place = cell && {
    ...cell,
    rowSpan: moved?.place.rowSpan ?? 1,
    columnSpan: moved?.place.columnSpan ?? 1
  }
  const target = place && { place, free: isFree(grid, place, moved?.name ?? null) }

  const onElementKey = (event: React.KeyboardEvent, element: DesignElement): void => {
    const arrow = ARROWS[event.key]
    if (arrow) {
      event.preventDefault()
      const { row, column } = element.place
      const next = [row + arrow[0], column + arrow[1]]
      if (next[0] >= 0 && next[1] >= 0) designer.move(element.name, next[0], next[1])
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      boardRef.current?.focus() // l'élément va disparaître : le focus reste dans le dessin
      designer.askRemove(element.name)
    }
  }

  const help =
    placing !== null
      ? 'Clique sur la case où poser l’élément. Échap : annuler.'
      : grid.children.length === 0
        ? 'Glisse un élément dans une case, ou clique sur l’élément, puis sur la case.'
        : 'Glisse un élément pour le déplacer. Clique sur un numéro pour insérer ou retirer une ligne ou une colonne.'

  return (
    <div
      ref={boardRef}
      className={dragging ? 'designer designer-dragging' : 'designer'}
      tabIndex={-1}
    >
      <div className="designer-palette" role="group" aria-label="Éléments">
        <h2>Éléments</h2>
        {(Object.keys(elements) as ElementKind[])
          // Un cadre ne se remplit pas encore à la souris (étape 16D) : il n'est pas proposé.
          .filter((kind) => kind !== 'frame')
          .map((kind) => (
            <button
              key={kind}
              type="button"
              className="designer-palette-item"
              aria-pressed={placing === kind}
              onPointerDown={(event) =>
                begin(event, { kind: 'new', element: kind, label: elements[kind]!.label })
              }
              onClick={() => {
                designer.select(null)
                setHovered(null)
                setPlacing(placing === kind ? null : kind)
              }}
            >
              {elements[kind]!.label}
            </button>
          ))}
      </div>
      <div className="designer-main">
        <div
          className="designer-stage"
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) designer.select(null)
          }}
        >
          <DesignCanvas
            design={design}
            selection={selection}
            target={target}
            placing={placing !== null}
            onSelect={designer.select}
            onHoverCell={setHovered}
            onCell={({ row, column }) => {
              if (placing === null) designer.select(null)
              else {
                designer.add(placing, row, column)
                if (target?.free !== false) setPlacing(null)
              }
            }}
            onGrab={(event, element) => {
              const box = event.currentTarget.parentElement!
              const under = [...box.querySelectorAll<HTMLElement>(':scope > .design-cell')].find(
                (node) => {
                  const r = node.getBoundingClientRect()
                  return (
                    event.clientX >= r.left &&
                    event.clientX < r.right &&
                    event.clientY >= r.top &&
                    event.clientY < r.bottom
                  )
                }
              )
              begin(event, {
                kind: 'move',
                name: element.name,
                label: element.name,
                grabRow: under ? Number(under.dataset['row']) - element.place.row : 0,
                grabColumn: under ? Number(under.dataset['column']) - element.place.column : 0
              })
            }}
            onElementKey={onElementKey}
          />
        </div>
        <div className="designer-bar">
          {designer.message ? (
            <span className="designer-message" role="alert">
              {designer.message}
            </span>
          ) : (
            <span className="designer-help">{help}</span>
          )}
          {selection?.kind === 'element' && placing === null && (
            <button
              type="button"
              className="file-button"
              onClick={() => designer.askRemove(selection.name)}
            >
              Supprimer {selection.name}
            </button>
          )}
          {selection?.kind === 'track' && (
            <>
              <button
                type="button"
                className="file-button"
                onClick={() => designer.insertTrack(selection.axis, selection.index)}
              >
                {selection.axis === 'row' ? 'Insérer une ligne' : 'Insérer une colonne'} avant{' '}
                {selection.axis === 'row' ? 'la ligne' : 'la colonne'} {selection.index}
              </button>
              <button
                type="button"
                className="file-button"
                disabled={selection.index >= (selection.axis === 'row' ? size.rows : size.columns)}
                onClick={() => designer.removeTrack(selection.axis, selection.index)}
              >
                Retirer {selection.axis === 'row' ? 'la ligne' : 'la colonne'} {selection.index}
              </button>
            </>
          )}
        </div>
      </div>
      <PropertiesPanel designer={designer} design={design} />
      {dragging && (
        <div ref={ghostRef} className="designer-ghost" aria-hidden="true">
          {dragging.label}
        </div>
      )}
    </div>
  )
}

export default DesignerPanel
