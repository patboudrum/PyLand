// Dessin → code Python : le contenu de la zone « Interface », écrit comme dans les leçons.

import { LIBRARIES, variableClass, type LibrarySpec, type SettingSpec } from './catalog'
import {
  WINDOW_NAME,
  type Design,
  type DesignElement,
  type DesignGrid,
  type GridPlace,
  type Margin,
  type SettingValue
} from './design'
import { pythonString } from './pythonSyntax'

/** Au-delà, une création s'écrit avec un réglage par ligne. */
const MAX_LINE = 88

function writeValue(spec: SettingSpec, value: SettingValue): string {
  // Le nom d'une fonction ou d'une variable s'écrit sans guillemets.
  if (spec.type === 'function' || spec.type === 'variable') return String(value)
  if (typeof value === 'string') return pythonString(value)
  if (typeof value === 'number') return String(value)
  if (typeof value === 'boolean') return value ? 'True' : 'False'
  if (Array.isArray(value)) {
    const items = value.map(pythonString).join(', ')
    return spec.type === 'color' ? `(${items})` : `[${items}]`
  }
  const bold = value.bold ? ', "bold"' : ''
  return `(${pythonString(value.family)}, ${value.size}${bold})`
}

const writeMargin = (margin: Margin): string =>
  Array.isArray(margin) ? `(${margin.join(', ')})` : String(margin)

function writePlace(name: string, place: GridPlace): string {
  const options = [`row=${place.row}`, `column=${place.column}`]
  if (place.rowSpan > 1) options.push(`rowspan=${place.rowSpan}`)
  if (place.columnSpan > 1) options.push(`columnspan=${place.columnSpan}`)
  if (place.padX !== 0) options.push(`padx=${writeMargin(place.padX)}`)
  if (place.padY !== 0) options.push(`pady=${writeMargin(place.padY)}`)
  if (place.sticky !== '') options.push(`sticky="${place.sticky}"`)
  return `${name}.grid(${options.join(', ')})`
}

function writeWeights(name: string, grid: DesignGrid): string[] {
  const lines = (method: string, weights: Record<number, number>): string[] =>
    Object.entries(weights).map(
      ([index, weight]) => `${name}.${method}(${index}, weight=${weight})`
    )
  return [...lines('grid_columnconfigure', grid.columns), ...lines('grid_rowconfigure', grid.rows)]
}

function writeCreation(line: string, args: string[]): string[] {
  const short = `${line}(${args.join(', ')})`
  if (short.length <= MAX_LINE) return [short]
  return [`${line}(`, ...args.map((arg) => `    ${arg},`), ')']
}

/** Un bloc de lignes par élément ; ceux d'un cadre suivent le cadre. */
function writeGrid(
  grid: DesignGrid,
  parent: string,
  library: LibrarySpec,
  variables: Map<string, SettingValue>,
  declared: Set<string>
): string[][] {
  return grid.children.flatMap((element) => {
    const block = writeElement(element, parent, library, variables, declared)
    if (!element.grid) return [block]
    return [block, ...writeGrid(element.grid, element.name, library, variables, declared)]
  })
}

function writeElement(
  element: DesignElement,
  parent: string,
  library: LibrarySpec,
  variables: Map<string, SettingValue>,
  declared: Set<string>
): string[] {
  const { name, kind, settings } = element
  const spec = library.elements[kind]!
  const lines: string[] = []

  const variable = settings.variable
  if (typeof variable === 'string' && !declared.has(variable)) {
    declared.add(variable)
    const start = variables.get(variable)
    const value =
      typeof start === 'string'
        ? `value=${pythonString(start)}`
        : start === true
          ? 'value=True'
          : ''
    lines.push(`${variable} = ${library.prefix}.${variableClass(kind)}(${value})`)
  }

  const args = [parent]
  const after: string[] = []
  for (const setting of spec.settings) {
    const value = settings[setting.id]
    if (value === undefined) continue
    if (setting.where === 'option') args.push(`${setting.python}=${writeValue(setting, value)}`)
    else if (setting.where === 'method' && setting.type !== 'flag')
      after.push(`${name}.${setting.python}(${writeValue(setting, value)})`)
    else if (setting.where === 'method' && value === true) after.push(`${name}.${setting.python}()`)
  }
  lines.push(...writeCreation(`${name} = ${library.prefix}.${spec.pythonClass}`, args))
  lines.push(writePlace(name, element.place))
  lines.push(...after)
  if (element.grid) lines.push(...writeWeights(name, element.grid))
  return lines
}

/** Valeur de départ de chaque variable : le choix coché d'un groupe, ou vrai pour une case cochée. */
function startValues(grid: DesignGrid, values = new Map<string, SettingValue>()): typeof values {
  for (const { kind, settings, grid: inner } of grid.children) {
    if (typeof settings.variable === 'string' && settings.checked === true)
      values.set(settings.variable, kind === 'radio' ? (settings.value ?? '') : true)
    if (inner) startValues(inner, values)
  }
  return values
}

/**
 * Lignes de la zone, sans les repères. Le dessin doit avoir passé `checkDesign` : un nom ou un
 * réglage invalide donnerait un programme qui ne fonctionne pas.
 */
export function writeZone(design: Design): string[] {
  const library = LIBRARIES[design.library]
  const { title, size, grid } = design.window
  const head: string[] = []
  if (design.appearance !== null)
    head.push(`${library.prefix}.set_appearance_mode("${design.appearance}")`)
  head.push(`${WINDOW_NAME} = ${library.prefix}.${library.windowClass}()`)
  head.push(`${WINDOW_NAME}.title(${pythonString(title)})`)
  if (size) head.push(`${WINDOW_NAME}.geometry("${size.width}x${size.height}")`)
  head.push(...writeWeights(WINDOW_NAME, grid))

  const blocks = writeGrid(grid, WINDOW_NAME, library, startValues(grid), new Set())
  return [head, ...blocks].flatMap((block, i) => (i === 0 ? block : ['', ...block]))
}
