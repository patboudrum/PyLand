import { describe, expect, it } from 'vitest'
import type { ChapterSummary } from './lessons'
import { NO_LESSON_PROGRESS } from './progress'
import { isToolId, isToolUnlocked, isToolVisible, type ToolId } from './tools'

const lesson = (id: string, unlocks: ToolId[] = []): ChapterSummary['lessons'][number] => ({
  id,
  title: id,
  durationMinutes: null,
  unlocks,
  stageCount: null
})
const CHAPTERS: ChapterSummary[] = [
  {
    id: '01-a',
    title: 'A',
    description: '',
    lessons: [lesson('01-a/01-avant'), lesson('01-a/02-outil', ['pas-a-pas'])]
  },
  { id: '02-b', title: 'B', description: '', lessons: [lesson('02-b/01-apres')] }
]
const DONE = { ...NO_LESSON_PROGRESS, validated: true }

describe('isToolUnlocked', () => {
  it.each([
    ['rien de fait', {}, false],
    ['une leçon placée avant est réussie', { '01-a/01-avant': DONE }, false],
    ['la leçon de l’outil est ouverte', { '01-a/02-outil': NO_LESSON_PROGRESS }, true],
    ['la leçon de l’outil est réussie', { '01-a/02-outil': DONE }, true],
    [
      'une leçon placée après est seulement ouverte',
      { '02-b/01-apres': NO_LESSON_PROGRESS },
      false
    ],
    ['une leçon placée après est réussie', { '02-b/01-apres': DONE }, true],
    ['une leçon disparue est réussie', { '09-z/01-disparue': DONE }, false]
  ])('%s', (_cas, progress, expected) => {
    expect(isToolUnlocked('pas-a-pas', CHAPTERS, progress)).toBe(expected)
  })

  it('sans leçon pour le présenter, l’outil n’est jamais caché', () => {
    expect(isToolUnlocked('pas-a-pas', [CHAPTERS[1]], {})).toBe(true)
    expect(isToolUnlocked('pas-a-pas', [], {})).toBe(true)
  })
})

describe('isToolVisible', () => {
  it('Créer montre tout ; Apprendre seulement ce qui est débloqué', () => {
    expect(isToolVisible('creer', false)).toBe(true)
    expect(isToolVisible('apprendre', false)).toBe(false)
    expect(isToolVisible('apprendre', null)).toBe(false)
    expect(isToolVisible('apprendre', true)).toBe(true)
  })
})

it('isToolId ne connaît que les outils existants', () => {
  expect(isToolId('pas-a-pas')).toBe(true)
  expect(isToolId('concepteur')).toBe(true)
  expect(isToolId('debogueur')).toBe(false)
  expect(isToolId(3)).toBe(false)
})
