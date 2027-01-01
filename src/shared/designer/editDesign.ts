// Les gestes du dessin (étape 16B) : chacun donne un nouveau dessin, sans modifier l'ancien.

import { LIBRARIES } from './catalog'
import {
  allElements,
  WINDOW_NAME,
  type Design,
  type DesignElement,
  type DesignGrid,
  type DesignLibrary,
  type ElementKind,
  type GridPlace,
  type Settings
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
export function shownTracks(grid: DesignGrid): { rows: number; columns: number } {
  const size = gridSize(grid)
  return { rows: Math.max(4, size.rows + 1), columns: Math.max(3, size.columns + 1) }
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

/** La grille (fenêtre ou cadre) où se trouve l'élément. */
export function gridAround(grid: DesignGrid, name: string): DesignGrid | null {
  if (grid.children.some((element) => element.name === name)) return grid
  for (const element of grid.children) {
    const found = element.grid && gridAround(element.grid, name)
    if (found) return found
  }
  return null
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

function takenNames(design: Design, usedNames: readonly string[]): Set<string> {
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

/** Ajoute un élément dans une case de la fenêtre. null : la case est prise. */
export function addElement(
  design: Design,
  kind: ElementKind,
  row: number,
  column: number,
  usedNames: readonly string[] = []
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
  const { grid } = design.window
  if (!isFree(grid, place)) return null
  const taken = takenNames(design, usedNames)
  const { name, number } = freeName(BASE_NAMES[kind], taken)
  const element: DesignElement = {
    kind,
    name,
    settings: firstSettings(kind, name, number, design, taken),
    place,
    grid: kind === 'frame' ? { columns: {}, rows: {}, children: [] } : null
  }
  return { design: withGrid(design, { ...grid, children: [...grid.children, element] }), name }
}

/** Déplace un élément dans sa grille. null : une case est prise, ou en dehors de la grille. */
export function moveElement(
  design: Design,
  name: string,
  row: number,
  column: number
): Design | null {
  const around = gridAround(design.window.grid, name)
  const element = around?.children.find((e) => e.name === name)
  if (!around || !element) return null
  const place = { ...element.place, row, column }
  if (!isFree(around, place, name)) return null
  return withGrid(
    design,
    changeGridOf(design.window.grid, name, (grid) => ({
      ...grid,
      children: grid.children.map((e) => (e.name === name ? { ...e, place } : e))
    }))
  )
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
  const visit = (g: DesignGrid): DesignGrid => ({
    ...g,
    children: g.children.map((element) => ({
      ...element,
      settings: toCheck.has(element.name)
        ? { ...element.settings, checked: true }
        : element.settings,
      grid: element.grid && visit(element.grid)
    }))
  })
  return visit(grid)
}

/** Noms Python qui disparaissent du programme si on retire l'élément (et son contenu). */
export function namesRemovedWith(design: Design, name: string): string[] {
  const names = (d: Design): string[] => [...takenNames(d, [])]
  const kept = new Set(names(removeElement(design, name)))
  return names(design).filter((n) => !kept.has(n))
}

const weightsKey = { row: 'rows', column: 'columns' } as const
const spanKey = { row: 'rowSpan', column: 'columnSpan' } as const

/** Insère une ligne (ou une colonne) vide de la fenêtre avant `index`. null : la grille est pleine. */
export function insertTrack(design: Design, axis: Axis, index: number): Design | null {
  const { grid } = design.window
  if (gridSize(grid)[weightsKey[axis]] >= MAX_TRACKS) return null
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
  return withGrid(design, {
    ...grid,
    [weightsKey[axis]]: Object.fromEntries(weights),
    children
  })
}

/** Retire une ligne (ou une colonne) de la fenêtre. null : elle contient encore un élément. */
export function removeTrack(design: Design, axis: Axis, index: number): Design | null {
  const { grid } = design.window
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
  return withGrid(design, {
    ...grid,
    [weightsKey[axis]]: Object.fromEntries(weights),
    children
  })
}
