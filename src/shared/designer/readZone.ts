// Code Python → dessin : relit le contenu de la zone « Interface », sans jamais l'exécuter.
//
// Une petite retouche à la main (un texte, une couleur, une place) est acceptée. Tout ce que le
// dessin ne pourrait pas garder est refusé : réécrire la zone ne doit rien faire perdre à l'élève.

import { LIBRARIES, variableClass, type ElementSpec, type SettingSpec } from './catalog'
import {
  WINDOW_NAME,
  type Design,
  type DesignElement,
  type DesignGrid,
  type DesignLibrary,
  type ElementKind,
  type GridPlace,
  type Margin,
  type Settings,
  type SettingValue
} from './design'
import {
  notRecognized,
  parseStatements,
  ZoneError,
  type Call,
  type Expression,
  type Statement
} from './pythonSyntax'

interface Variable {
  line: number
  pythonClass: string
  start: string | boolean | null
  used: boolean
}

interface ReadElement {
  line: number
  element: DesignElement
  spec: ElementSpec
  placed: boolean
}

const stringOf = (value: Expression | undefined): string | null =>
  value?.type === 'string' ? value.value : null
const numberOf = (value: Expression | undefined): number | null =>
  value?.type === 'number' ? value.value : null
const nameOf = (value: Expression | undefined): string | null =>
  value?.type === 'name' && value.path.length === 1 ? value.path[0] : null

/** Les textes d'une suite, ou null si elle contient autre chose. */
function stringsOf(items: Expression[]): string[] | null {
  const texts = items.map(stringOf)
  return texts.every((text) => text !== null) ? texts : null
}

function readValue(spec: SettingSpec, value: Expression): SettingValue | null {
  switch (spec.type) {
    case 'text':
      return stringOf(value)
    case 'number':
      return numberOf(value)
    case 'flag':
      return value.type === 'flag' ? value.value : null
    case 'function':
    case 'variable':
      return nameOf(value)
    case 'list':
      return value.type === 'list' ? stringsOf(value.items) : null
    case 'color':
      return value.type === 'tuple' ? stringsOf(value.items) : stringOf(value)
    case 'font': {
      if (value.type !== 'tuple' || value.items.length < 2 || value.items.length > 3) return null
      const family = stringOf(value.items[0])
      const size = numberOf(value.items[1])
      const style = value.items.length === 3 ? stringOf(value.items[2]) : 'normal'
      if (family === null || size === null || (style !== 'bold' && style !== 'normal')) return null
      return { family, size, bold: style === 'bold' }
    }
  }
}

function readMargin(value: Expression): Margin | null {
  if (value.type !== 'tuple') return numberOf(value)
  const [before, after] = value.items.map(numberOf)
  if (value.items.length !== 2 || before === null || after === null) return null
  return [before, after]
}

function readPlace(call: Call, line: number): GridPlace {
  const place: GridPlace = {
    row: -1,
    column: -1,
    rowSpan: 1,
    columnSpan: 1,
    padX: 0,
    padY: 0,
    sticky: ''
  }
  const names = {
    row: 'row',
    column: 'column',
    rowspan: 'rowSpan',
    columnspan: 'columnSpan'
  } as const
  for (const [option, value] of call.options) {
    let ok: boolean
    if (Object.hasOwn(names, option)) {
      const number = numberOf(value)
      if (number !== null) place[names[option as keyof typeof names]] = number
      ok = number !== null
    } else if (option === 'padx' || option === 'pady') {
      const margin = readMargin(value)
      if (margin !== null) place[option === 'padx' ? 'padX' : 'padY'] = margin
      ok = margin !== null
    } else if (option === 'sticky') {
      const sides = stringOf(value)
      ok = sides !== null && /^[nsew]*$/.test(sides)
      if (sides !== null) place.sticky = [...'nsew'].filter((side) => sides.includes(side)).join('')
    } else throw unknownSetting(line, option)
    if (!ok) throw badValue(line, option)
  }
  if (!call.options.has('row') || !call.options.has('column'))
    throw new ZoneError(line, 'Il faut indiquer la ligne (row) et la colonne (column).')
  return place
}

const unknownSetting = (line: number, option: string): ZoneError =>
  new ZoneError(line, `Le concepteur ne connaît pas le réglage « ${option} ».`)
const badValue = (line: number, option: string): ZoneError =>
  new ZoneError(line, `Le concepteur ne reconnaît pas la valeur de « ${option} ».`)

