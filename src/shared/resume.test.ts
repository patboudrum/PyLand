import { describe, expect, it } from 'vitest'
import { canRestart, draftAction, lessonToResume, resolveMode, type ResumeInput } from './resume'

describe('resolveMode', () => {
  it('le choix de la session l’emporte, puis le mode enregistré, puis Apprendre', () => {
    expect(resolveMode('creer', 'apprendre')).toBe('creer')
    expect(resolveMode(null, 'creer')).toBe('creer')
    expect(resolveMode(null, null)).toBe('apprendre')
  })
})

describe('lessonToResume', () => {
  const base: ResumeInput = {
    progressLoaded: true,
    lessonIds: ['01-bases/01-a', '01-bases/02-b'],
    lastLessonId: '01-bases/02-b',
    mode: 'apprendre',
    alreadyStarted: false
  }

  it('rouvre la dernière leçon en mode Apprendre', () => {
    expect(lessonToResume(base)).toBe('01-bases/02-b')
  })

  it('attend que la progression et la liste des leçons soient lues', () => {
    expect(lessonToResume({ ...base, progressLoaded: false })).toBeNull()
    expect(lessonToResume({ ...base, lessonIds: null })).toBeNull()
  })

  it('ne reprend pas en mode Créer', () => {
    expect(lessonToResume({ ...base, mode: 'creer' })).toBeNull()
  })

  it('ne reprend pas si l’élève a déjà commencé quelque chose', () => {
    expect(lessonToResume({ ...base, alreadyStarted: true })).toBeNull()
  })

  it('ne fait rien sans dernière leçon, ou si elle n’existe plus', () => {
    expect(lessonToResume({ ...base, lastLessonId: null })).toBeNull()
    expect(lessonToResume({ ...base, lastLessonId: '09-ancien/01-disparue' })).toBeNull()
  })
})

describe('draftAction', () => {
  it('supprime le brouillon quand le code est revenu au départ, l’enregistre sinon', () => {
    expect(draftAction('print(1)\n', 'print(1)\n')).toBe('clear')
    expect(draftAction('print(2)\n', 'print(1)\n')).toBe('save')
    expect(draftAction('', 'print(1)\n')).toBe('save')
  })
})

describe('canRestart', () => {
  it('seulement pour le document de la leçon, et si le code a changé', () => {
    expect(canRestart('x', 'depart', true)).toBe(true)
    expect(canRestart('depart', 'depart', true)).toBe(false)
    expect(canRestart('x', 'depart', false)).toBe(false)
  })

  it('toujours, dans le document de la leçon, si elle fournit des fichiers à remettre en état', () => {
    expect(canRestart('depart', 'depart', true, true)).toBe(true)
    expect(canRestart('x', 'depart', false, true)).toBe(false)
  })
})
