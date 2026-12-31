import { describe, expect, it } from 'vitest'
import { lessonFolderToUse } from './lessonFolder'

const base = {
  mode: 'apprendre' as const,
  lessonId: '14-fichiers/01-lire',
  isLessonDocument: true,
  documentName: null
}

describe('lessonFolderToUse', () => {
  it('le dossier de la leçon, même si l’élève a enregistré son code ailleurs', () => {
    expect(lessonFolderToUse(base)).toBe(base.lessonId)
    expect(lessonFolderToUse({ ...base, documentName: 'essai.py' })).toBe(base.lessonId)
  })

  it('aussi pour un nouveau document sans fichier', () => {
    expect(lessonFolderToUse({ ...base, isLessonDocument: false })).toBe(base.lessonId)
  })

  it('pas pour un fichier ouvert à part, en mode Créer, ou sans leçon', () => {
    expect(
      lessonFolderToUse({ ...base, isLessonDocument: false, documentName: 'jeu.py' })
    ).toBeNull()
    expect(lessonFolderToUse({ ...base, mode: 'creer' })).toBeNull()
    expect(lessonFolderToUse({ ...base, lessonId: null })).toBeNull()
  })
})
