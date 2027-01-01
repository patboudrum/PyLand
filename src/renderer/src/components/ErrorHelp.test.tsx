import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { ErrorExplanation } from '../../../shared/errorExplain'
import type { RunError } from '../../../shared/runError'
import type { RunState } from '../hooks/useRun'
import Console from './Console'
import ErrorHelp from './ErrorHelp'

const explanation: ErrorExplanation = {
  type: 'NameError',
  message: "name 'prenon' is not defined. Did you mean: 'prenom'?",
  suggestion: 'prenom',
  title: 'Python ne connaît pas le nom « prenon »',
  explanation: 'Le nom `prenon` est **inconnu**.',
  hints: ['Vérifie l’orthographe.', 'Écris `prenom = ...` avant.'],
  known: true
}
const error: RunError = {
  explanation,
  line: 2,
  source: 'print(prenon)',
  code: 'x',
  inWindow: false
}
const noop = (): void => undefined

describe('ErrorHelp', () => {
  it('affiche le titre, la ligne, l’explication, la suggestion et les pistes', () => {
    const html = renderToStaticMarkup(
      <ErrorHelp error={error} onGoToLine={noop} onOpenLesson={noop} visibleLessonId={null} />
    )
    expect(html).toContain('Que s’est-il passé ?')
    expect(html).toContain('Python ne connaît pas le nom « prenon »')
    expect(html).toContain('Ligne 2 : print(prenon)')
    expect(html).toContain('<code>prenon</code>')
    expect(html).toContain('<strong>inconnu</strong>')
    expect(html).toContain('Tu voulais peut-être écrire <code>prenom</code>')
    expect(html).toContain('À essayer')
    expect(html).toContain('Vérifie l’orthographe.')
    expect(html).toContain('<code>prenom = ...</code>')
  })

  it('dit que la fenêtre continue quand l’erreur vient d’une fonction qu’elle appelle', () => {
    const render = (inWindow: boolean): string =>
      renderToStaticMarkup(
        <ErrorHelp
          error={{ ...error, inWindow }}
          onGoToLine={noop}
          onOpenLesson={noop}
          visibleLessonId={null}
        />
      )
    expect(render(true)).toContain('seule la fonction appelée par ta fenêtre')
    expect(render(false)).not.toContain('seule la fonction')
  })

  it('propose de revoir la leçon liée, avec son titre', () => {
    const html = renderToStaticMarkup(
      <ErrorHelp
        error={{
          ...error,
          explanation: {
            ...explanation,
            lesson: { id: '01-bases/01-premier-print', title: 'Afficher un message' }
          }
        }}
        onGoToLine={noop}
        onOpenLesson={noop}
        visibleLessonId={null}
      />
    )
    expect(html).toContain('Revoir la leçon « Afficher un message »')
  })

  it('ne propose pas la leçon qui est déjà affichée dans le panneau', () => {
    const withLesson: RunError = {
      ...error,
      explanation: {
        ...explanation,
        lesson: { id: '01-bases/01-premier-print', title: 'Afficher' }
      }
    }
    const render = (visible: string | null): string =>
      renderToStaticMarkup(
        <ErrorHelp
          error={withLesson}
          onGoToLine={noop}
          onOpenLesson={noop}
          visibleLessonId={visible}
        />
      )
    expect(render('01-bases/01-premier-print')).not.toContain('Revoir la leçon')
    expect(render('01-bases/02-plusieurs-lignes')).toContain('Revoir la leçon')
    expect(render(null)).toContain('Revoir la leçon')
  })

  it('n’affiche pas de bouton de leçon quand il n’y en a pas', () => {
    const html = renderToStaticMarkup(
      <ErrorHelp error={error} onGoToLine={noop} onOpenLesson={noop} visibleLessonId={null} />
    )
    expect(html).not.toContain('Revoir la leçon')
  })

  it('n’affiche pas de bouton de ligne ni de suggestion ni de pistes quand il n’y en a pas', () => {
    const html = renderToStaticMarkup(
      <ErrorHelp
        error={{
          ...error,
          line: null,
          source: null,
          explanation: { ...explanation, suggestion: undefined, hints: [] }
        }}
        onGoToLine={noop}
        onOpenLesson={noop}
        visibleLessonId={null}
      />
    )
    expect(html).not.toContain('error-help-line')
    expect(html).not.toContain('Tu voulais peut-être')
    expect(html).not.toContain('À essayer')
  })

  it('affiche la ligne sans son texte quand Python ne l’a pas donné', () => {
    const html = renderToStaticMarkup(
      <ErrorHelp
        error={{ ...error, source: null }}
        onGoToLine={noop}
        onOpenLesson={noop}
        visibleLessonId={null}
      />
    )
    expect(html).toContain('Ligne 2')
    expect(html).not.toContain('Ligne 2 :')
  })

  it('n’interprète pas de HTML venu du fichier d’explications', () => {
    const html = renderToStaticMarkup(
      <ErrorHelp
        error={{
          ...error,
          explanation: {
            ...explanation,
            title: '<b>gras</b>',
            explanation: '<script>alert(1)</script> [lien](javascript:alert(1)) ![i](x.png)',
            hints: ['<img src=x onerror=alert(1)>']
          }
        }}
        onGoToLine={noop}
        onOpenLesson={noop}
        visibleLessonId={null}
      />
    )
    expect(html).not.toContain('<b>')
    expect(html).not.toContain('<script')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('href')
  })
})

describe('Console avec explication', () => {
  const base: RunState = {
    running: false,
    output: [{ stream: 'stderr', text: 'NameError: oups\n' }],
    truncated: false,
    exit: { exitCode: 1, signal: null },
    startError: null,
    error: null,
    step: null,
    code: ''
  }
  const render = (state: RunState): string =>
    renderToStaticMarkup(
      <Console
        state={state}
        onClear={noop}
        onInput={noop}
        onGoToLine={noop}
        onOpenLesson={noop}
        visibleLessonId={null}
      />
    )

  it('garde le message de Python puis montre l’explication dessous', () => {
    const html = render({ ...base, error })
    const raw = html.indexOf('NameError: oups')
    const exit = html.indexOf('Programme terminé avec une erreur')
    const help = html.indexOf('Que s’est-il passé ?')
    expect(raw).toBeGreaterThan(-1)
    expect(exit).toBeGreaterThan(raw)
    expect(help).toBeGreaterThan(exit)
    expect(html).toContain('console-with-help')
  })

  it('n’affiche aucune explication sans erreur expliquée', () => {
    const html = render(base)
    expect(html).not.toContain('Que s’est-il passé ?')
    expect(html).not.toContain('console-with-help')
  })
})
