// Les éléments que le concepteur sait dessiner, et leurs réglages. Pour en ajouter un : une entrée
// ici (et son nom dans `ElementKind`) ; l'écriture, la relecture et les contrôles suivent.

import type { DesignLibrary, ElementKind, SettingId } from './design'

export type SettingType =
  | 'text'
  | 'color'
  | 'font'
  | 'number'
  | 'list'
  | 'flag'
  /** Nom d'une fonction de l'élève, sans parenthèses. */
  | 'function'
  /** Nom d'une variable Tkinter (`BooleanVar` ou `StringVar`), créée juste avant l'élément. */
  | 'variable'

/**
 * Où le réglage s'écrit :
 * - `option` : entre les parenthèses de la création (`text="OK"`) ;
 * - `method` : sur une ligne à part (`curseur.set(30)`, `case.select()`) ;
 * - `variable` : valeur de départ de la variable de l'élément (`tk.BooleanVar(value=True)`).
 */
export type SettingPlace = 'option' | 'method' | 'variable'

export interface SettingSpec {
  id: SettingId
  label: string
  type: SettingType
  where: SettingPlace
  /** Nom de l'option ou de la méthode en Python. */
  python: string
  required: boolean
}

export interface ElementSpec {
  label: string
  /** Nom de la classe Python, sans `tk.` ni `ctk.`. */
  pythonClass: string
  /** Réglages, dans l'ordre où ils s'écrivent. */
  settings: readonly SettingSpec[]
}

export interface LibrarySpec {
  importLine: string
  /** Nom court du module dans le code. */
  prefix: 'tk' | 'ctk'
  windowClass: string
  elements: Partial<Record<ElementKind, ElementSpec>>
}

const option = (
  id: SettingId,
  label: string,
  type: SettingType,
  python: string,
  required = false
): SettingSpec => ({ id, label, type, where: 'option', python, required })

const TEXT = option('text', 'Texte', 'text', 'text', true)
const FONT = option('font', 'Police', 'font', 'font')
const TK_WIDTH = option('width', 'Largeur (en caractères)', 'number', 'width')
const CTK_WIDTH = option('width', 'Largeur (en pixels)', 'number', 'width')
const COMMAND = option('command', 'Fonction', 'function', 'command')
const VARIABLE = option('variable', 'Variable', 'variable', 'variable', true)
/** Les choix d'un même groupe partagent leur variable. */
const GROUP: SettingSpec = { ...VARIABLE, label: 'Groupe (variable)' }
const VALUE = option('value', 'Valeur donnée au code', 'text', 'value', true)
const CHECKED: SettingSpec = {
  id: 'checked',
  label: 'Coché au départ',
  type: 'flag',
  where: 'variable',
  python: 'value',
  required: true
}
const SELECTED: SettingSpec = { ...CHECKED, where: 'method', python: 'select' }

const TK_COLORS = [
  option('textColor', 'Couleur du texte', 'color', 'fg'),
  option('background', 'Couleur du fond', 'color', 'bg')
]
const CTK_TEXT_COLOR = option('textColor', 'Couleur du texte', 'color', 'text_color')
const CTK_BACKGROUND = option('background', 'Couleur du fond', 'color', 'fg_color')
const CTK_HOVER = option('hoverColor', 'Couleur au survol', 'color', 'hover_color')
const CTK_RADIUS = option('cornerRadius', 'Arrondi des coins', 'number', 'corner_radius')

export const LIBRARIES: Record<DesignLibrary, LibrarySpec> = {
  tkinter: {
    importLine: 'import tkinter as tk',
    prefix: 'tk',
    windowClass: 'Tk',
    elements: {
      label: { label: 'Texte', pythonClass: 'Label', settings: [TEXT, FONT, ...TK_COLORS] },
      button: {
        label: 'Bouton',
        pythonClass: 'Button',
        settings: [TEXT, FONT, ...TK_COLORS, COMMAND]
      },
      entry: {
        label: 'Champ de saisie',
        pythonClass: 'Entry',
        settings: [TK_WIDTH, FONT, ...TK_COLORS]
      },
      check: {
        label: 'Case à cocher',
        pythonClass: 'Checkbutton',
        settings: [TEXT, VARIABLE, CHECKED, FONT, ...TK_COLORS, COMMAND]
      },
      radio: {
        label: 'Choix unique',
        pythonClass: 'Radiobutton',
        settings: [TEXT, GROUP, VALUE, CHECKED, FONT, ...TK_COLORS, COMMAND]
      },
      frame: {
        label: 'Cadre',
        pythonClass: 'Frame',
        settings: [option('background', 'Couleur du fond', 'color', 'bg')]
      }
    }
  },
  customtkinter: {
    importLine: 'import customtkinter as ctk',
    prefix: 'ctk',
    windowClass: 'CTk',
    elements: {
      label: {
        label: 'Texte',
        pythonClass: 'CTkLabel',
        settings: [TEXT, FONT, CTK_TEXT_COLOR, CTK_BACKGROUND, CTK_RADIUS]
      },
      button: {
        label: 'Bouton',
        pythonClass: 'CTkButton',
        settings: [TEXT, FONT, CTK_BACKGROUND, CTK_HOVER, CTK_TEXT_COLOR, CTK_RADIUS, COMMAND]
      },
      entry: {
        label: 'Champ de saisie',
        pythonClass: 'CTkEntry',
        settings: [
          option('placeholder', 'Texte d’exemple', 'text', 'placeholder_text'),
          CTK_WIDTH,
          FONT,
          CTK_TEXT_COLOR,
          CTK_BACKGROUND
        ]
      },
      check: {
        label: 'Case à cocher',
        pythonClass: 'CTkCheckBox',
        settings: [TEXT, FONT, CTK_TEXT_COLOR, CTK_BACKGROUND, COMMAND, SELECTED]
      },
      radio: {
        label: 'Choix unique',
        pythonClass: 'CTkRadioButton',
        settings: [TEXT, GROUP, VALUE, CHECKED, FONT, CTK_TEXT_COLOR, CTK_BACKGROUND, COMMAND]
      },
      frame: {
        label: 'Cadre',
        pythonClass: 'CTkFrame',
        settings: [CTK_BACKGROUND, CTK_RADIUS]
      },
      switch: {
        label: 'Interrupteur',
        pythonClass: 'CTkSwitch',
        settings: [TEXT, FONT, CTK_TEXT_COLOR, COMMAND, SELECTED]
      },
      slider: {
        label: 'Curseur',
        pythonClass: 'CTkSlider',
        settings: [
          option('from', 'Minimum', 'number', 'from_', true),
          option('to', 'Maximum', 'number', 'to', true),
          CTK_WIDTH,
          COMMAND,
          {
            id: 'start',
            label: 'Valeur de départ',
            type: 'number',
            where: 'method',
            python: 'set',
            required: false
          }
        ]
      },
      menu: {
        label: 'Menu déroulant',
        pythonClass: 'CTkOptionMenu',
        settings: [
          option('values', 'Choix', 'list', 'values', true),
          CTK_BACKGROUND,
          CTK_TEXT_COLOR,
          COMMAND
        ]
      }
    }
  }
}

/** Classe de la variable d'un élément : vrai/faux pour une case, un texte pour un choix unique. */
export function variableClass(kind: ElementKind): 'BooleanVar' | 'StringVar' {
  return kind === 'radio' ? 'StringVar' : 'BooleanVar'
}
