import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { RestartButton, RestartConfirm } from './LessonRestart'

describe('RestartButton', () => {
  it('est actif quand le code a changé', () => {
    const html = renderToStaticMarkup(<RestartButton available onClick={() => undefined} />)
    expect(html).toContain('Recommencer')
    expect(html).not.toContain('disabled')
  })

  it('est désactivé, avec une explication, quand il n’y a rien à remettre', () => {
    const html = renderToStaticMarkup(<RestartButton available={false} onClick={() => undefined} />)
    expect(html).toContain('disabled')
    expect(html).toContain('déjà celui du départ')
  })
})

describe('RestartConfirm', () => {
  it('prévient que le code sera remplacé, mentionne Ctrl+Z et propose de garder son code', () => {
    const html = renderToStaticMarkup(
      <RestartConfirm onConfirm={() => undefined} onCancel={() => undefined} />
    )
    expect(html).toContain('Ton code actuel sera remplacé')
    expect(html).toContain('Ctrl+Z')
    expect(html).toContain('Non, je garde mon code')
    expect(html).toContain('Oui, recommencer')
    expect(html).not.toContain('fichiers fournis')
  })

  it('prévient que les fichiers fournis seront aussi remis en état', () => {
    const html = renderToStaticMarkup(
      <RestartConfirm
        files={['courses.txt']}
        onConfirm={() => undefined}
        onCancel={() => undefined}
      />
    )
    expect(html).toContain('courses.txt')
    expect(html).toContain('Tes autres fichiers ne changent pas')
  })
})
