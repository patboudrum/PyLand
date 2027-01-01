// Les couleurs proposées par le panneau des propriétés (étape 16B2), et le contrôle de celles que
// l'élève écrit. Un nom inconnu de Tkinter arrêterait son programme : autant le dire tout de suite.

import type { DesignLibrary, ElementKind, SettingId } from './design'

/** Palette : le nom français est affiché, le nom anglais est écrit dans le code. */
export const PALETTE: readonly { value: string; label: string }[] = [
  { value: 'white', label: 'Blanc' },
  { value: 'lightgray', label: 'Gris clair' },
  { value: 'gray', label: 'Gris' },
  { value: 'black', label: 'Noir' },
  { value: 'red', label: 'Rouge' },
  { value: 'orange', label: 'Orange' },
  { value: 'gold', label: 'Or' },
  { value: 'yellow', label: 'Jaune' },
  { value: 'lightgreen', label: 'Vert clair' },
  { value: 'green', label: 'Vert' },
  { value: 'turquoise', label: 'Turquoise' },
  { value: 'lightblue', label: 'Bleu clair' },
  { value: 'blue', label: 'Bleu' },
  { value: 'navy', label: 'Bleu marine' },
  { value: 'purple', label: 'Violet' },
  { value: 'pink', label: 'Rose' },
  { value: 'brown', label: 'Marron' },
  { value: 'beige', label: 'Beige' }
]

/** Noms connus à la fois de Tkinter et du navigateur (contrôlés avec le vrai Tkinter). */
export const COLOR_NAMES: ReadonlySet<string> = new Set(
  `
  aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet
  brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue
  darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange
  darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise
  darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen
  fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred
  indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
  lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen
  lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta
  maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue
  mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin
  navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen
  paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple red rosybrown
  royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue
  slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat
  white whitesmoke yellow yellowgreen
  `
    .trim()
    .split(/\s+/)
)

/** CustomTkinter n'accepte `transparent` que pour le fond de ces éléments ; Tkinter, jamais. */
export function transparentAllowed(
  library: DesignLibrary,
  kind: ElementKind,
  setting: SettingId
): boolean {
  return (
    library === 'customtkinter' &&
    setting === 'background' &&
    ['label', 'button', 'entry', 'frame'].includes(kind)
  )
}

const simple = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Ce qui ne va pas dans une couleur écrite par l'élève, ou null. */
export function colorProblem(text: string, transparentOk: boolean): string | null {
  const color = text.trim().toLowerCase()
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(color)) return null
  if (color === 'transparent')
    return transparentOk ? null : '« transparent » n’est pas possible pour ce réglage.'
  if (COLOR_NAMES.has(color.replaceAll(' ', ''))) return null
  // Nuances de gris de Tkinter : gray0 à gray100.
  const shade = /^gr[ae]y(\d{1,3})$/.exec(color)
  if (shade && Number(shade[1]) <= 100) return null
  const french = PALETTE.find(({ label }) => simple(label) === simple(text.trim()))
  if (french) return `En Python, cette couleur s’écrit « ${french.value} ».`
  return 'Couleur inconnue : écris un nom anglais, comme red, ou un code, comme #ff0000.'
}
