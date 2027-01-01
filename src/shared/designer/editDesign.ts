// Les gestes du dessin (étape 16B) : chacun donne un nouveau dessin, sans modifier l'ancien.

import { LIBRARIES } from './catalog'
import {
  allElements,
  WINDOW_NAME,
  type Container,
  type Design,
  type DesignElement,
  type DesignGrid,
  type DesignLibrary,
  type ElementKind,
  type GridPlace,
  type SettingId,
  type Settings,
  type SettingValue
} from './design'
import { nameProblem } from './names'

export type Axis = 'row' | 'column'

/** Au-delà, la grille n'est plus affichée (ni proposée) par le dessin. */
export const MAX_TRACKS = 30

export function emptyDesign(library: DesignLibrary): Design {
  return {
    library,
    appearance: null,
    window: { title: 'Ma fenêtre', size: null, grid: { columns: {}, rows: {}, children: [] } }
  }
}

/** Nombre de lignes et de colonnes occupées. */
export function gridSize(grid: DesignGrid): { rows: number; columns: number } {
  const ends = (weights: Record<number, number>): number[] =>
    Object.keys(weights).map((index) => Number(index) + 1)
  const places = grid.children.map((element) => element.place)
  return {
    rows: Math.max(0, ...ends(grid.rows), ...places.map((p) => p.row + p.rowSpan)),
    columns: Math.max(0, ...ends(grid.columns), ...places.map((p) => p.column + p.columnSpan))
  }
}

/** Lignes et colonnes montrées : toujours au moins une de libre à la fin, pour y déposer. */
export function shownTracks(
  grid: DesignGrid,
  container: Container = null
): { rows: number; columns: number } {
  const size = gridSize(grid)
  // Un cadre reste petit : il prend place dans une case.
  const [rows, columns] = container === null ? [4, 3] : [2, 2]
  return { rows: Math.max(rows, size.rows + 1), columns: Math.max(columns, size.columns + 1) }
}

/** Le dessin montre le mode sombre seulement si le programme le demande. */
export const isDark = (design: Design): boolean => design.appearance === 'dark'

export function findElement(grid: DesignGrid, name: string): DesignElement | null {
  return allElements(grid).find((element) => element.name === name) ?? null
}

/** L'élément occupe-t-il cette ligne (ou cette colonne) ? */
function covers(place: GridPlace, axis: Axis, index: number): boolean {
  const span = axis === 'row' ? place.rowSpan : place.columnSpan
  return place[axis] <= index && index < place[axis] + span
}

/** Les cases demandées sont-elles libres ? `ignored` : nom de l'élément qu'on déplace. */
export function isFree(
  grid: DesignGrid,
  place: Pick<GridPlace, 'row' | 'column' | 'rowSpan' | 'columnSpan'>,
  ignored: string | null = null
): boolean {
  if (place.row < 0 || place.column < 0) return false
  if (place.row + place.rowSpan > MAX_TRACKS || place.column + place.columnSpan > MAX_TRACKS)
    return false
  return !grid.children.some(
    ({ name, place: other }) =>
      name !== ignored &&
      place.row < other.row + other.rowSpan &&
      other.row < place.row + place.rowSpan &&
      place.column < other.column + other.columnSpan &&
      other.column < place.column + place.columnSpan
  )
}

/** Applique `change` à la grille qui contient directement l'élément. */
function changeGridOf(
  grid: DesignGrid,
  name: string,
  change: (grid: DesignGrid) => DesignGrid
): DesignGrid {
  if (grid.children.some((element) => element.name === name)) return change(grid)
  return {
    ...grid,
    children: grid.children.map((element) =>
      element.grid ? { ...element, grid: changeGridOf(element.grid, name, change) } : element
    )
  }
}

const withGrid = (design: Design, grid: DesignGrid): Design => ({
  ...design,
  window: { ...design.window, grid }
})

/** La grille de la fenêtre ou d'un cadre. null : ce cadre n'existe pas. */
export function gridOf(design: Design, container: Container): DesignGrid | null {
  const { grid } = design.window
  return container === null ? grid : (findElement(grid, container)?.grid ?? null)
}

