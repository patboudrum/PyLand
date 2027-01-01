import { useEffect, useRef } from 'react'
import { LIBRARIES, type SettingSpec } from '../../../../shared/designer/catalog'
import { transparentAllowed } from '../../../../shared/designer/colors'
import type {
  Appearance,
  ColorValue,
  Container,
  Design,
  DesignElement,
  FontValue,
  GridPlace,
  Margin,
  SettingValue
} from '../../../../shared/designer/design'
import {
  findElement,
  gridOf,
  MAX_TRACKS,
  renameElement,
  setPlace,
  setSetting,
  setStretch,
  setWindow,
  type Axis
} from '../../../../shared/designer/editDesign'
import {
  alignment,
  numberRule,
  parseList,
  withAlignment
} from '../../../../shared/designer/fieldValues'
import type { Designer } from '../../hooks/useDesigner'
import CommandField from './CommandField'
import { CheckField, ChoiceField, ColorField, NumberField, TextField } from './PropertyFields'

/** Polices proposées : présentes sous Windows, et remplacées par une proche ailleurs. */
const FONTS = ['Arial', 'Comic Sans MS', 'Courier New', 'Georgia', 'Times New Roman', 'Verdana']
const FIRST_FONT: FontValue = { family: 'Arial', size: 14, bold: false }

interface SectionProps {
  designer: Designer
  design: Design
}

