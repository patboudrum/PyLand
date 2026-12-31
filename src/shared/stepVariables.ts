// Panneau Variables du pas à pas : ce qui est montré, et ce qui vient de changer.
// Fonctions pures, sans dépendance Node ni DOM.

import type { StepPause, StepVariable } from './stepper'

export interface VariableRow {
  name: string
  value: string
  /** Type expliqué en français, pour l'infobulle : `nombre entier (int)`. */
  typeLabel: string
  /** Vrai si la dernière ligne exécutée a créé cette variable ou changé sa valeur. */
  changed: boolean
  /** Contenu d'un objet de l'élève ; null pour toute autre valeur. */
  attributes: VariableRow[] | null
}

export interface VariableSection {
  title: string
  /** null si les variables n'ont pas pu être lues. */
  rows: VariableRow[] | null
}

const TYPE_LABELS: Record<string, string> = {
  int: 'nombre entier',
  float: 'nombre à virgule',
  str: 'texte',
  bool: 'vrai ou faux',
  list: 'liste',
  dict: 'dictionnaire',
  tuple: 'tuple',
  set: 'ensemble',
  NoneType: 'rien'
}

export function typeLabel(type: string): string {
  const label = TYPE_LABELS[type]
  if (label) return `${label} (${type})`
  return type ? `objet ${type}` : ''
}

/**
 * Valeur telle que l'élève la lit. Python écrit un objet `<__main__.Chat object at 0x000001F2...>` :
 * on garde l'essentiel, `<objet Chat>`. Un texte de l'élève n'est jamais modifié.
 */
export function readableValue({ value, type }: StepVariable): string {
  if (type === 'str') return value
  return value.replace(/<(?:[\w.]+\.)?(\w+) object at 0x[0-9a-f]+>/gi, '<objet $1>')
}

/** Titre d'une section : le programme, ou la fonction où l'on se trouve. */
export function sectionTitle(functionName: string | null): string {
  if (functionName === null) return 'Programme'
  // `<lambda>`, `<genexpr>` : des noms internes de Python, inconnus de l'élève.
  return functionName.startsWith('<') ? 'Dans une expression' : `Dans ${functionName}`
}

/** Lignes à afficher. `before` : les valeurs de la pause précédente ; null si on ne les connaît pas. */
function toRows(variables: StepVariable[], before: StepVariable[] | null): VariableRow[] {
  const oldValues = new Map(before?.map((v) => [v.name, v]))
  return variables.map((variable) => {
    const old = oldValues.get(variable.name)
    return {
      name: variable.name,
      value: readableValue(variable),
      typeLabel: typeLabel(variable.type),
      changed: before !== null && (old?.value !== variable.value || old.type !== variable.type),
      attributes: variable.attributes
        ? toRows(variable.attributes, before === null ? null : (old?.attributes ?? []))
        : null
    }
  })
}

/**
 * Sections à afficher. Une valeur est « changée » par rapport à la pause précédente, au même
 * endroit : en entrant dans une fonction, ses paramètres viennent donc tous d'arriver. Sans pause
 * précédente, ou si elle n'a pas pu être lue, on ne marque rien.
 */
export function variableSections(pause: StepPause, previous: StepPause | null): VariableSection[] {
  return pause.scopes.map(({ functionName, variables }) => {
    const before = previous?.scopes.find((scope) => scope.functionName === functionName)
    // Endroit où l'on vient d'entrer : tout y est nouveau. Lecture manquée : on ne sait rien.
    const oldVariables = previous === null ? null : before ? before.variables : []
    return {
      title: sectionTitle(functionName),
      rows: variables && toRows(variables, oldVariables)
    }
  })
}
