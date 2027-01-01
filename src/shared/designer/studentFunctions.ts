// La fonction qui réagit à un élément (`command=...`) : celles que l'élève a écrites, ce qui
// empêcherait la sienne de marcher, et l'écriture d'une nouvelle fonction au-dessus de la zone.

import type { Design, ElementKind } from './design'
import { takenNames } from './editDesign'
import { definedNames, nameProblem, withoutTexts } from './names'
import { aroundZone, outsideNames } from './program'

/** Combien de valeurs on peut donner à une fonction. */
interface Accepts {
  min: number
  max: number
}

/** Ce que la bibliothèque envoie à la fonction : le nom du paramètre, ou null si elle n'envoie rien. */
function sentValue(kind: ElementKind): string | null {
  return kind === 'slider' ? 'valeur' : kind === 'menu' ? 'choix' : null
}

/** Les paramètres écrits à partir de `start`, juste après la parenthèse ouvrante. */
function readParameters(code: string, start: number): Accepts {
  const parameters: string[] = ['']
  let depth = 0
  for (const char of code.slice(start)) {
    if (depth === 0 && char === ')') break
    if ('([{'.includes(char)) depth += 1
    else if (')]}'.includes(char)) depth -= 1
    if (depth === 0 && char === ',') parameters.push('')
    else parameters[parameters.length - 1] += char
  }
  const accepts = { min: 0, max: 0 }
  for (const parameter of parameters.map((text) => text.trim())) {
    if (parameter === '' || parameter === '/') continue
    if (parameter.startsWith('*')) {
      if (parameter !== '*' && !parameter.startsWith('**')) accepts.max = Infinity
      break // la suite ne se donne que par son nom
    }
    accepts.max += 1
    if (!parameter.includes('=')) accepts.min += 1
  }
  return accepts
}

/** Les fonctions d'un morceau de programme, hors des classes et des autres fonctions. */
function functionsIn(code: string): Map<string, Accepts> {
  const bare = withoutTexts(code)
  const found = new Map<string, Accepts>()
  for (const match of bare.matchAll(/^def[ \t]+([\p{L}_][\p{L}\p{Nd}_]*)[ \t]*\(/gmu))
    found.set(match[1], readParameters(bare, match.index + match[0].length))
  return found
}

/** Noms des fonctions qu'un élément peut utiliser : celles écrites au-dessus de la zone. */
export function usableFunctions(code: string): string[] {
  const around = aroundZone(code)
  return around ? [...functionsIn(around.above).keys()] : []
}

/** Pourquoi cette fonction ne marcherait pas avec cet élément, ou null. */
export function commandProblem(code: string, kind: ElementKind, name: string): string | null {
  const around = aroundZone(code)
  if (!around) return null
  const accepts = functionsIn(around.above).get(name)
  if (!accepts) {
    // Une fonction importée, par exemple : on ne sait pas ce qu'elle attend.
    if (definedNames(around.above).includes(name)) return null
    if (definedNames(around.below).includes(name))
      return `« ${name} » est écrite sous la zone « Interface » : Python ne la connaît pas encore quand il crée la fenêtre. Déplace-la au-dessus de la zone.`
    return `« ${name} » n’existe pas dans ton programme : il affichera une erreur. Crée cette fonction, ou choisis-en une autre.`
  }
  const sent = sentValue(kind)
  if (sent !== null && accepts.max < 1)
    return `« ${name} » doit avoir un paramètre, pour recevoir la valeur choisie : écris « def ${name}(${sent}): ».`
  if (accepts.min > (sent === null ? 0 : 1))
    return `« ${name} » attend plus de valeurs que cet élément n’en donne : écris « def ${name}(${sent ?? ''}): ».`
  return null
}

const key = (name: string): string => name.normalize('NFKC')

function namesInProgram(code: string, design: Design): Set<string> {
  return new Set([...takenNames(design, outsideNames(code))].map(key))
}

/** Pourquoi une nouvelle fonction ne peut pas porter ce nom, ou null. */
export function newFunctionProblem(code: string, design: Design, name: string): string | null {
  const problem = nameProblem(name)
  if (problem) return problem
  return namesInProgram(code, design).has(key(name))
    ? `« ${name} » est déjà utilisé dans ton programme. Choisis un autre nom.`
    : null
}

/** Nom proposé : celui que l'élément attend déjà s'il n'existe pas, sinon `clic_bouton1`. */
export function suggestFunctionName(
  code: string,
  design: Design,
  element: { kind: ElementKind; name: string; command?: string }
): string {
  const { kind, name, command } = element
  if (command !== undefined && newFunctionProblem(code, design, command) === null) return command
  const base = `${sentValue(kind) === null ? 'clic' : 'changer'}_${name}`
  const taken = namesInProgram(code, design)
  let free = base
  for (let i = 2; taken.has(key(free)); i++) free = `${base}_${i}`
  return free
}

/**
 * Écrit la fonction juste au-dessus de la zone, séparée par deux lignes vides comme dans les leçons.
 * Elle affiche un message : l'élève voit tout de suite que son élément et sa fonction sont reliés.
 * `line` : la ligne de ce message. null : le programme n'a pas de zone.
 */
export function addFunction(
  code: string,
  name: string,
  element: { kind: ElementKind; name: string }
): { code: string; line: number } | null {
  const around = aroundZone(code)
  if (!around) return null
  const { above, newline } = around
  const sent = sentValue(element.kind)
  const message =
    sent === null ? `"Clic sur ${element.name}"` : `"Nouvelle valeur de ${element.name} :", ${sent}`

  const ending = /(?:[ \t]*(?:\r\n|\r|\n))*$/.exec(above)![0]
  const blank = ending.split(/\r\n|\r|\n/).length - 2
  const padding = above.trim() === '' ? 0 : Math.max(0, 2 - blank)
  const start = above + newline.repeat(padding)
  const added = [`def ${name}(${sent ?? ''}):`, `    print(${message})`, '', '', '']
  return {
    code: start + added.join(newline) + code.slice(above.length),
    line: start.split(/\r\n|\r|\n/).length + 1
  }
}
