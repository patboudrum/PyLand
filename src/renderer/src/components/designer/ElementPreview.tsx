import type {
  DesignElement,
  DesignLibrary,
  FontValue,
  SettingValue
} from '../../../../shared/designer/design'

/** Couleur pour l'affichage. Les couleurs propres à Tkinter (`gray50`) sont ignorées par le navigateur. */
function cssColor(value: SettingValue | undefined, dark: boolean): string | undefined {
  const color = Array.isArray(value) ? value[dark ? 1 : 0] : value
  return typeof color === 'string' ? color.replaceAll(' ', '') : undefined
}

/** La taille d'une police est en points pour Tkinter, en pixels pour CustomTkinter. */
function cssFont(value: SettingValue | undefined, library: DesignLibrary): React.CSSProperties {
  if (typeof value !== 'object' || Array.isArray(value)) return {}
  const font: FontValue = value
  return {
    fontFamily: `"${font.family.replace(/["\\]/g, '')}", sans-serif`,
    fontSize: library === 'tkinter' ? `${font.size}pt` : font.size,
    fontWeight: font.bold ? 'bold' : 'normal'
  }
}

/** Ressemblance d'un élément (sans son contenu pour un cadre). Le vrai rendu vient d'Exécuter. */
function ElementPreview({
  element,
  library,
  dark
}: {
  element: DesignElement
  library: DesignLibrary
  dark: boolean
}): React.JSX.Element {
  const { kind, settings } = element
  const radius = settings.cornerRadius
  const style: React.CSSProperties = {
    color: cssColor(settings.textColor, dark),
    backgroundColor: cssColor(settings.background, dark),
    borderRadius: typeof radius === 'number' ? radius : undefined,
    ...cssFont(settings.font, library)
  }
  // Tkinter compte la largeur d'un champ en caractères.
  const width =
    typeof settings.width !== 'number'
      ? undefined
      : library === 'tkinter'
        ? `${settings.width}ch`
        : settings.width
  const text = String(settings.text ?? '')
  const className = `dw dw-${kind}`
  switch (kind) {
    case 'check':
    case 'radio':
    case 'switch':
      return (
        <span className={className} style={style}>
          <span className={settings.checked === true ? 'dw-mark dw-mark-on' : 'dw-mark'} />
          {text}
        </span>
      )
    case 'slider': {
      const [from, to] = [Number(settings.from), Number(settings.to)]
      const start = typeof settings.start === 'number' ? settings.start : (from + to) / 2
      return (
        <span className={className} style={{ width }}>
          <span
            className="dw-thumb"
            style={{ left: `${Math.min(100, Math.max(0, (100 * (start - from)) / (to - from)))}%` }}
          />
        </span>
      )
    }
    case 'menu':
      return (
        <span className={className} style={style}>
          {Array.isArray(settings.values) ? settings.values[0] : ''} <span>▾</span>
        </span>
      )
    case 'entry':
      return (
        <span className={className} style={{ ...style, width }}>
          {String(settings.placeholder ?? '')}
        </span>
      )
    default:
      return (
        <span className={className} style={style}>
          {text}
        </span>
      )
  }
}

export default ElementPreview
