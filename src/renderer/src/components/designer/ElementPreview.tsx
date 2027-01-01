import type { DesignElement, FontValue, SettingValue } from '../../../../shared/designer/design'

/** Couleur pour l'affichage. Les couleurs propres à Tkinter (`gray50`) sont ignorées par le navigateur. */
function cssColor(value: SettingValue | undefined, dark: boolean): string | undefined {
  const color = Array.isArray(value) ? value[dark ? 1 : 0] : value
  return typeof color === 'string' ? color.replaceAll(' ', '') : undefined
}

function cssFont(value: SettingValue | undefined): React.CSSProperties {
  if (typeof value !== 'object' || Array.isArray(value)) return {}
  const font: FontValue = value
  return {
    fontFamily: `"${font.family.replace(/["\\]/g, '')}", sans-serif`,
    fontSize: font.size,
    fontWeight: font.bold ? 'bold' : 'normal'
  }
}

/** Ressemblance d'un élément (sans son contenu pour un cadre). Le vrai rendu vient d'Exécuter. */
function ElementPreview({
  element,
  dark
}: {
  element: DesignElement
  dark: boolean
}): React.JSX.Element {
  const { kind, settings } = element
  const radius = settings.cornerRadius
  const style: React.CSSProperties = {
    color: cssColor(settings.textColor, dark),
    backgroundColor: cssColor(settings.background, dark),
    borderRadius: typeof radius === 'number' ? radius : undefined,
    ...cssFont(settings.font)
  }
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
        <span className={className}>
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
        <span className={className} style={style}>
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
