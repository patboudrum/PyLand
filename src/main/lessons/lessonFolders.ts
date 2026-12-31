// Dossier durable d'une leçon : là où le programme de l'élève lit et écrit ses fichiers.
//
// Sans lui, le programme d'une leçon tourne dans un dossier temporaire effacé à la fin : un fichier
// créé par l'élève disparaîtrait aussitôt. Seules les leçons qui le demandent (`dossier: true` dans
// `meta.yaml`) en ont un. Indépendant d'Electron : les dossiers sont injectés.
//
// Un fichier de l'élève n'est jamais supprimé, et jamais remplacé, sauf par `restore` (Recommencer),
// qui ne touche que les fichiers fournis avec la leçon.

import { constants } from 'fs'
import { copyFile, mkdir } from 'fs/promises'
import { join } from 'path'
import type { LessonReader } from './lessonReader'

/** `path` vaut `null` quand la leçon n'a pas de dossier (cas le plus courant). */
export type LessonFolderResult = { ok: true; path: string | null } | { ok: false; message: string }

export interface LessonFolders {
  /** Crée le dossier s'il manque et y copie les fichiers fournis absents. N'écrase jamais rien. */
  prepare: (id: string) => Promise<LessonFolderResult>
  /** Comme `prepare`, mais remet les fichiers fournis dans leur état d'origine. */
  restore: (id: string) => Promise<LessonFolderResult>
}

function describeError(error: unknown, what: string): string {
  const code = (error as NodeJS.ErrnoException | null)?.code
  if (code === 'EBUSY') {
    return `${what} : un fichier est ouvert dans un autre programme. Ferme-le, puis réessaie.`
  }
  if (code === 'EACCES' || code === 'EPERM') {
    return `${what} : accès refusé. Un fichier est peut-être ouvert dans un autre programme.`
  }
  if (code === 'ENOSPC') return `${what} : il n’y a plus de place sur le disque.`
  return `${what}.`
}

export function createLessonFolders(options: {
  reader: Pick<LessonReader, 'getFolder'>
  /** Dossier qui contient ceux des leçons (`Documents/PyLand/Leçons`). */
  baseDir: string
}): LessonFolders {
  async function fill(id: string, overwrite: boolean): Promise<LessonFolderResult> {
    // L'identifiant est cherché parmi les leçons existantes : il est donc sûr de s'en servir ensuite.
    const lesson = await options.reader.getFolder(id)
    if (!lesson.ok) return lesson
    if (lesson.files === null) return { ok: true, path: null }

    const path = join(options.baseDir, ...id.split('/'))
    try {
      await mkdir(path, { recursive: true })
    } catch (error) {
      return {
        ok: false,
        message: describeError(error, 'Impossible de créer le dossier de la leçon')
      }
    }
    for (const file of lesson.files) {
      try {
        await copyFile(file.path, join(path, file.name), overwrite ? 0 : constants.COPYFILE_EXCL)
      } catch (error) {
        // Le fichier existe déjà : c'est celui de l'élève, on le garde.
        if (!overwrite && (error as NodeJS.ErrnoException).code === 'EEXIST') continue
        return {
          ok: false,
          message: describeError(error, `Impossible de préparer le fichier « ${file.name} »`)
        }
      }
    }
    return { ok: true, path }
  }

  return {
    prepare: (id) => fill(id, false),
    restore: (id) => fill(id, true)
  }
}