class ZoneReader {
  private library: DesignLibrary | null = null
  private design: Design | null = null
  private appearance: Design['appearance'] = null
  private readonly elements = new Map<string, ReadElement>()
  private readonly variables = new Map<string, Variable>()

  read(statements: Statement[], firstLine: number): Design {
    for (const statement of statements) this.readStatement(statement)
    if (!this.design) throw new ZoneError(firstLine, 'La fenêtre n’est pas créée dans la zone.')
    for (const { line, element, placed } of this.elements.values()) {
      if (!placed)
        throw new ZoneError(line, `« ${element.name} » n’est pas placé dans la grille (grid).`)
    }
    this.applyStartValues()
    return { ...this.design, appearance: this.appearance }
  }

  private readStatement(statement: Statement): void {
    const { line, target, call } = statement
    const [owner, method] = call.path
    if (call.path.length !== 2) throw notRecognized(line)
    const library = (Object.keys(LIBRARIES) as DesignLibrary[]).find(
      (id) => LIBRARIES[id].prefix === owner
    )
    if (library) {
      if (this.library !== null && this.library !== library)
        throw new ZoneError(line, 'La zone mélange Tkinter et CustomTkinter.')
      this.library = library
      if (target === null) this.readAppearance(method, call, line)
      else this.readCreation(target, method, call, library, line)
    } else if (target !== null) throw notRecognized(line)
    else if (owner === WINDOW_NAME) this.readWindowCall(method, call, line)
    else this.readElementCall(owner, method, call, line)
  }

  private readAppearance(method: string, call: Call, line: number): void {
    const mode = stringOf(call.args[0])?.toLowerCase()
    if (
      method !== 'set_appearance_mode' ||
      this.library !== 'customtkinter' ||
      call.args.length !== 1 ||
      call.options.size > 0 ||
      (mode !== 'light' && mode !== 'dark' && mode !== 'system')
    )
      throw notRecognized(line)
    this.appearance = mode
  }

  private readCreation(
    name: string,
    pythonClass: string,
    call: Call,
    library: DesignLibrary,
    line: number
  ): void {
    const spec = LIBRARIES[library]
    if (pythonClass === spec.windowClass) {
      if (this.design || name !== WINDOW_NAME || call.args.length + call.options.size > 0)
        throw new ZoneError(line, `La zone contient une seule fenêtre, nommée « ${WINDOW_NAME} ».`)
      this.design = {
        library,
        appearance: null,
        window: {
          title: library === 'tkinter' ? 'tk' : 'CTk',
          size: null,
          grid: { columns: {}, rows: {}, children: [] }
        }
      }
      return
    }
    if (name === WINDOW_NAME || this.elements.has(name) || this.variables.has(name))
      throw new ZoneError(line, `Le nom « ${name} » est utilisé deux fois dans la zone.`)
    if (pythonClass === 'StringVar' || pythonClass === 'BooleanVar') {
      this.readVariable(name, pythonClass, call, line)
      return
    }
    const kind = (Object.keys(spec.elements) as ElementKind[]).find(
      (id) => spec.elements[id]!.pythonClass === pythonClass
    )
    if (!kind)
      throw new ZoneError(line, `Le concepteur ne connaît pas l’élément « ${pythonClass} ».`)
    const elementSpec = spec.elements[kind]!
    const parent = this.gridOf(nameOf(call.args[0]))
    if (!parent || call.args.length !== 1)
      throw new ZoneError(
        line,
        `« ${name} » doit être créé dans la fenêtre ou dans un cadre qui existe déjà.`
      )
    const element: DesignElement = {
      kind,
      name,
      settings: this.readSettings(elementSpec, kind, call, line),
      // Remplacée par la vraie place à la lecture de `grid` ; sans elle, la zone est refusée.
      place: { row: 0, column: 0, rowSpan: 1, columnSpan: 1, padX: 0, padY: 0, sticky: '' },
      grid: kind === 'frame' ? { columns: {}, rows: {}, children: [] } : null
    }
    parent.children.push(element)
    this.elements.set(name, { line, element, spec: elementSpec, placed: false })
  }

  private readVariable(name: string, pythonClass: string, call: Call, line: number): void {
    const value = call.options.get('value')
    if (call.args.length > 0 || call.options.size > (value ? 1 : 0)) throw notRecognized(line)
    let start: Variable['start'] = null
    if (value) {
      const wanted = pythonClass === 'StringVar' ? 'string' : 'flag'
      if (value.type !== wanted) throw badValue(line, 'value')
      start = (value as { value: string | boolean }).value
    }
    this.variables.set(name, { line, pythonClass, start, used: false })
  }

