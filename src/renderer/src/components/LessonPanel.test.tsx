import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { LessonsApi } from '../hooks/useLessons'
import type { HelpApi } from '../hooks/useHelp'
import type { VerificationApi } from '../hooks/useVerification'
import LessonPanel from './LessonPanel'
import ValidatedMark from './ValidatedMark'

const lessons: LessonsApi = {
  catalog: {
    chapters: [
      {
        id: '01-bases',
        title: 'Les bases',
        description: '',
        lessons: [
          { id: '01-bases/01-a', title: 'Première leçon', durationMinutes: 5 },
          { id: '01-bases/02-b', title: 'Seconde leçon', durationMinutes: 5 }
        ]
      }
    ],
    problems: []
  },
  current: null,
  lessonDocumentId: null,
  error: null,
  opening: false,
  refresh: async () => undefined,
  listOpen: true,
  setListOpen: () => undefined,
  open: async () => true,
  close: () => undefined
}

const verification: VerificationApi = {
  running: false,
  slow: false,
  result: null,
  failure: null,
  verify: async () => undefined,
  cancel: () => undefined
}

const help: HelpApi = {
  hints: [],
  solution: null,
  loading: false,
  error: null,
  askHint: async () => undefined,
  askSolution: async () => undefined,
  reset: () => undefined
}

const render = (validated: string[]): string =>
  renderToStaticMarkup(
    <LessonPanel
      lessons={lessons}
      visible
      verification={verification}
      help={help}
      canVerify
      onVerify={() => undefined}
      validated={new Set(validated)}
      canRestart={false}
      onRestart={() => undefined}
      onReset={() => undefined}
    />
  )

describe('liste des leçons et leçons réussies', () => {
  it('ne coche aucune leçon au départ', () => {
    expect(render([])).not.toContain('validated-mark')
  })

  it('coche seulement les leçons réussies, avec un texte pour les lecteurs d’écran', () => {
    const html = render(['01-bases/02-b'])
    expect(html.match(/validated-mark/g)).toHaveLength(1)
    // La coche est dans le bouton de la seconde leçon, pas dans celui de la première.
    const second = html.slice(html.indexOf('Seconde leçon') - 200, html.indexOf('Seconde leçon'))
    const first = html.slice(html.indexOf('Première leçon') - 200, html.indexOf('Première leçon'))
    expect(second).toContain('validated-mark')
    expect(first).not.toContain('validated-mark')
    expect(html).toContain('(réussie)')
  })

  it('ignore un identifiant de leçon inconnu', () => {
    expect(render(['99-autre/01-x'])).not.toContain('validated-mark')
  })
})

describe('ValidatedMark', () => {
  it('cache la coche aux lecteurs d’écran et la remplace par un texte', () => {
    const html = renderToStaticMarkup(<ValidatedMark />)
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('(réussie)')
  })
})