/** Le cadre où se trouve l'élément ; null : directement dans la fenêtre. */
export function containerOf(design: Design, name: string): Container {
  const holds = (e: DesignElement): boolean =>
    e.grid?.children.some((child) => child.name === name) ?? false
  return allElements(design.window.grid).find(holds)?.name ?? null
}

/** Remplace la grille de la fenêtre ou d'un cadre. */
function replaceGrid(design: Design, container: Container, grid: DesignGrid): Design {
  if (container === null) return withGrid(design, grid)
  return changeElement(design, container, (element) => ({ ...element, grid }))
}

const BASE_NAMES: Record<ElementKind, string> = {
  label: 'texte',
  button: 'bouton',
  entry: 'champ',
  check: 'case',
  radio: 'option',
  frame: 'cadre',
  switch: 'interrupteur',
  slider: 'curseur',
  menu: 'menu'
}

/** Nom Python de l'élément suivant (`bouton1`, `bouton2`...), libre dans tout le programme. */
function freeName(base: string, taken: ReadonlySet<string>): { name: string; number: number } {
  let number = 1
  while (taken.has(`${base}${number}`)) number += 1
  return { name: `${base}${number}`, number }
}

/** Tous les noms déjà pris : ceux du dessin, et ceux du code de l'élève (`usedNames`). */
export function takenNames(design: Design, usedNames: readonly string[]): Set<string> {
  const names = new Set([...usedNames, WINDOW_NAME, LIBRARIES[design.library].prefix])
  for (const { name, settings } of allElements(design.window.grid)) {
    names.add(name)
    if (typeof settings.variable === 'string') names.add(settings.variable)
  }
  return names
}

/** Réglages de départ : le minimum pour que l'élément se voie et fonctionne tout de suite. */
function firstSettings(
  kind: ElementKind,
  name: string,
  number: number,
  design: Design,
  taken: ReadonlySet<string>
): Settings {
  const variable = (base: string): string => {
    const usable = !taken.has(base) && nameProblem(base) === null
    return usable ? base : freeName(base, taken).name
  }
  switch (kind) {
    case 'label':
      return { text: `Texte ${number}` }
    case 'button':
      return { text: `Bouton ${number}` }
    case 'check':
      return design.library === 'tkinter'
        ? { text: `Case ${number}`, variable: variable(`${name}_cochee`), checked: false }
        : { text: `Case ${number}`, checked: false }
    case 'switch':
      return { text: `Interrupteur ${number}`, checked: false }
    case 'radio': {
      // Un nouveau choix rejoint le dernier groupe ; le tout premier est coché au départ.
      const group = allElements(design.window.grid).findLast((e) => e.kind === 'radio')
      const text = `Option ${number}`
      const values = allElements(design.window.grid).map((e) => e.settings.value)
      let value = text
      for (let i = 2; values.includes(value); i++) value = `${text} (${i})`
      if (group) return { text, variable: group.settings.variable, value, checked: false }
      return { text, variable: variable('choix'), value, checked: true }
    }
    case 'slider':
      return { from: 0, to: 100 }
    case 'menu':
      return { values: ['Choix 1', 'Choix 2'] }
    case 'entry':
    case 'frame':
      return {}
  }
}

/** Ajoute un élément dans une case de la fenêtre ou d'un cadre. null : la case est prise. */
export function addElement(
  design: Design,
  kind: ElementKind,
  row: number,
  column: number,
  usedNames: readonly string[] = [],
  container: Container = null
): { design: Design; name: string } | null {
  const place: GridPlace = {
    row,
    column,
    rowSpan: 1,
    columnSpan: 1,
    padX: 10,
    padY: 10,
    sticky: ''
  }
  const grid = gridOf(design, container)
  if (!grid || !isFree(grid, place)) return null
  const taken = takenNames(design, usedNames)
  const { name, number } = freeName(BASE_NAMES[kind], taken)
  const element: DesignElement = {
    kind,
    name,
    settings: firstSettings(kind, name, number, design, taken),
    place,
    grid: kind === 'frame' ? { columns: {}, rows: {}, children: [] } : null
  }
  const children = [...grid.children, element]
  return { design: replaceGrid(design, container, { ...grid, children }), name }
}

