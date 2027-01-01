// Dessins pour les tests : des constructeurs courts, et un générateur de dessins au hasard.

import { LIBRARIES } from './catalog'
import { checkDesign } from './checkDesign'
import type {
  Design,
  DesignElement,
  DesignGrid,
  DesignLibrary,
  ElementKind,
  GridPlace,
  Settings,
  SettingValue
} from './design'

export const grid = (
  children: DesignElement[] = [],
  extra: Partial<DesignGrid> = {}
): DesignGrid => ({
  columns: {},
  rows: {},
  children,
  ...extra
})

export function element(
  kind: ElementKind,
  name: string,
  place: Partial<GridPlace>,
  settings: Settings = {},
  inner: DesignGrid | null = kind === 'frame' ? grid() : null
): DesignElement {
  return {
    kind,
    name,
    settings,
    place: {
      row: 0,
      column: 0,
      rowSpan: 1,
      columnSpan: 1,
      padX: 0,
      padY: 0,
      sticky: '',
      ...place
    },
    grid: inner
  }
}

export const design = (
  library: DesignLibrary,
  children: DesignElement[] = [],
  extra: Partial<Omit<Design, 'library'>> = {}
): Design => ({
  library,
  appearance: null,
  window: { title: 'Essai', size: null, grid: grid(children) },
  ...extra
})

const TEXTS = [
  '',
  'Bonjour !',
  'Élève : 5 €',
  'a "b" \'c\'',
  'C:\\nouveau\\temp',
  'ligne 1\nligne 2\tfin',
  '# pas un commentaire',
  '# === Interface : fin ===',
  '🐍 emoji',
  '{x} %s \\',
  'Un texte assez long pour que la création de l’élément passe sur plusieurs lignes de code'
]

/** Même graine, même dessin : un échec se reproduit. Le dessin passe toujours `checkDesign`. */
export function randomDesign(library: DesignLibrary, seed: number): Design {
  let state = seed + 1
  const random = (max: number): number => {
    // Générateur « mulberry32 ».
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) % max
  }
  const pick = <T>(items: readonly T[]): T => items[random(items.length)]
  const ctk = library === 'customtkinter'
  const specs = LIBRARIES[library].elements
  let count = 0

  const color = (): SettingValue =>
    ctk && random(2) ? ['darkblue', '#ffaa00'] : pick(['red', '#00ff7f', 'light blue'])

  const settingsOf = (kind: ElementKind, name: string): Settings => {
    const settings: Settings = {}
    for (const spec of specs[kind]!.settings) {
      if (!spec.required && random(2)) continue
      if (spec.type === 'text') settings[spec.id] = spec.id === 'value' ? 'a"b' : pick(TEXTS)
      else if (spec.type === 'color') settings[spec.id] = color()
      else if (spec.type === 'font')
        settings[spec.id] = { family: 'Arial', size: 8 + random(20), bold: random(2) === 1 }
      else if (spec.type === 'list') settings[spec.id] = ['Français', 'English', pick(TEXTS)]
      else if (spec.type === 'flag') settings[spec.id] = kind === 'radio' || random(2) === 1
      else if (spec.type === 'function') settings[spec.id] = pick(['agir', 'éteindre'])
      else if (spec.type === 'variable') settings[spec.id] = `var_${name}`
      else if (spec.id === 'from') settings[spec.id] = 0 - random(10)
      else if (spec.id === 'to') settings[spec.id] = 10.5 + random(100)
      else settings[spec.id] = 5 + random(5)
    }
    return settings
  }

  const gridOf = (depth: number): DesignGrid => {
    const children: DesignElement[] = []
    const size = 1 + random(5)
    for (let row = 0; row < size; row++) {
      const kind = pick(Object.keys(specs) as ElementKind[])
      const usable = kind === 'frame' && depth >= 3 ? 'label' : kind
      const name = `${usable}_${(count += 1)}`
      const settings = settingsOf(usable, name)
      const place = {
        row,
        column: random(3),
        columnSpan: 1 + random(3),
        padX: random(2) ? random(20) : ([random(9), random(9)] as [number, number]),
        padY: random(20),
        sticky: pick(['', 'n', 'ew', 'nsew', 'se'])
      }
      const inner = usable === 'frame' ? gridOf(depth + 1) : null
      children.push(element(usable, name, place, settings, inner))
      if (usable === 'radio') {
        // Un deuxième choix dans le même groupe, non coché.
        const other = { ...settings, value: 'autre', checked: false }
        children.push(element('radio', `${name}_bis`, { row, column: 9 }, other))
      }
    }
    return {
      columns: random(2) ? { [random(3)]: 1 + random(3) } : {},
      rows: random(2) ? { 0: 1, 2: 2 } : {},
      children
    }
  }

  const result: Design = {
    library,
    appearance: ctk ? pick([null, 'light', 'dark', 'system'] as const) : null,
    window: {
      title: pick(TEXTS),
      size: random(2) ? { width: 300 + random(300), height: 200 } : null,
      grid: gridOf(0)
    }
  }
  const problems = checkDesign(result)
  if (problems.length > 0) throw new Error(`Graine ${seed} : ${problems[0].message}`)
  return result
}
