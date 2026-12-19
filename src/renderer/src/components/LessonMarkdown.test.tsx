import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import LessonMarkdown from './LessonMarkdown'

const render = (text: string): string => renderToStaticMarkup(<LessonMarkdown text={text} />)

describe('LessonMarkdown', () => {
  it('affiche titres, paragraphes, listes, code en ligne et blocs de code avec accents', () => {
    const html = render(
      '## Étape 1\n\nUtilise `print` pour écrire.\n\n- un\n- deux\n\n```python\nprint("é")\n```\n'
    )
    expect(html).toContain('<h2>Étape 1</h2>')
    expect(html).toContain('<code>print</code>')
    expect(html).toContain('<li>deux</li>')
    expect(html).toContain('<pre><code class="language-python">print(&quot;é&quot;)\n</code></pre>')
  })

  it('n’affiche jamais de HTML brut ni de script', () => {
    const html = render(
      'Avant <script>alert(1)</script> <img src=x onerror=alert(1)> <b>gras</b> après'
    )
    expect(html).not.toContain('<script')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('onerror')
    expect(html).not.toContain('<b>')
  })

  it('rend les liens non cliquables et ignore les images', () => {
    const html = render(
      'Voir [le site](https://exemple.org) et ![dessin](https://exemple.org/a.png)'
    )
    expect(html).not.toContain('<a')
    expect(html).not.toContain('href')
    expect(html).not.toContain('<img')
    expect(html).toContain('le site')
  })

  it('n’active pas les liens « javascript: »', () => {
    const html = render('[clic](javascript:alert(1))')
    expect(html).not.toContain('javascript:')
    expect(html).not.toContain('<a')
  })
})