/** Applique `change` à un élément, où qu'il soit. */
function changeElement(
  design: Design,
  name: string,
  change: (element: DesignElement) => DesignElement
): Design {
  return withGrid(
    design,
    changeGridOf(design.window.grid, name, (grid) => ({
      ...grid,
      children: grid.children.map((element) => (element.name === name ? change(element) : element))
    }))
  )
}

/** Change la place d'un élément dans sa grille. null : une case est prise, ou hors de la grille. */
export function setPlace(design: Design, name: string, change: Partial<GridPlace>): Design | null {
  const around = gridOf(design, containerOf(design, name))
  const element = around?.children.find((e) => e.name === name)
  if (!around || !element) return null
  const place = { ...element.place, ...change }
  if (!isFree(around, place, name)) return null
  return changeElement(design, name, (e) => ({ ...e, place }))
}

/**
 * Déplace un élément, avec son contenu si c'est un cadre. `container` : la grille d'arrivée (par
 * défaut, celle où il est). null : une case est prise, en dehors de la grille, ou un cadre irait
 * dans lui-même.
 */
export function moveElement(
  design: Design,
  name: string,
  row: number,
  column: number,
  container: Container = containerOf(design, name)
): Design | null {
  if (container === containerOf(design, name)) return setPlace(design, name, { row, column })
  const element = findElement(design.window.grid, name)
  if (!element) return null
  // Retiré d'abord : un cadre qu'on voudrait mettre dans lui-même n'est alors plus là.
  const removed = withGrid(
    design,
    changeGridOf(design.window.grid, name, (grid) => ({
      ...grid,
      children: grid.children.filter((e) => e !== element)
    }))
  )
  const grid = gridOf(removed, container)
  const place = { ...element.place, row, column }
  if (!grid || !isFree(grid, place)) return null
  const children = [...grid.children, { ...element, place }]
  return replaceGrid(removed, container, { ...grid, children })
}

/** Change le nom Python d'un élément. `checkDesign` refuse ensuite un nom déjà pris. */
export function renameElement(design: Design, name: string, newName: string): Design {
  return changeElement(design, name, (element) => ({ ...element, name: newName }))
}

/** Change un réglage ; `undefined` le retire (l'élément reprend son apparence habituelle). */
export function setSetting(
  design: Design,
  name: string,
  id: SettingId,
  value: SettingValue | undefined
): Design {
  const element = findElement(design.window.grid, name)
  if (!element || element.settings[id] === value) return design
  const changed = changeElement(design, name, (e) => {
    const settings = { ...e.settings, [id]: value }
    if (value === undefined) delete settings[id]
    // Dans son nouveau groupe, un choix n'est coché que s'il est le premier (voir plus bas).
    if (e.kind === 'radio' && id === 'variable') settings.checked = false
    return { ...e, settings }
  })
  if (element.kind !== 'radio') return changed
  const { grid } = changed.window
  if (id !== 'checked' || value !== true) return withGrid(design, checkOnePerGroup(grid))
  // Cocher un choix décoche les autres du même groupe.
  return withGrid(
    design,
    mapElements(grid, (e) =>
      e.kind === 'radio' && e.name !== name && e.settings.variable === element.settings.variable
        ? { ...e, settings: { ...e.settings, checked: false } }
        : e
    )
  )
}

/** Change le titre ou la taille de la fenêtre. */
export const setWindow = (
  design: Design,
  change: Partial<Pick<Design['window'], 'title' | 'size'>>
): Design => ({ ...design, window: { ...design.window, ...change } })

/** Étire une ligne ou une colonne quand la fenêtre ou le cadre s'agrandit ; 0 arrête. */
export function setStretch(
  design: Design,
  axis: Axis,
  index: number,
  weight: number,
  container: Container = null
): Design | null {
  const grid = gridOf(design, container)
  if (!grid || index >= MAX_TRACKS) return null
  const weights = { ...grid[weightsKey[axis]], [index]: weight }
  if (weight === 0) delete weights[index]
  return replaceGrid(design, container, { ...grid, [weightsKey[axis]]: weights })
}

