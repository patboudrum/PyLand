import { useId, useRef, useState } from 'react'
import type { ColorValue } from '../../../../shared/designer/design'
import { colorProblem, PALETTE } from '../../../../shared/designer/colors'
import { historyAction } from '../../../../shared/historyKeys'
import { parseNumber, type NumberRule } from '../../../../shared/designer/fieldValues'

/** Ligne du panneau : le nom français, et le nom du réglage dans le code. */
function FieldLabel({
  id,
  label,
  python
}: {
  id: string
  label: string
  python?: string
}): React.JSX.Element {
  return (
    <label htmlFor={id} className="prop-label">
      {label} {python && <code>{python}</code>}
    </label>
  )
}

interface TextFieldProps {
  label: string
  python?: string
  value: string
  /** Pourquoi ce texte ne convient pas, ou null. Affiché pendant la frappe. */
  problem: (text: string) => string | null
  /** `continuing` : suite de la même frappe (un seul Ctrl+Z annule le tout). */
  onChange: (text: string, continuing: boolean) => void
  /** Le dessin suit chaque lettre ; sinon, il attend Entrée ou la sortie du champ. */
  live?: boolean
  multiline?: boolean
  placeholder?: string
  /** Texte suivant avec les flèches haut et bas (nombres) ; null : pas plus loin. */
  onStep?: (direction: 1 | -1) => void
  /** Boutons à droite du champ. */
  children?: React.ReactNode
}

/**
 * Un champ de texte. Ce que l'élève tape reste affiché tant qu'il est dans le champ, même si ce
 * n'est pas encore valable ; en sortant, le champ montre de nouveau la valeur du programme.
 */
