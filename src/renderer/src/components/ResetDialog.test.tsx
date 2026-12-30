import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import ResetDialog from './ResetDialog'

const render = (busy: boolean, error: string | null): string =>
  renderToStaticMarkup(
    <ResetDialog busy={busy} error={error} onCancel={() => undefined} onConfirm={() => undefined} />
  )

describe('ResetDialog', () => {
  it('prévient que c’est définitif et met le focus sur Annuler', () => {
    const html = render(false, null)
    expect(html).toContain('C’est définitif.')
    expect(html).toMatch(/data-autofocus="true"[^>]*>Annuler</)
    expect(html).not.toContain('role="alert"')
  })

  it('désactive « Tout effacer » pendant l’effacement', () => {
    expect(render(true, null)).toMatch(/disabled=""[^>]*>Tout effacer</)
  })

  it('affiche l’échec', () => {
    expect(render(false, 'Rien n’a été effacé.')).toContain('Rien n’a été effacé.')
  })
})
