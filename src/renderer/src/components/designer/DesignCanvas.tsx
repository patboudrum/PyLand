import { LIBRARIES } from '../../../../shared/designer/catalog'
import type { Design, DesignElement, GridPlace } from '../../../../shared/designer/design'
import { isDark, shownTracks, type Axis } from '../../../../shared/designer/editDesign'
import type { Selection } from '../../hooks/useDesigner'
import type { GridCell } from '../../hooks/useGridDrag'
import ElementPreview from './ElementPreview'

interface DesignCanvasProps {
  design: Design
  selection: Selection
  /** Cases visées par le geste en cours, et si elles sont libres. */
  target: {
    place: Pick<GridPlace, 'row' | 'column' | 'rowSpan' | 'columnSpan'>
    free: boolean
  } | null
  /** Un élément de la palette attend qu'on choisisse sa case. */
  placing: boolean
  onSelect: (selection: Selection) => void
  onCell: (cell: GridCell) => void
  onHoverCell: (cell: GridCell | null) => void
  onGrab: (event: React.PointerEvent, element: DesignElement) => void
  onElementKey: (event: React.KeyboardEvent, element: DesignElement) => void
}

const range = (count: number): number[] => Array.from({ length: count }, (_, i) => i)

function stickyStyle(sticky: string): React.CSSProperties {
  const side = (before: string, after: string): string => {
    const [a, b] = [sticky.includes(before), sticky.includes(after)]
    return a && b ? 'stretch' : a ? 'start' : b ? 'end' : 'center'
  }
  return { justifySelf: side('w', 'e'), alignSelf: side('n', 's') }
}

const marginStyle = ({ padX, padY }: GridPlace): React.CSSProperties => {
  const [left, right] = Array.isArray(padX) ? padX : [padX, padX]
  const [top, bottom] = Array.isArray(padY) ? padY : [padY, padY]
  return { margin: `${top}px ${right}px ${bottom}px ${left}px` }
}

/** La fenêtre dessinée : ses cases, ses éléments, et les numéros de lignes et de colonnes. */
function DesignCanvas({
  design,
  selection,
  target,
  placing,
  onSelect,
  onCell,
  onHoverCell,
  onGrab,
  onElementKey
}: DesignCanvasProps): React.JSX.Element {
  const { grid, title, size } = design.window
  const { rows, columns } = shownTracks(grid)

  const stretch = (axis: Axis, index: number): number =>
    (axis === 'row' ? grid.rows : grid.columns)[index] ?? 0
  /** Les lignes et les colonnes qui s'étirent se partagent la place libre. */
  const tracks = (axis: Axis, count: number, min: number): string =>
    range(count)
      .map((i) => {
        const weight = stretch(axis, i)
        return `minmax(${min}px, ${weight > 0 ? `${weight}fr` : 'auto'})`
      })
      .join(' ')

  const trackButton = (axis: Axis, index: number): React.JSX.Element => {
    const selected =
      selection?.kind === 'track' && selection.axis === axis && selection.index === index
    const label = `${axis === 'row' ? 'Ligne' : 'Colonne'} ${index}`
    return (
      <button
        key={`${axis}${index}`}
        type="button"
        className={selected ? 'design-track design-track-selected' : 'design-track'}
        style={
          axis === 'row'
            ? { gridRow: index + 2, gridColumn: 1 }
            : { gridRow: 1, gridColumn: index + 2 }
        }
        aria-label={label}
        aria-pressed={selected}
        title={label}
        onClick={() => onSelect(selected ? null : { kind: 'track', axis, index })}
      >
        {index}
        {stretch(axis, index) > 0 && <span aria-hidden="true">{axis === 'row' ? ' ↕' : ' ↔'}</span>}
      </button>
    )
  }

  /** `offset` : la grille de la fenêtre laisse une ligne et une colonne aux numéros. */
  const drawElement = (element: DesignElement, offset: number): React.JSX.Element => {
    const { name, kind, place } = element
    const selected = selection?.kind === 'element' && selection.name === name
    const label = LIBRARIES[design.library].elements[kind]!.label
    return (
      <div
        key={name}
        role="button"
        tabIndex={0}
        aria-pressed={selected}
        aria-label={`${label} ${name}, ligne ${place.row}, colonne ${place.column}`}
        title={name}
        className={`design-element${selected ? ' design-element-selected' : ''}${kind === 'frame' ? ' design-frame' : ''}`}
        style={{
          gridRow: `${place.row + 1 + offset} / span ${place.rowSpan}`,
          gridColumn: `${place.column + 1 + offset} / span ${place.columnSpan}`,
          ...stickyStyle(place.sticky),
          ...marginStyle(place)
        }}
        onPointerDown={(event) => {
          event.stopPropagation()
          if (placing) return
          onSelect({ kind: 'element', name })
          // Le contenu d'un cadre ne se glisse pas encore (étape 16D) : les flèches le déplacent.
          if (offset > 0) onGrab(event, element)
        }}
        onKeyDown={(event) => {
          event.stopPropagation()
          onElementKey(event, element)
        }}
        onFocus={(event) => {
          // Atteint avec la touche Tab. À la souris, `onPointerDown` a déjà sélectionné.
          if (event.target === event.currentTarget && !placing && !selected)
            onSelect({ kind: 'element', name })
        }}
      >
        <ElementPreview element={element} library={design.library} dark={isDark(design)} />
        {element.grid && (
          <div className="design-frame-grid">
            {element.grid.children.map((child) => drawElement(child, 0))}
          </div>
        )}
      </div>
    )
  }

  const covered = (row: number, column: number): boolean =>
    target !== null &&
    row >= target.place.row &&
    row < target.place.row + target.place.rowSpan &&
    column >= target.place.column &&
    column < target.place.column + target.place.columnSpan

  return (
    <div
      className={`design-window design-${design.library}${isDark(design) ? ' design-dark' : ''}`}
      style={{ minWidth: size?.width }}
    >
      <div className="design-title">
        <span>{title}</span>
        <span aria-hidden="true">— □ ✕</span>
      </div>
      <div
        className={placing ? 'design-grid design-grid-placing' : 'design-grid'}
        style={{
          gridTemplateColumns: `22px ${tracks('column', columns, 72)}`,
          gridTemplateRows: `20px ${tracks('row', rows, 44)}`,
          minHeight: size ? size.height + 20 : undefined
        }}
        onPointerLeave={() => onHoverCell(null)}
      >
        {range(columns).map((index) => trackButton('column', index))}
        {range(rows).map((index) => trackButton('row', index))}
        {range(rows).flatMap((row) =>
          range(columns).map((column) => (
            <button
              key={`${row}-${column}`}
              type="button"
              tabIndex={placing ? 0 : -1}
              className={
                covered(row, column)
                  ? `design-cell ${target!.free ? 'design-cell-free' : 'design-cell-taken'}`
                  : 'design-cell'
              }
              style={{ gridRow: row + 2, gridColumn: column + 2 }}
              data-row={row}
              data-column={column}
              aria-label={`Case ligne ${row}, colonne ${column}`}
              onPointerEnter={() => onHoverCell({ row, column })}
              onFocus={() => placing && onHoverCell({ row, column })}
              onClick={() => onCell({ row, column })}
            />
          ))
        )}
        {grid.children.map((element) => drawElement(element, 1))}
      </div>
    </div>
  )
}

export default DesignCanvas
