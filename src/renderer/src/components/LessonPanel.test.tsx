import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { BadgeId } from '../../../shared/badges'
import type { LessonsApi } from '../hooks/useLessons'
import type { HelpApi } from '../hooks/useHelp'
import type { LessonFolderApi } from '../hooks/useLessonFolder'
import type { VerificationApi } from '../hooks/useVerification'
import { NO_LESSON_PROGRESS, type LessonProgress } from '../../../shared/progress'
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
          {
            id: '01-bases/01-a',
            title: 'Première leçon',
            durationMinutes: 5,
            unlocks: [],
            stageCount: null
          },
          {
            id: '01-bases/02-b',
            title: 'Seconde leçon',
            durationMinutes: 5,
            unlocks: [],
            stageCount: 3
          }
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
  newBadges: [],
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

const folder: LessonFolderApi = {
  error: null,
  openFolder: async () => undefined,
  restoreFiles: async () => undefined
}

const passed = (ids: string[]): Record<string, LessonProgress> =>
  Object.fromEntries(ids.map((id) => [id, { ...NO_LESSON_PROGRESS, validated: true }]))

const render = (
  validated: string[],
  opened: LessonsApi = lessons,
  folderApi = folder,
  others: Record<string, LessonProgress> = {},
  learningDays = { streak: 0, total: 0 },
  badges: BadgeId[] = []
): string =>
  renderToStaticMarkup(
    <LessonPanel
      lessons={opened}
      visible
      verification={verification}
      help={help}
      folder={folderApi}
      canVerify
      onVerify={() => undefined}
      progress={{ ...passed(validated), ...others }}
      lastLessonId={null}
      learningDays={learningDays}
      badges={badges}
      stagesPassed={0}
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

describe('carte du parcours', () => {
  const FIRST = '01-bases/01-a'
  const SECOND = '01-bases/02-b'

  it('montre l’avancement et propose la leçon suivante', () => {
    expect(render([])).toContain('Commencer : Première leçon')
    const html = render([FIRST])
    expect(html).toContain('1 leçon réussie sur 2')
    expect(html).toContain('value="1" max="2"')
    expect(html).toContain('Continuer : Seconde leçon')
    expect(html).toContain('<details class="lesson-chapter" open="">')
  })

  it('montre les jours d’apprentissage, seulement quand il y en a', () => {
    expect(render([])).not.toContain('course-days')
    const html = render([FIRST], lessons, folder, {}, { streak: 3, total: 12 })
    expect(html).toContain('3 jours de suite, 12 jours d’apprentissage en tout')
  })

  it('montre les badges, repliés : obtenus cochés, autres avec leur but', () => {
    expect(render([])).toContain('Badges : 0 sur 8')
    const html = render([], lessons, folder, {}, undefined, ['batisseur'])
    expect(html).toContain('<details class="badge-list">')
    expect(html).toContain('Badges : 1 sur 8')
    expect(html.match(/badge-earned/g)).toHaveLength(1)
    expect(html).toContain('(obtenu)')
    expect(html).toContain('Terminer un premier projet')
    expect(html).toContain('Réussir la leçon du pas à pas')
  })

  it('replie un chapitre terminé et félicite à la fin', () => {
    const html = render([FIRST, SECOND])
    expect(html).toContain('<details class="lesson-chapter">')
    expect(html).toContain('Chapitre terminé')
    expect(html).toContain('toutes les leçons')
    expect(html).not.toContain('Continuer')
  })

  it('montre l’étape d’un projet commencé à la place de sa durée', () => {
    const started = { [SECOND]: { ...NO_LESSON_PROGRESS, stagesPassed: 1 } }
    expect(render([FIRST], lessons, folder, started)).toContain('étape 2 sur 3')
    expect(render([FIRST])).not.toContain('étape')
  })
})

describe('dossier de la leçon', () => {
  const open = (files: string[] | null): LessonsApi => ({
    ...lessons,
    listOpen: false,
    current: {
      id: '14-fichiers/01-lire',
      chapterId: '14-fichiers',
      chapterTitle: 'Les fichiers',
      title: 'Lire un fichier',
      durationMinutes: null,
      text: 'Texte.',
      startCode: '',
      criteria: [{ text: 'Un critère' }],
      hintCount: 3,
      stages: null,
      folder: files && { files }
    }
  })

  it('propose d’ouvrir le dossier et nomme les fichiers fournis', () => {
    const html = render([], open(['courses.txt', 'notes.txt']))
    expect(html).toContain('Ouvrir le dossier')
    expect(html).toContain('courses.txt, notes.txt')
  })

  it('ne parle pas de fichiers fournis quand il n’y en a pas', () => {
    const html = render([], open([]))
    expect(html).toContain('Ouvrir le dossier')
    expect(html).not.toContain('Il contient déjà')
  })

  it('n’affiche rien pour une leçon sans dossier', () => {
    expect(render([], open(null))).not.toContain('Ouvrir le dossier')
  })

  it('affiche le message d’échec', () => {
    const html = render([], open([]), { ...folder, error: 'Accès refusé.' })
    expect(html).toContain('Accès refusé.')
  })
})

describe('ValidatedMark', () => {
  it('cache la coche aux lecteurs d’écran et la remplace par un texte', () => {
    const html = renderToStaticMarkup(<ValidatedMark />)
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('(réussie)')
  })
})
