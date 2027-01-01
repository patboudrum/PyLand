// Le programme complet de l'élève : où est la zone du concepteur, comment la relire, comment la
// remplacer. Tout ce qui est en dehors de la zone reste identique, au caractère près.

import { LIBRARIES } from './catalog'
import { checkDesign, type DesignProblem } from './checkDesign'
import { WINDOW_NAME, type Design } from './design'
import { definedNames, linesWithNames } from './names'
import { ZoneError } from './pythonSyntax'
import { partLines, type DesignPart } from './partLines'
import { readZone } from './readZone'
import { writeZone } from './writeZone'

export const ZONE_START = '# === Interface : début (zone gérée par le concepteur) ==='
export const ZONE_END = '# === Interface : fin ==='

type ZoneSearch =
  | { status: 'absente' }
  | { status: 'illisible'; line: number; message: string }
  | {
      status: 'ok'
      /** Code jusqu'au repère de début compris, et à partir du repère de fin. */
      before: string
      content: string
      after: string
      firstLine: number
      newline: string
    }

function findZone(code: string): ZoneSearch {
  const starts: { line: number; end: number }[] = []
  const ends: { line: number; start: number }[] = []
  let newline = '\n'
  let line = 0
  for (const match of code.matchAll(/([^\r\n]*)(\r\n|\r|\n|$)/g)) {
    line += 1
    const text = match[1].trimEnd()
    if (text === ZONE_START) {
      starts.push({ line, end: match.index + match[0].length })
      newline = match[2] || newline
    } else if (text === ZONE_END) ends.push({ line, start: match.index })
  }
  if (starts.length === 0 && ends.length === 0) return { status: 'absente' }
  const problem = (at: number, message: string): ZoneSearch => ({
    status: 'illisible',
    line: at,
    message
  })
  if (starts.length > 1)
    return problem(starts[1].line, 'Le programme contient deux zones d’interface.')
  if (ends.length > 1)
    return problem(ends[1].line, 'La fin de la zone d’interface est écrite deux fois.')
  if (starts.length === 0)
    return problem(ends[0].line, `Il manque le début de la zone : « ${ZONE_START} ».`)
  if (ends.length === 0)
    return problem(starts[0].line, `Il manque la fin de la zone : « ${ZONE_END} ».`)
  if (ends[0].line < starts[0].line)
    return problem(ends[0].line, 'La fin de la zone d’interface est placée avant son début.')
  return {
    status: 'ok',
    before: code.slice(0, starts[0].end),
    content: code.slice(starts[0].end, ends[0].start),
    after: code.slice(ends[0].start),
    firstLine: starts[0].line + 1,
    newline
  }
}

/** Le code de l'élève au-dessus et en dessous de la zone. null : pas de zone lisible. */
export function aroundZone(code: string): { above: string; below: string; newline: string } | null {
  const zone = findZone(code)
  if (zone.status !== 'ok') return null
  const { before, after, newline } = zone
  return { above: before.slice(0, before.lastIndexOf(ZONE_START)), below: after, newline }
}

export type ReadDesignResult =
  | { status: 'ok'; design: Design }
  /** Le programme n'a pas de zone : il n'a pas été fait avec le concepteur. */
  | { status: 'absente' }
  /** La zone existe, mais le concepteur ne la comprend pas : il ne doit pas y toucher. */
  | { status: 'illisible'; line: number; message: string }

/** Retrouve le dessin dans le programme, sans exécuter le code. */
export function readDesign(code: string): ReadDesignResult {
  const zone = findZone(code)
  if (zone.status !== 'ok') return zone
  try {
    return { status: 'ok', design: readZone(zone.content, zone.firstLine) }
  } catch (error) {
    if (!(error instanceof ZoneError)) throw error
    return { status: 'illisible', line: error.line, message: error.message }
  }
}

/** Lignes du programme (à partir de 1) qui décrivent cette partie du dessin. */
export function linesOfPart(code: string, part: DesignPart): number[] {
  const zone = findZone(code)
  if (zone.status !== 'ok') return []
  try {
    return partLines(zone.content, zone.firstLine, part)
  } catch (error) {
    if (!(error instanceof ZoneError)) throw error
    return []
  }
}

export type WriteDesignResult =
  { status: 'ok'; code: string } | { status: 'refuse'; problems: DesignProblem[] }

/** Noms créés par le code de l'élève, en dehors de la zone (sans le module `tk` ou `ctk`). */
export function outsideNames(code: string): string[] {
  const zone = findZone(code)
  const outside = zone.status === 'ok' ? `${zone.before}\n${zone.after}` : code
  const prefixes = Object.values(LIBRARIES).map((library): string => library.prefix)
  return definedNames(outside).filter((name) => !prefixes.includes(name))
}

/** Lignes (à partir de 1) où le code de l'élève, en dehors de la zone, utilise l'un de ces noms. */
export function linesUsing(code: string, names: readonly string[]): number[] {
  const zone = findZone(code)
  if (zone.status !== 'ok') return linesWithNames(code, names)
  const shift = zone.firstLine - 1 + zone.content.split(/\r\n|\r|\n/).length - 1
  return [
    ...linesWithNames(zone.before, names),
    ...linesWithNames(zone.after, names).map((line) => line + shift)
  ]
}

/** Un nouveau programme qui ouvre la fenêtre dessinée. */
export function newProgram(design: Design): WriteDesignResult {
  const problems = checkDesign(design)
  if (problems.length > 0) return { status: 'refuse', problems }
  const lines = [
    LIBRARIES[design.library].importLine,
    '',
    ZONE_START,
    ...writeZone(design),
    ZONE_END,
    '',
    `${WINDOW_NAME}.mainloop()`,
    ''
  ]
  return { status: 'ok', code: lines.join('\n') }
}

/**
 * Remplace la zone du programme par le nouveau dessin. Refusé, sans rien changer, si la zone
 * actuelle n'est pas comprise, si le dessin a un problème ou s'il change de bibliothèque.
 */
export function updateProgram(code: string, design: Design): WriteDesignResult {
  const refuse = (message: string): WriteDesignResult => ({
    status: 'refuse',
    problems: [{ element: null, message }]
  })
  const zone = findZone(code)
  const current = readDesign(code)
  if (current.status === 'illisible') return refuse(`Ligne ${current.line} : ${current.message}`)
  if (zone.status !== 'ok' || current.status !== 'ok')
    return refuse('Ce programme n’a pas de zone d’interface.')
  if (current.design.library !== design.library)
    return refuse('La bibliothèque d’une fenêtre ne change pas après sa création.')
  const problems = checkDesign(design, outsideNames(code))
  if (problems.length > 0) return { status: 'refuse', problems }
  const content = writeZone(design)
    .map((line) => line + zone.newline)
    .join('')
  return { status: 'ok', code: zone.before + content + zone.after }
}