  private readSettings(spec: ElementSpec, kind: ElementKind, call: Call, line: number): Settings {
    const settings: Settings = {}
    for (const [option, expression] of call.options) {
      const setting = spec.settings.find((s) => s.where === 'option' && s.python === option)
      if (!setting) throw unknownSetting(line, option)
      const value = readValue(setting, expression)
      if (value === null) throw badValue(line, option)
      if (setting.type === 'variable') {
        const variable = this.variables.get(String(value))
        if (variable?.pythonClass !== variableClass(kind))
          throw new ZoneError(
            line,
            `La variable « ${value} » doit être créée avant, avec ${variableClass(kind)}().`
          )
        variable.used = true
      }
      settings[setting.id] = value
    }
    for (const setting of spec.settings) {
      if (setting.required && setting.where === 'option' && settings[setting.id] === undefined)
        throw new ZoneError(line, `Il manque le réglage « ${setting.python} ».`)
      if (setting.type === 'flag') settings[setting.id] = false
    }
    return settings
  }

  private gridOf(name: string | null): DesignGrid | null {
    if (name === WINDOW_NAME) return this.design?.window.grid ?? null
    return name === null ? null : (this.elements.get(name)?.element.grid ?? null)
  }

  private readWeight(name: string, method: string, call: Call, line: number): boolean {
    const side = /^(?:grid_)?(column|row)configure$/.exec(method)?.[1]
    const grid = this.gridOf(name)
    if (!side || !grid) return false
    const index = numberOf(call.args[0])
    const weight = numberOf(call.options.get('weight'))
    if (index === null || weight === null || call.args.length !== 1 || call.options.size !== 1)
      throw notRecognized(line)
    const weights = side === 'column' ? grid.columns : grid.rows
    if (weight === 0) delete weights[index]
    else weights[index] = weight
    return true
  }

  private readWindowCall(method: string, call: Call, line: number): void {
    if (!this.design) throw new ZoneError(line, 'La fenêtre est utilisée avant d’être créée.')
    if (this.readWeight(WINDOW_NAME, method, call, line)) return
    const text = stringOf(call.args[0])
    if (text === null || call.args.length !== 1 || call.options.size > 0) throw notRecognized(line)
    if (method === 'title') this.design.window.title = text
    else if (method === 'geometry') {
      const size = /^(\d+)x(\d+)$/.exec(text)
      if (!size)
        throw new ZoneError(line, 'La taille s’écrit « largeur x hauteur », comme "300x200".')
      this.design.window.size = { width: Number(size[1]), height: Number(size[2]) }
    } else throw notRecognized(line)
  }

  private readElementCall(name: string, method: string, call: Call, line: number): void {
    const found = this.elements.get(name)
    if (!found) throw notRecognized(line)
    if (method === 'grid') {
      if (found.placed) throw new ZoneError(line, `« ${name} » est placé deux fois.`)
      if (call.args.length > 0) throw notRecognized(line)
      found.element.place = readPlace(call, line)
      found.placed = true
      return
    }
    if (this.readWeight(name, method, call, line)) return
    const setting = found.spec.settings.find((s) => s.where === 'method' && s.python === method)
    if (!setting || call.options.size > 0) throw notRecognized(line)
    if (setting.type === 'flag') {
      if (call.args.length > 0) throw notRecognized(line)
      found.element.settings[setting.id] = true
      return
    }
    const value = call.args.length === 1 ? readValue(setting, call.args[0]) : null
    if (value === null) throw badValue(line, method)
    found.element.settings[setting.id] = value
  }

  /** La valeur de départ d'une variable dit quelle case ou quel choix est coché. */
  private applyStartValues(): void {
    for (const [name, { line, start, used }] of this.variables) {
      if (!used)
        throw new ZoneError(line, `La variable « ${name} » ne sert à aucun élément de la fenêtre.`)
      let found = false
      for (const { element } of this.elements.values()) {
        const { settings, kind } = element
        if (settings.variable !== name) continue
        settings.checked = kind === 'radio' ? settings.value === start : start === true
        found ||= settings.checked
      }
      if (typeof start === 'string' && !found)
        throw new ZoneError(line, `Aucun choix n’a la valeur « ${start} ».`)
    }
  }
}

/** Lance une `ZoneError` si la zone n'est pas reconnue. `firstLine` : sa première ligne. */
export function readZone(content: string, firstLine: number): Design {
  return new ZoneReader().read(parseStatements(content, firstLine), firstLine)
}
