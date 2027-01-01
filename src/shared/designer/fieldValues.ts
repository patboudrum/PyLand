// Ce que l'élève écrit dans un champ du panneau des propriétés ↔ la valeur du dessin (étape 16B2).

import type { SettingId } from './design'

export type Parsed<T> = { ok: true; value: T } | { ok: false; message: string }

export interface NumberRule {
  min: number
  max: number
  /** Nombres à virgule acceptés (bornes d'un curseur). */
  decimals: boolean
  /** Un champ vide retire le réglage ; sinon le nombre est obligatoire. */
  optional: boolean
}

/** Lit un nombre, avec une virgule ou un point. `undefined` : champ vide, réglage retiré. */
export function parseNumber(text: string, rule: NumberRule): Parsed<number | undefined> {
  const written = text.trim().replace(',', '.')
  if (written === '')
    return rule.optional
      ? { ok: true, value: undefined }
      : { ok: false, message: 'Il manque un nombre.' }
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(written))
    return { ok: false, message: 'Écris un nombre, avec des chiffres.' }
  const value = Number(written)
  if (!rule.decimals && !Number.isInteger(value))
    return { ok: false, message: 'Il faut un nombre entier, sans virgule.' }
  if (value < rule.min || value > rule.max)
    return { ok: false, message: `Il faut un nombre entre ${rule.min} et ${rule.max}.` }
  return { ok: true, value: value === 0 ? 0 : value } // jamais -0
}

/** Bornes des réglages en nombres ; le minimum obligatoire d'un curseur n'est pas ici. */
export function numberRule(id: SettingId, required: boolean): NumberRule {
  const optional = !required
  if (id === 'width') return { min: 1, max: 2000, decimals: false, optional }
  if (id === 'cornerRadius') return { min: 0, max: 200, decimals: false, optional }
  return { min: -1_000_000, max: 1_000_000, decimals: true, optional }
}

/** Les choix d'un menu : un par ligne, sans les lignes vides. */
export function parseList(text: string): Parsed<string[]> {
  const items = text
    .split(/\r\n|\r|\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '')
  return items.length > 0
    ? { ok: true, value: items }
    : { ok: false, message: 'Écris au moins un choix.' }
}

export type Alignment = 'start' | 'center' | 'end' | 'stretch'

const SIDES = { horizontal: ['w', 'e'], vertical: ['n', 's'] } as const

/** Position de l'élément dans sa case, d'après `sticky`. */
export function alignment(sticky: string, direction: keyof typeof SIDES): Alignment {
  const [start, end] = SIDES[direction].map((side) => sticky.includes(side))
  return start && end ? 'stretch' : start ? 'start' : end ? 'end' : 'center'
}

/** `sticky` avec une autre position dans une direction ; les lettres restent dans l'ordre `nsew`. */
export function withAlignment(
  sticky: string,
  direction: keyof typeof SIDES,
  next: Alignment
): string {
  const [start, end] = SIDES[direction]
  const wanted = new Set([...sticky].filter((side) => side !== start && side !== end))
  if (next === 'start' || next === 'stretch') wanted.add(start)
  if (next === 'end' || next === 'stretch') wanted.add(end)
  return [...'nsew'].filter((side) => wanted.has(side)).join('')
}
