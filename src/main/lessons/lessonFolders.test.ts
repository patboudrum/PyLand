import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createLessonFolders, type LessonFolders } from './lessonFolders'
import type { LessonFile } from './lessonReader'

const ID = '14-fichiers/01-lire'
let root: string
let baseDir: string
let folder: string
let folders: LessonFolders

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'pyland-folders-test-'))
  baseDir = join(root, 'Documents', 'PyLand', 'Leçons')
  folder = join(baseDir, '14-fichiers', '01-lire')
  const source = join(root, 'courses.txt')
  await writeFile(source, 'pain\n', 'utf8')
  const lessons: Record<string, LessonFile[] | null> = {
    [ID]: [{ name: 'courses.txt', path: source }],
    '01-bases/01-a': null
  }
  folders = createLessonFolders({
    baseDir,
    reader: {
      getFolder: async (id) =>
        id in lessons
          ? { ok: true, files: lessons[id] }
          : { ok: false, message: 'Leçon introuvable.' }
    }
  })
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

const read = (name: string): Promise<string> => readFile(join(folder, name), 'utf8')

describe('createLessonFolders', () => {
  it('crée le dossier et y copie les fichiers fournis', async () => {
    expect(await folders.prepare(ID)).toEqual({ ok: true, path: folder })
    expect(await read('courses.txt')).toBe('pain\n')
  })

  it('ne remplace jamais un fichier de l’élève, mais recopie un fichier fourni supprimé', async () => {
    await folders.prepare(ID)
    await writeFile(join(folder, 'courses.txt'), 'modifié', 'utf8')
    await writeFile(join(folder, 'journal.txt'), 'à moi', 'utf8')
    await folders.prepare(ID)
    expect(await read('courses.txt')).toBe('modifié')
    await rm(join(folder, 'courses.txt'))
    await folders.prepare(ID)
    expect(await read('courses.txt')).toBe('pain\n')
    expect(await read('journal.txt')).toBe('à moi')
  })

  it('restore remet les fichiers fournis et garde les autres', async () => {
    await folders.prepare(ID)
    await writeFile(join(folder, 'courses.txt'), 'abîmé', 'utf8')
    await writeFile(join(folder, 'journal.txt'), 'à moi', 'utf8')
    expect(await folders.restore(ID)).toEqual({ ok: true, path: folder })
    expect(await read('courses.txt')).toBe('pain\n')
    expect(await read('journal.txt')).toBe('à moi')
  })

  it('ne crée rien pour une leçon sans dossier ou inconnue', async () => {
    expect(await folders.prepare('01-bases/01-a')).toEqual({ ok: true, path: null })
    expect((await folders.prepare('../ailleurs')).ok).toBe(false)
    expect((await readdir(root)).sort()).toEqual(['courses.txt'])
  })

  it('explique un échec : un fichier occupe la place du dossier, un dossier celle du fichier', async () => {
    await mkdir(folder, { recursive: true })
    await mkdir(join(folder, 'courses.txt'))
    const restored = await folders.restore(ID)
    expect(restored.ok).toBe(false)
    if (!restored.ok) expect(restored.message).toContain('« courses.txt »')

    await rm(folder, { recursive: true })
    await writeFile(folder, 'x')
    const prepared = await folders.prepare(ID)
    expect(prepared.ok).toBe(false)
    if (!prepared.ok) expect(prepared.message).toContain('créer le dossier')
  })
})