export function TextField({
  label,
  python,
  value,
  problem,
  onChange,
  live = false,
  multiline = false,
  placeholder,
  onStep,
  children
}: TextFieldProps): React.JSX.Element {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const typing = useRef(false)
  const error = draft === null || draft === value ? null : problem(draft)

  const commit = (): void => {
    if (!live && draft !== null && draft !== value && error === null) onChange(draft, false)
  }
  const shared = {
    id,
    value: draft ?? value,
    placeholder,
    spellCheck: false,
    autoComplete: 'off',
    'aria-invalid': error !== null,
    'aria-describedby': error === null ? undefined : `${id}-erreur`,
    onFocus: () => {
      typing.current = false
    },
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const text = event.target.value
      setDraft(text)
      if (!live || problem(text) !== null) return
      onChange(text, typing.current)
      typing.current = true
    },
    onBlur: () => {
      commit()
      setDraft(null)
    },
    onKeyDown: (event: React.KeyboardEvent) => {
      if (historyAction(event)) {
        event.preventDefault()
        // Ce qui n'est pas encore dans le programme s'efface d'abord. Sinon, l'historique du dessin
        // (`useHistoryKeys`) annule d'un coup ce que l'élève vient de taper ici.
        if (draft !== null && draft !== value) event.stopPropagation()
        setDraft(null)
        typing.current = false
        return
      }
      if (event.key === 'Enter' && !multiline) {
        // Sinon la même touche appuierait sur le bouton de la boîte qui vient peut-être de s'ouvrir.
        event.preventDefault()
        if (error !== null) return
        commit()
        setDraft(null)
      } else if (event.key === 'Escape' && !live) setDraft(null)
      else if (onStep && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        event.preventDefault()
        setDraft(null)
        onStep(event.key === 'ArrowUp' ? 1 : -1)
      }
    }
  }
  return (
    <div className="prop-field">
      <FieldLabel id={id} label={label} python={python} />
      <div className="prop-row">
        {multiline ? (
          <textarea className="prop-input" rows={3} {...shared} />
        ) : (
          <input className="prop-input" type="text" {...shared} />
        )}
        {children}
      </div>
      {error && (
        <p id={`${id}-erreur`} className="prop-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

interface NumberFieldProps {
  label: string
  python?: string
  value: number | undefined
  rule: NumberRule
  /** Premier nombre donné par les boutons quand le champ est vide. */
  first?: number
  problem: (value: number | undefined) => string | null
  onChange: (value: number | undefined) => void
}

/** Un nombre, à écrire ou à changer avec les boutons − et + (ou les flèches haut et bas). */
export function NumberField({
  label,
  python,
  value,
  rule,
  first = rule.min,
  problem,
  onChange
}: NumberFieldProps): React.JSX.Element {
  const inRange = (next: number): boolean => next >= rule.min && next <= rule.max
  const stepped = (direction: 1 | -1): number => (value === undefined ? first : value + direction)
  const step = (direction: 1 | -1): void => {
    if (inRange(stepped(direction))) onChange(stepped(direction))
  }
  return (
    <TextField
      label={label}
      python={python}
      value={value === undefined ? '' : String(value)}
      placeholder={rule.optional ? 'habituel' : undefined}
      problem={(text) => {
        const parsed = parseNumber(text, rule)
        return parsed.ok ? problem(parsed.value) : parsed.message
      }}
      onChange={(text) => {
        const parsed = parseNumber(text, rule)
        if (parsed.ok) onChange(parsed.value)
      }}
      onStep={step}
    >
      {([-1, 1] as const).map((direction) => (
        <button
          key={direction}
          type="button"
          className="prop-step"
          tabIndex={-1}
          aria-label={`${direction === 1 ? 'Augmenter' : 'Diminuer'} : ${label}`}
          disabled={!inRange(stepped(direction))}
          onClick={() => step(direction)}
        >
          {direction === 1 ? '+' : '−'}
        </button>
      ))}
    </TextField>
  )
}

export function CheckField({
  label,
  checked,
  disabled = false,
  title,
  onChange
}: {
  label: string
  checked: boolean
  disabled?: boolean
  title?: string
  onChange: (checked: boolean) => void
}): React.JSX.Element {
  return (
    <label className="prop-check" title={title}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  )
}

export function ChoiceField<T extends string>({
  label,
  python,
  value,
  choices,
  onChange
}: {
  label: string
  python?: string
  value: T
  choices: readonly (readonly [value: T, label: string])[]
  onChange: (value: T) => void
}): React.JSX.Element {
  const id = useId()
  return (
    <div className="prop-field">
      <FieldLabel id={id} label={label} python={python} />
      <select
        id={id}
        className="prop-input"
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {choices.map(([choice, text]) => (
          <option key={choice} value={choice}>
            {text}
          </option>
        ))}
      </select>
    </div>
  )
}

/** Couleur montrée dans un carré ; une couleur propre à Tkinter reste vide. */
const swatch = (color: string): React.CSSProperties => ({
  backgroundColor: color.replaceAll(' ', '')
})

/** Le sélecteur du navigateur veut `#rrggbb`. */
const asHex = (color: string): string =>
  /^#[0-9a-f]{6}$/i.test(color)
    ? color
    : /^#[0-9a-f]{3}$/i.test(color)
      ? `#${[...color.slice(1)].map((digit) => digit + digit).join('')}`
      : '#808080'

function OneColor({
  label,
  python,
  value,
  optional,
  transparent,
  onChange
}: {
  label: string
  python?: string
  value: string
  optional: boolean
  transparent: boolean
  onChange: (value: string | undefined, continuing: boolean) => void
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const picking = useRef(false)
  const pick = (color: string | undefined): void => {
    setOpen(false)
    onChange(color, false)
  }
  return (
    <>
      <TextField
        label={label}
        python={python}
        value={value}
        placeholder="habituelle"
        problem={(text) => {
          if (text.trim() === '') return optional ? null : 'Il manque une couleur.'
          return colorProblem(text, transparent)
        }}
        onChange={(text) => onChange(text.trim() || undefined, false)}
      >
        <button
          type="button"
          className="prop-swatch"
          style={swatch(value)}
          aria-label={`Choisir : ${label}`}
          aria-expanded={open}
          title="Choisir une couleur"
          onClick={() => {
            picking.current = false
            setOpen(!open)
          }}
        />
      </TextField>
      {open && (
        <div className="prop-palette" role="group" aria-label={`Couleurs : ${label}`}>
          {PALETTE.map((color) => (
            <button
              key={color.value}
              type="button"
              className="prop-swatch"
              style={swatch(color.value)}
              aria-label={color.label}
              title={`${color.label} (${color.value})`}
              onClick={() => pick(color.value)}
            />
          ))}
          <label className="prop-other">
            Autre
            <input
              type="color"
              value={asHex(value)}
              onChange={(event) => {
                onChange(event.target.value, picking.current)
                picking.current = true
              }}
            />
          </label>
          {transparent && (
            <button type="button" className="prop-small" onClick={() => pick('transparent')}>
              Transparent
            </button>
          )}
          {optional && value !== '' && (
            <button type="button" className="prop-small" onClick={() => pick(undefined)}>
              Couleur habituelle
            </button>
          )}
        </div>
      )}
    </>
  )
}

/** Une couleur ou, avec CustomTkinter, une pour le mode clair et une pour le mode sombre. */
export function ColorField({
  label,
  python,
  value,
  pairAllowed,
  transparent,
  onChange
}: {
  label: string
  python?: string
  value: ColorValue | undefined
  pairAllowed: boolean
  transparent: boolean
  onChange: (value: ColorValue | undefined, continuing: boolean) => void
}): React.JSX.Element {
  const pair = Array.isArray(value)
  return (
    <div className="prop-group">
      {pair ? (
        (['mode clair', 'mode sombre'] as const).map((mode, i) => (
          <OneColor
            key={mode}
            label={`${label}, ${mode}`}
            python={i === 0 ? python : undefined}
            value={value[i]}
            optional={false}
            transparent={false}
            onChange={(color, continuing) => {
              if (color !== undefined)
                onChange(i === 0 ? [color, value[1]] : [value[0], color], continuing)
            }}
          />
        ))
      ) : (
        <OneColor
          label={label}
          python={python}
          value={value ?? ''}
          optional
          transparent={transparent}
          onChange={onChange}
        />
      )}
      {pairAllowed && value !== undefined && value !== 'transparent' && (
        <CheckField
          label="Une couleur par mode (clair, sombre)"
          checked={pair}
          onChange={(wanted) => onChange(wanted ? [String(value), String(value)] : value[0], false)}
        />
      )}
    </div>
  )
}
