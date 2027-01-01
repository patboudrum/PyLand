// Dessin → lignes du code : ce qui s'allume dans l'éditeur quand l'élève choisit un élément.

import { WINDOW_NAME, type Container } from './design'
import { parseStatements, type Statement } from './pythonSyntax'

/** Un élément, une ligne ou une colonne de la fenêtre ou d'un cadre ; null : la fenêtre elle-même. */
export type DesignPart =
  | { kind: 'element'; name: string }
  | { kind: 'track'; axis: 'row' | 'column'; index: number; container: Container }
  | null

/** L'objet que l'instruction crée, ou dont elle appelle une méthode. */
const subject = ({ target, call }: Statement): string => target ?? call.path[0]

function isStretch({ call }: Statement, axis: 'row' | 'column', index: number): boolean {
  const method = call.path[1] ?? ''
  const [first] = call.args
  return (
    (method === `grid_${axis}configure` || method === `${axis}configure`) &&
    first?.type === 'number' &&
    first.value === index
  )
}

/**
 * Lignes de la zone qui décrivent cette partie, dans l'ordre. Une `ZoneError` est lancée si la zone
 * n'est pas comprise. `firstLine` : la première ligne de la zone dans le programme.
 */
export function partLines(content: string, firstLine: number, part: DesignPart): number[] {
  const statements = parseStatements(content, firstLine)
  const name = part?.kind === 'element' ? part.name : WINDOW_NAME
  // La variable d'une case ou d'un groupe de choix fait partie de l'élément.
  const creation = statements.find((statement) => statement.target === name)
  const option = part?.kind === 'element' ? creation?.call.options.get('variable') : undefined
  const variable = option?.type === 'name' ? option.path[0] : null

  return statements
    .filter((statement) => {
      const owner = subject(statement)
      if (part?.kind === 'track')
        return (
          owner === (part.container ?? WINDOW_NAME) && isStretch(statement, part.axis, part.index)
        )
      if (part === null && statement.call.path[1] === 'set_appearance_mode') return true
      return owner === name || (variable !== null && statement.target === variable)
    })
    .flatMap(({ line, endLine }) => Array.from({ length: endLine - line + 1 }, (_, i) => line + i))
}
