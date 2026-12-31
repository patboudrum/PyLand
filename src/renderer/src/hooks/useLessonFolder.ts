import { useCallback, useState } from 'react'

export interface LessonFolderApi {
  /** Message à afficher si le dossier n'a pas pu être ouvert ou remis en état. */
  error: string | null
  /** Montre le dossier de la leçon dans l'explorateur de fichiers. */
  openFolder: () => Promise<void>
  /** Remet les fichiers fournis avec la leçon dans leur état d'origine. */
  restoreFiles: () => Promise<void>
}

/** Dossier de la leçon en cours. L'interface ne donne que l'identifiant, jamais un chemin. */
export function useLessonFolder(lessonId: string | null): LessonFolderApi {
  // Le message appartient à une leçon : il disparaît quand on en ouvre une autre.
  const [failure, setFailure] = useState<{ lessonId: string; message: string } | null>(null)

  const call = useCallback(
    async (action: (id: string) => Promise<{ ok: true } | { ok: false; message: string }>) => {
      if (lessonId === null) return
      setFailure(null)
      const result = await action(lessonId).catch((e: unknown) => ({
        ok: false as const,
        message: `Le dossier de la leçon est inaccessible : ${String(e)}`
      }))
      if (!result.ok) setFailure({ lessonId, message: result.message })
    },
    [lessonId]
  )

  const openFolder = useCallback(() => call(window.api.openLessonFolder), [call])
  const restoreFiles = useCallback(() => call(window.api.restoreLessonFiles), [call])
  return {
    error: failure !== null && failure.lessonId === lessonId ? failure.message : null,
    openFolder,
    restoreFiles
  }
}
