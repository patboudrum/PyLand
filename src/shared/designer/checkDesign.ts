// Contrôles d'un dessin avant de l'écrire en Python. Chaque problème est une phrase pour l'élève.

import { LIBRARIES, type SettingSpec } from './catalog'
import {
  allElements,
  WINDOW_NAME,
  type Design,
  type DesignElement,
  type DesignGrid,
  type Margin,
  type SettingValue
} from './design'
import { isPythonName, nameProblem } from './names'

export interface DesignProblem {
  /** Nom de l'élément concerné ; null pour la fenêtre. */
  element: string | null
  message: string
}

const MAX_NUMBER = 1_000_000

const isCount = (value: number, min: number): boolean =>
  Number.isInteger(value) && value >= min && value <= MAX_NUMBER

const isColor = (value: unknown): boolean =>
  typeof value === 'string' &&
  /^(#[0-9a-f]{3}|#[0-9a-f]{6}|[a-z][a-z0-9]*( [a-z0-9]+)*)$/i.test(value)

function colorOk(value: SettingValue, pairAllowed: boolean): boolean {
  if (Array.isArray(value)) return pairAllowed && value.length === 2 && value.every(isColor)
  return isColor(value)
}

/** Ce qu'il faut à la place d'une valeur refusée ; null si elle convient. */
function expected(spec: SettingSpec, value: SettingValue, pairAllowed: boolean): string | null {
  switch (spec.type) {
    case 'text':
      return typeof value === 'string' ? null : 'un texte'
    case 'color':
      return colorOk(value, pairAllowed) ? null : 'une couleur, comme red ou #ff0000'
    case 'font':
      return typeof value === 'object' &&
        !Array.isArray(value) &&
        value.family.trim() !== '' &&
        isCount(value.size, 1)
        ? null
        : 'une police avec une taille entière'
    case 'number': {
      // Une largeur ou un arrondi ne peut pas être négatif ; les bornes d'un curseur, si.
      const min = spec.id === 'width' || spec.id === 'cornerRadius' ? 0 : -MAX_NUMBER
      const ok =
        typeof value === 'number' &&
        (spec.id === 'width' ? Number.isInteger(value) : Number.isFinite(value)) &&
        value >= min &&
        value <= MAX_NUMBER
      return ok ? null : 'un nombre'
    }
    case 'list':
      return Array.isArray(value) && value.length > 0 ? null : 'au moins un choix'
    case 'flag':
      return typeof value === 'boolean' ? null : 'oui ou non'
    case 'function':
      return typeof value === 'string' && isPythonName(value)
        ? null
        : 'le nom d’une fonction, sans parenthèses'
    case 'variable':
      return typeof value === 'string' ? null : 'le nom d’une variable'
  }
}

const marginOk = (margin: Margin): boolean =>
  (Array.isArray(margin) ? margin : [margin]).every((n) => isCount(n, 0))

function checkGrid(grid: DesignGrid, owner: string | null, problems: DesignProblem[]): void {
  for (const weights of [grid.columns, grid.rows]) {
    for (const [index, weight] of Object.entries(weights)) {
      if (!isCount(Number(index), 0) || !isCount(weight, 1))
        problems.push({
          element: owner,
          message: 'Une ligne ou une colonne qui s’étire a un poids entier, de 1 ou plus.'
        })
    }
  }
  grid.children.forEach((element, i) => {
    const { row, column, rowSpan, columnSpan, padX, padY, sticky } = element.place
    if (!isCount(row, 0) || !isCount(column, 0) || !isCount(rowSpan, 1) || !isCount(columnSpan, 1))
      problems.push({
        element: element.name,
        message: `La place de « ${element.name} » dans la grille n’est pas valide.`
      })
    if (!marginOk(padX) || !marginOk(padY))
      problems.push({
        element: element.name,
        message: `Les marges de « ${element.name} » sont des nombres entiers, de 0 ou plus.`
      })
    if (!/^n?s?e?w?$/.test(sticky))
      problems.push({
        element: element.name,
        message: `Les côtés où coller « ${element.name} » ne sont pas valides.`
      })
    for (const other of grid.children.slice(0, i)) {
      const p = other.place
      const top = Math.max(row, p.row)
      const left = Math.max(column, p.column)
      const overlap =
        top < Math.min(row + rowSpan, p.row + p.rowSpan) &&
        left < Math.min(column + columnSpan, p.column + p.columnSpan)
      if (overlap)
        problems.push({
          element: element.name,
          message: `« ${other.name} » et « ${element.name} » sont dans la même case (ligne ${top}, colonne ${left}).`
        })
    }
  })
}

function checkSettings(
  element: DesignElement,
  library: Design['library'],
  problems: DesignProblem[]
): void {
  const add = (message: string): void => void problems.push({ element: element.name, message })
  const spec = LIBRARIES[library].elements[element.kind]
  if (!spec) {
    add(`« ${element.name} » n’existe pas dans cette bibliothèque.`)
    return
  }
  if ((element.grid !== null) !== (element.kind === 'frame'))
    add(`Seul un cadre peut contenir d’autres éléments (« ${element.name} »).`)
  for (const setting of spec.settings) {
    const value = element.settings[setting.id]
    if (value === undefined) {
      if (setting.required) add(`Il manque le réglage « ${setting.label} » de « ${element.name} ».`)
      continue
    }
    const wanted = expected(setting, value, library === 'customtkinter')
    if (wanted) add(`« ${setting.label} » de « ${element.name} » : il faut ${wanted}.`)
  }
  for (const id of Object.keys(element.settings))
    if (!spec.settings.some((setting) => setting.id === id))
      add(`« ${element.name} » a un réglage inconnu (${id}).`)

  const { from, to, start, value } = element.settings
  if (element.kind === 'slider' && typeof from === 'number' && typeof to === 'number') {
    if (from >= to) add(`Le minimum de « ${element.name} » doit être plus petit que son maximum.`)
    else if (typeof start === 'number' && (start < from || start > to))
      add(`La valeur de départ de « ${element.name} » doit être entre ${from} et ${to}.`)
  }
  if (element.kind === 'radio' && value === '') add(`Il manque la valeur de « ${element.name} ».`)
}

/** Chaque groupe de choix uniques a des valeurs différentes, et un seul choix coché au départ. */
function checkRadioGroups(elements: DesignElement[], problems: DesignProblem[]): void {
  const groups = new Map<string, DesignElement[]>()
  for (const element of elements) {
    const group = element.settings.variable
    if (element.kind !== 'radio' || typeof group !== 'string') continue
    groups.set(group, [...(groups.get(group) ?? []), element])
  }
  for (const [group, radios] of groups) {
    const add = (message: string): void => void problems.push({ element: radios[0].name, message })
    if (new Set(radios.map((r) => r.settings.value)).size < radios.length)
      add(`Deux choix du groupe « ${group} » ont la même valeur.`)
    if (radios.filter((r) => r.settings.checked === true).length !== 1)
      add(`Un choix, et un seul, du groupe « ${group} » doit être coché au départ.`)
  }
}

/** `usedNames` : noms déjà pris par le code de l'élève, en dehors de la zone. */
function checkNames(
  design: Design,
  elements: DesignElement[],
  usedNames: readonly string[],
  problems: DesignProblem[]
): void {
  // Python ne distingue pas deux écritures d'un même caractère accentué.
  const key = (name: string): string => name.normalize('NFKC')
  const used = new Set(usedNames.map(key))
  const taken = new Set([WINDOW_NAME, LIBRARIES[design.library].prefix])
  const groups = new Set<string>()
  const claim = (name: string, owner: string): void => {
    const problem = nameProblem(name)
    if (problem) problems.push({ element: owner, message: problem })
    else if (used.has(key(name)))
      problems.push({
        element: owner,
        message: `« ${name} » est déjà utilisé dans ton programme. Choisis un autre nom.`
      })
    else if (taken.has(key(name)))
      problems.push({
        element: owner,
        message: `Le nom « ${name} » est déjà pris dans la fenêtre. Choisis un autre nom.`
      })
    taken.add(key(name))
  }
  for (const element of elements) {
    claim(element.name, element.name)
    const variable = element.settings.variable
    if (typeof variable !== 'string') continue
    // Les choix uniques d'un même groupe partagent leur variable ; une case a la sienne.
    if (element.kind === 'radio') {
      if (groups.has(key(variable))) continue
      groups.add(key(variable))
    }
    claim(variable, element.name)
  }
}

/** Tous les problèmes d'un dessin (liste vide : il peut être écrit). */
export function checkDesign(design: Design, usedNames: readonly string[] = []): DesignProblem[] {
  const problems: DesignProblem[] = []
  const { size, grid } = design.window
  if (size && (!isCount(size.width, 1) || !isCount(size.height, 1)))
    problems.push({
      element: null,
      message: 'La taille de la fenêtre est en nombres entiers, de 1 ou plus.'
    })
  if (design.appearance !== null && design.library === 'tkinter')
    problems.push({ element: null, message: 'Tkinter n’a pas de mode clair ou sombre.' })
  const elements = allElements(grid)
  checkNames(design, elements, usedNames, problems)
  checkGrid(grid, null, problems)
  for (const element of elements) {
    checkSettings(element, design.library, problems)
    if (element.grid) checkGrid(element.grid, element.name, problems)
  }
  checkRadioGroups(elements, problems)
  return problems
}