/** Retire un élément, avec son contenu si c'est un cadre. */
export function removeElement(design: Design, name: string): Design {
  const grid = changeGridOf(design.window.grid, name, (g) => ({
    ...g,
    children: g.children.filter((element) => element.name !== name)
  }))
  return withGrid(design, checkOnePerGroup(grid))
}

/** Si le choix coché d'un groupe a disparu, le premier choix restant est coché. */
function checkOnePerGroup(grid: DesignGrid): DesignGrid {
  const radios = allElements(grid).filter((element) => element.kind === 'radio')
  const done = new Set(radios.filter((r) => r.settings.checked).map((r) => r.settings.variable))
  const toCheck = new Set<string>()
  for (const { name, settings } of radios) {
    if (done.has(settings.variable)) continue
    done.add(settings.variable)
    toCheck.add(name)
  }
  if (toCheck.size === 0) return grid
  return mapElements(grid, (element) =>
    toCheck.has(element.name)
      ? { ...element, settings: { ...element.settings, checked: true } }
      : element
  )
}

/** Applique `change` à tous les éléments, contenu des cadres compris. */
function mapElements(
  grid: DesignGrid,
  change: (element: DesignElement) => DesignElement
): DesignGrid {
  return {
    ...grid,
    children: grid.children.map((element) => {
      const changed = change(element)
      return changed.grid ? { ...changed, grid: mapElements(changed.grid, change) } : changed
    })
  }
}

/** Noms Python du premier dessin qui n'existent plus dans le second. */
export function lostNames(before: Design, after: Design): string[] {
  const kept = takenNames(after, [])
  return [...takenNames(before, [])].filter((name) => !kept.has(name))
}

const weightsKey = { row: 'rows', column: 'columns' } as const
const spanKey = { row: 'rowSpan', column: 'columnSpan' } as const

/** Insère une ligne (ou une colonne) vide avant `index`. null : la grille est pleine. */
export function insertTrack(
  design: Design,
  axis: Axis,
  index: number,
  container: Container = null
): Design | null {
  const grid = gridOf(design, container)
  if (!grid || gridSize(grid)[weightsKey[axis]] >= MAX_TRACKS) return null
  const weights = Object.entries(grid[weightsKey[axis]]).map(([i, weight]) => [
    Number(i) >= index ? Number(i) + 1 : Number(i),
    weight
  ])
  const children = grid.children.map((element) => {
    const { place } = element
    if (place[axis] >= index) return { ...element, place: { ...place, [axis]: place[axis] + 1 } }
    // Un élément étalé de part et d'autre s'agrandit, pour rester d'un seul tenant.
    if (!covers(place, axis, index)) return element
    return { ...element, place: { ...place, [spanKey[axis]]: place[spanKey[axis]] + 1 } }
  })
  return replaceGrid(design, container, {
    ...grid,
    [weightsKey[axis]]: Object.fromEntries(weights),
    children
  })
}

/** Retire une ligne (ou une colonne). null : elle contient encore un élément. */
export function removeTrack(
  design: Design,
  axis: Axis,
  index: number,
  container: Container = null
): Design | null {
  const grid = gridOf(design, container)
  if (!grid) return null
  const span = spanKey[axis]
  if (grid.children.some(({ place }) => place[span] === 1 && place[axis] === index)) return null
  const weights = Object.entries(grid[weightsKey[axis]])
    .filter(([i]) => Number(i) !== index)
    .map(([i, weight]) => [Number(i) > index ? Number(i) - 1 : Number(i), weight])
  const children = grid.children.map((element) => {
    const { place } = element
    if (place[axis] > index) return { ...element, place: { ...place, [axis]: place[axis] - 1 } }
    if (!covers(place, axis, index)) return element
    return { ...element, place: { ...place, [span]: place[span] - 1 } }
  })
  return replaceGrid(design, container, {
    ...grid,
    [weightsKey[axis]]: Object.fromEntries(weights),
    children
  })
}
