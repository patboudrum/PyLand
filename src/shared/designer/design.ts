// Concepteur d'interface (étape 16A) : la description d'une fenêtre dessinée.
//
// Cette description est la seule chose que le dessin manipule. `writeZone.ts` en fait du code
// Python, `readZone.ts` la retrouve à partir de ce code. Rien d'autre n'est enregistré : le fichier
// `.py` de l'élève suffit pour rouvrir son dessin.

/** Choisie à la création du dessin, sans conversion ensuite. */
export type DesignLibrary = 'tkinter' | 'customtkinter'

export type ElementKind =
  | 'label'
  | 'button'
  | 'entry'
  | 'check'
  | 'radio'
  | 'frame'
  // CustomTkinter seulement :
  | 'switch'
  | 'slider'
  | 'menu'

/** Une couleur, ou (CustomTkinter) un couple : mode clair, mode sombre. */
export type ColorValue = string | [light: string, dark: string]

export interface FontValue {
  family: string
  size: number
  bold: boolean
}

export type SettingValue = string | number | boolean | string[] | FontValue

/** Nom d'un réglage dans la description ; `catalog.ts` donne son nom en Python. */
export type SettingId =
  | 'text'
  | 'placeholder'
  | 'font'
  | 'textColor'
  | 'background'
  | 'hoverColor'
  | 'cornerRadius'
  | 'width'
  | 'values'
  | 'from'
  | 'to'
  | 'start'
  | 'variable'
  | 'value'
  | 'checked'
  | 'command'

export type Settings = Partial<Record<SettingId, SettingValue>>

/** Marge : la même des deux côtés, ou (avant, après). */
export type Margin = number | [before: number, after: number]

/** Place dans la grille du conteneur. Lignes et colonnes commencent à 0, comme dans le code. */
export interface GridPlace {
  row: number
  column: number
  rowSpan: number
  columnSpan: number
  padX: Margin
  padY: Margin
  /** Côtés auxquels l'élément est collé : des lettres de `nsew`, dans cet ordre. */
  sticky: string
}

/** La grille d'une fenêtre ou d'un cadre. */
export interface DesignGrid {
  /** Colonnes qui s'étirent : numéro → poids (1 ou plus). Les autres ont un poids de 0. */
  columns: Record<number, number>
  rows: Record<number, number>
  children: DesignElement[]
}

export interface DesignElement {
  kind: ElementKind
  /** Nom de la variable Python. */
  name: string
  settings: Settings
  place: GridPlace
  /** Le contenu d'un cadre ; null pour tout autre élément. */
  grid: DesignGrid | null
}

export interface DesignWindow {
  title: string
  /** null : la fenêtre s'adapte à son contenu. */
  size: { width: number; height: number } | null
  grid: DesignGrid
}

export type Appearance = 'light' | 'dark' | 'system'

export interface Design {
  library: DesignLibrary
  /** Mode clair ou sombre (CustomTkinter) ; null : le programme ne choisit rien. */
  appearance: Appearance | null
  window: DesignWindow
}

/** Nom de la fenêtre dans le code, comme dans les leçons (et dans `fenetre.mainloop()`). */
export const WINDOW_NAME = 'fenetre'

/** Ce qui contient une grille : le nom d'un cadre, ou null pour la fenêtre. */
export type Container = string | null

/** Tous les éléments, cadres compris, dans l'ordre du code. */
export function allElements(grid: DesignGrid): DesignElement[] {
  return grid.children.flatMap((element) => [
    element,
    ...(element.grid ? allElements(element.grid) : [])
  ])
}
