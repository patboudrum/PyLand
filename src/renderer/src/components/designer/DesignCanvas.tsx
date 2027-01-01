import { LIBRARIES } from '../../../../shared/designer/catalog'
import type {
  Container,
  Design,
  DesignElement,
  DesignGrid,
  GridPlace
} from '../../../../shared/designer/design'
import { isDark, shownTracks, type Axis } from '../../../../shared/designer/editDesign'
import type { Selection } from '../../hooks/useDesigner'
import type { GridCell } from '../../hooks/useGridDrag'
import ElementPreview from './ElementPreview'

interface DesignCanvasProps {
  design: Design
  selection: Selection
  /** Cases visées par le geste en cours, et si elles sont libres. */
  target: {
    container: Container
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
  const { title, size } = design.window

  const stretch = (grid: DesignGrid, axis: Axis, index: number): number =>
    (axis === 'row' ? grid.rows : grid.columns)[index] ?? 0
  /** Les lignes et les colonnes qui s'étirent se partagent la place libre. */
  const tracks = (grid: DesignGrid, axis: Axis, count: number, min: number): string =>
    range(count)
      .map((i) => {
        const weight = stretch(grid, axis, i)
        return `minmax(${min}px, ${weight > 0 ? `${weight}fr` : 'auto'})`
      })
      .join(' ')

  const trackButton = (
    grid: DesignGrid,
    container: Container,
    axis: Axis,
    index: number
  ): React.JSX.Element => {
    const selected =
      selection?.kind === 'track' &&
      selection.container === container &&
      selection.axis === axis &&
      selection.index === index
    const label = `${axis === 'row' ? 'Ligne' : 'Colonne'} ${index}${container === null ? '' : ` de ${container}`}`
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
        // Dans un cadre, ce n'est pas le cadre qu'on prend.
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => onSelect(selected ? null : { kind: 'track', axis, index, container })}
      >
        {index}
        {stretch(grid, axis, index) > 0 && (
          <span aria-hidden="true">{axis === 'row' ? ' ↕' : ' ↔'}</span>
        )}
      </button>
    )
  }

  const drawElement = (element: DesignElement): React.JSX.Element => {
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
        data-element={name}
        className={`design-element${selected ? ' design-element-selected' : ''}${kind === 'frame' ? ' design-frame' : ''}`}
        style={{
          gridRow: `${place.row + 2} / span ${place.rowSpan}`,
          gridColumn: `${place.column + 2} / span ${place.columnSpan}`,
          ...stickyStyle(place.sticky),
          ...marginStyle(place)
        }}
        onPointerDown={(event) => {
          event.stopPropagation()
          if (placing) return
          onSelect({ kind: 'element', name })
          onGrab(event, element)
        }}
        onKeyDown={(event) => {
          // Seulement pour cet élément, ou pour une case vide du cadre : pas pour son contenu.
          const from = event.target as HTMLElement
          const own = from.closest('.design-element') === event.currentTarget
          if (own && !placing && !from.closest('.design-track')) onElementKey(event, element)
        }}
        onFocus={(event) => {
          // Atteint avec la touche Tab. À la souris, `onPointerDown` a déjà sélectionné.
          if (event.target === event.currentTarget && !placing && !selected)
            onSelect({ kind: 'element', name })
        }}
      >
        <ElementPreview element={element} library={design.library} dark={isDark(design)} />
        {element.grid && drawGrid(element.grid, name)}
      </div>
    )
  }

  const covered = (container: Container, row: number, column: number): boolean =>
    target !== null &&
    target.container === container &&
    row >= target.place.row &&
    row < target.place.row + target.place.rowSpan &&
    column >= target.place.column &&
    column < target.place.column + target.place.columnSpan

  /** La grille de la fenêtre ou d'un cadre. Sa première ligne et sa première colonne : les numéros. */
  const drawGrid = (grid: DesignGrid, container: Container): React.JSX.Element => {
    const { rows, columns } = shownTracks(grid, container)
    const inWindow = container === null
    const where = inWindow ? '' : ` de ${container}`
    return (
      <div
        className={`design-grid${inWindow ? '' : ' design-frame-grid'}${placing ? ' design-grid-placing' : ''}`}
        style={{
          gridTemplateColumns: `${inWindow ? 22 : 16}px ${tracks(grid, 'column', columns, inWindow ? 72 : 48)}`,
          gridTemplateRows: `${inWindow ? 20 : 16}px ${tracks(grid, 'row', rows, inWindow ? 44 : 32)}`,
          minHeight: inWindow && size ? size.height + 20 : undefined
        }}
        onPointerLeave={() => onHoverCell(null)}
      >
        {range(columns).map((index) => trackButton(grid, container, 'column', index))}
        {range(rows).map((index) => trackButton(grid, container, 'row', index))}
        {range(rows).flatMap((row) =>
          range(columns).map((column) => (
            <button
              key={`${row}-${column}`}
              type="button"
              tabIndex={placing ? 0 : -1}
              className={
                covered(container, row, column)
                  ? `design-cell ${target!.free ? 'design-cell-free' : 'design-cell-taken'}`
                  : 'design-cell'
              }
              style={{ gridRow: row + 2, gridColumn: column + 2 }}
              data-container={container ?? ''}
              data-row={row}
              data-column={column}
              aria-label={`Case ligne ${row}, colonne ${column}${where}`}
              onPointerEnter={() => onHoverCell({ container, row, column })}
              onFocus={() => placing && onHoverCell({ container, row, column })}
              onClick={() => onCell({ container, row, column })}
            />
          ))
        )}
        {grid.children.map(drawElement)}
      </div>
    )
  }

  return (
    <div
      className={`design-window design-${design.library}${isDark(design) ? ' design-dark' : ''}`}
      style={{ minWidth: size?.width }}
    >
      <div className="design-title">
        <span>{title}</span>
        <span aria-hidden="true">— □ ✕</span>
      </div>
      {drawGrid(design.window.grid, null)}
    </div>
  )
}

export default DesignCanvas