/** Le panneau de droite : l'élément choisi, la ligne ou la colonne choisie, ou la fenêtre. */
function PropertiesPanel({ designer, design }: SectionProps): React.JSX.Element {
  const panelRef = useRef<HTMLElement>(null)

  // Un champ enregistre en perdant le focus. Cliquer ailleurs change la sélection, et F5 lance le
  // programme, avant que le focus ne bouge : il faut donc enregistrer d'abord.
  useEffect(() => {
    const focused = (): HTMLElement | null => {
      const active = document.activeElement
      return active instanceof HTMLElement && panelRef.current?.contains(active) ? active : null
    }
    const onPointerDown = (event: PointerEvent): void => {
      if (!panelRef.current?.contains(event.target as Node)) focused()?.blur()
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      const shortcut =
        /^F\d+$/.test(event.key) || (event.ctrlKey && /^[nos]$/i.test(event.key) && !event.altKey)
      const field = shortcut ? focused() : null
      field?.blur()
      field?.focus()
    }
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [])

  const { selection } = designer
  const element =
    selection?.kind === 'element' ? findElement(design.window.grid, selection.name) : null
  return (
    <aside ref={panelRef} className="designer-properties" aria-label="Propriétés">
      {element ? (
        <ElementProperties designer={designer} design={design} element={element} />
      ) : selection?.kind === 'track' ? (
        <TrackProperties
          designer={designer}
          design={design}
          axis={selection.axis}
          index={selection.index}
          container={selection.container}
        />
      ) : (
        <WindowProperties designer={designer} design={design} />
      )}
    </aside>
  )
}

function ElementProperties({
  designer,
  design,
  element
}: SectionProps & { element: DesignElement }): React.JSX.Element {
  const { name, kind } = element
  const spec = LIBRARIES[design.library].elements[kind]!
  const rename =
    (text: string) =>
    (d: Design): Design =>
      renameElement(d, name, text.trim())
  return (
    <>
      <h2>{spec.label}</h2>
      <TextField
        label="Nom dans le code"
        value={name}
        problem={(text) => designer.problem(rename(text))}
        onChange={(text) =>
          designer.change(rename(text), { select: { kind: 'element', name: text.trim() } })
        }
      />
      {spec.settings.map((setting) => (
        // `kind` dans la clé : un champ ouvert ne passe pas d'un élément à un autre, différent.
        <SettingField
          key={`${kind}-${setting.id}`}
          designer={designer}
          design={design}
          element={element}
          spec={setting}
        />
      ))}
      <PlaceFields designer={designer} element={element} />
    </>
  )
}

function SettingField({
  designer,
  design,
  element,
  spec
}: SectionProps & { element: DesignElement; spec: SettingSpec }): React.JSX.Element | null {
  const { name, kind, settings } = element
  const { id, label } = spec
  const value = settings[id]
  const python = spec.where === 'option' ? spec.python : undefined
  const set =
    (next: SettingValue | undefined) =>
    (d: Design): Design =>
      setSetting(d, name, id, next)

  switch (spec.type) {
    case 'text': {
      // La valeur d'un choix doit rester différente des autres : elle attend la fin de la frappe.
      const next = (text: string): SettingValue | undefined =>
        text === '' && !spec.required ? undefined : text
      return (
        <TextField
          label={label}
          python={python}
          value={String(value ?? '')}
          live={id !== 'value'}
          multiline={kind === 'label'}
          problem={(text) => designer.problem(set(next(text)))}
          onChange={(text, continuing) => designer.change(set(next(text)), { continuing })}
        />
      )
    }
    case 'variable':
      return (
        <TextField
          label={label}
          python={python}
          value={String(value ?? '')}
          problem={(text) => designer.problem(set(text.trim()))}
          onChange={(text) => designer.change(set(text.trim()))}
        />
      )
    case 'number':
      return (
        <NumberField
          label={label}
          python={python}
          value={typeof value === 'number' ? value : undefined}
          rule={numberRule(id, spec.required)}
          first={id === 'width' ? (design.library === 'tkinter' ? 20 : 200) : 0}
          problem={(next) => designer.problem(set(next))}
          onChange={(next) => designer.change(set(next))}
        />
      )
    case 'flag': {
      // Un groupe de choix en a toujours un de coché : on le change en cochant un autre.
      const fixed = kind === 'radio' && value === true
      return (
        <CheckField
          label={label}
          checked={value === true}
          disabled={fixed}
          title={fixed ? 'Pour le changer, coche un autre choix du groupe.' : undefined}
          onChange={(checked) => designer.change(set(checked))}
        />
      )
    }
    case 'list':
      return (
        <TextField
          label={`${label} (un par ligne)`}
          python={python}
          value={Array.isArray(value) ? value.join('\n') : ''}
          live
          multiline
          problem={(text) => {
            const parsed = parseList(text)
            return parsed.ok ? null : parsed.message
          }}
          onChange={(text, continuing) => {
            const parsed = parseList(text)
            if (parsed.ok) designer.change(set(parsed.value), { continuing })
          }}
        />
      )
    case 'color':
      return (
        <ColorField
          label={label}
          python={python}
          value={value as ColorValue | undefined}
          pairAllowed={design.library === 'customtkinter'}
          transparent={transparentAllowed(design.library, kind, id)}
          onChange={(next, continuing) => designer.change(set(next), { continuing })}
        />
      )
    case 'font':
      return (
        <FontFields
          value={value as FontValue | undefined}
          onChange={(next) => designer.change(set(next))}
        />
      )
    case 'function':
      return (
        <CommandField
          // Une création commencée pour un élément ne passe pas à un autre.
          key={name}
          designer={designer}
          design={design}
          element={element}
          label={label}
          onChange={(next) => designer.change(set(next))}
        />
      )
  }
}

function FontFields({
  value,
  onChange
}: {
  value: FontValue | undefined
  onChange: (value: FontValue | undefined) => void
}): React.JSX.Element {
  const font = value ?? FIRST_FONT
  const families = value && !FONTS.includes(value.family) ? [value.family, ...FONTS] : FONTS
  return (
    <div className="prop-group">
      <ChoiceField
        label="Police"
        python="font"
        value={value?.family ?? ''}
        choices={[['', 'Police habituelle'], ...families.map((f) => [f, f] as const)]}
        onChange={(family) => onChange(family === '' ? undefined : { ...font, family })}
      />
      <NumberField
        label="Taille du texte"
        value={value?.size}
        first={FIRST_FONT.size}
        rule={{ min: 6, max: 200, decimals: false, optional: value === undefined }}
        problem={() => null}
        onChange={(size) => size !== undefined && onChange({ ...font, size })}
      />
      <CheckField
        label="Gras"
        checked={value?.bold ?? false}
        onChange={(bold) => onChange({ ...font, bold })}
      />
    </div>
  )
}

function PlaceFields({
  designer,
  element
}: {
  designer: Designer
  element: DesignElement
}): React.JSX.Element {
  const { name, place } = element
  const set =
    (change: Partial<GridPlace>) =>
    (d: Design): Design | null =>
      setPlace(d, name, change)
  const number = (
    label: string,
    python: string,
    value: number,
    rule: { min: number; max: number },
    change: (value: number) => Partial<GridPlace>
  ): React.JSX.Element => (
    <NumberField
      key={label}
      label={label}
      python={python}
      value={value}
      rule={{ ...rule, decimals: false, optional: false }}
      problem={(next) => (next === undefined ? null : designer.problem(set(change(next))))}
      onChange={(next) => next !== undefined && designer.change(set(change(next)))}
    />
  )
  const index = { min: 0, max: MAX_TRACKS - 1 }
  const span = { min: 1, max: MAX_TRACKS }
  const pixels = { min: 0, max: 500 }
  /** Une marge écrite (avant, après) dans le code garde ses deux nombres. */
  const margin = (
    label: string,
    sides: [string, string],
    python: string,
    value: Margin,
    change: (value: Margin) => Partial<GridPlace>
  ): React.JSX.Element | React.JSX.Element[] =>
    Array.isArray(value)
      ? [
          number(sides[0], python, value[0], pixels, (n) => change([n, value[1]])),
          number(sides[1], python, value[1], pixels, (n) => change([value[0], n]))
        ]
      : number(label, python, value, pixels, change)

  return (
    <>
      <h3>Place dans la grille</h3>
      <div className="prop-columns">
        {number('Ligne', 'row', place.row, index, (row) => ({ row }))}
        {number('Colonne', 'column', place.column, index, (column) => ({ column }))}
        {number('Lignes occupées', 'rowspan', place.rowSpan, span, (rowSpan) => ({ rowSpan }))}
        {number('Colonnes occupées', 'columnspan', place.columnSpan, span, (columnSpan) => ({
          columnSpan
        }))}
      </div>
      <ChoiceField
        label="En largeur"
        python="sticky"
        value={alignment(place.sticky, 'horizontal')}
        choices={[
          ['center', 'Au centre de la case'],
          ['start', 'À gauche'],
          ['end', 'À droite'],
          ['stretch', 'Toute la largeur']
        ]}
        onChange={(next) =>
          designer.change(set({ sticky: withAlignment(place.sticky, 'horizontal', next) }))
        }
      />
      <ChoiceField
        label="En hauteur"
        python="sticky"
        value={alignment(place.sticky, 'vertical')}
        choices={[
          ['center', 'Au centre de la case'],
          ['start', 'En haut'],
          ['end', 'En bas'],
          ['stretch', 'Toute la hauteur']
        ]}
        onChange={(next) =>
          designer.change(set({ sticky: withAlignment(place.sticky, 'vertical', next) }))
        }
      />
      <div className="prop-columns">
        {margin(
          'Marges gauche et droite',
          ['Marge à gauche', 'Marge à droite'],
          'padx',
          place.padX,
          (padX) => ({ padX })
        )}
        {margin(
          'Marges haut et bas',
          ['Marge en haut', 'Marge en bas'],
          'pady',
          place.padY,
          (padY) => ({ padY })
        )}
      </div>
    </>
  )
}

function TrackProperties({
  designer,
  design,
  axis,
  index,
  container
}: SectionProps & { axis: Axis; index: number; container: Container }): React.JSX.Element {
  const grid = gridOf(design, container)
  const weight = (axis === 'row' ? grid?.rows : grid?.columns)?.[index] ?? 0
  const set =
    (next: number) =>
    (d: Design): Design | null =>
      setStretch(d, axis, index, next, container)
  const row = axis === 'row'
  return (
    <>
      <h2>
        {row ? `Ligne ${index}` : `Colonne ${index}`}
        {container !== null && ` de ${container}`}
      </h2>
      <CheckField
        label={`S’étire quand ${container === null ? 'la fenêtre' : 'le cadre'} s’agrandit`}
        checked={weight > 0}
        disabled={index >= MAX_TRACKS}
        onChange={(stretched) => designer.change(set(stretched ? 1 : 0))}
      />
      {weight > 0 && (
        <NumberField
          label="Part de l’espace"
          python="weight"
          value={weight}
          rule={{ min: 1, max: 100, decimals: false, optional: false }}
          problem={(next) => (next === undefined ? null : designer.problem(set(next)))}
          onChange={(next) => next !== undefined && designer.change(set(next))}
        />
      )}
      <p className="prop-help">
        Pour que le contenu s’étire aussi, choisis « {row ? 'Toute la hauteur' : 'Toute la largeur'}{' '}
        » dans les propriétés de l’élément.
      </p>
    </>
  )
}

function WindowProperties({ designer, design }: SectionProps): React.JSX.Element {
  const { title, size } = design.window
  const titled =
    (text: string) =>
    (d: Design): Design =>
      setWindow(d, { title: text })
  const sized = (label: string, side: 'width' | 'height'): React.JSX.Element | null =>
    size && (
      <NumberField
        label={label}
        value={size[side]}
        rule={{ min: 1, max: 5000, decimals: false, optional: false }}
        problem={() => null}
        onChange={(next) =>
          next !== undefined &&
          designer.change((d) => setWindow(d, { size: { ...size, [side]: next } }))
        }
      />
    )
  return (
    <>
      <h2>Fenêtre</h2>
      <TextField
        label="Titre"
        python="title"
        value={title}
        live
        problem={(text) => designer.problem(titled(text))}
        onChange={(text, continuing) => designer.change(titled(text), { continuing })}
      />
      {design.library === 'customtkinter' && (
        <ChoiceField<Appearance | ''>
          label="Mode"
          value={design.appearance ?? ''}
          choices={[
            ['', 'Habituel'],
            ['light', 'Clair'],
            ['dark', 'Sombre'],
            ['system', 'Comme l’ordinateur']
          ]}
          onChange={(mode) => designer.change((d) => ({ ...d, appearance: mode || null }))}
        />
      )}
      <CheckField
        label="Taille adaptée au contenu"
        checked={size === null}
        onChange={(fitted) =>
          designer.change((d) =>
            setWindow(d, { size: fitted ? null : { width: 400, height: 300 } })
          )
        }
      />
      <div className="prop-columns">
        {sized('Largeur', 'width')}
        {sized('Hauteur', 'height')}
      </div>
      <p className="prop-help">
        Clique sur un élément, ou sur le numéro d’une ligne ou d’une colonne, pour voir ses
        propriétés.
      </p>
    </>
  )
}

export default PropertiesPanel
