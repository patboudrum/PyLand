import { useCallback, useEffect, useRef, useState } from 'react'

export interface FilesApi {
  openFile: () => Promise<void>
  saveFile: () => Promise<void>
  /** Vrai pendant qu'une boîte de dialogue ou une lecture/écriture est en cours. */
  busy: boolean
  /** Dernier message d'erreur (ouverture ou enregistrement), à afficher à l'élève. */
  error: string | null
  clearError: () => void
}

/**
 * Ouverture et enregistrement de fichiers (boutons et raccourcis Ctrl+O / Ctrl+S).
 * `getCode` lit le contenu actuel de l'éditeur ; `setCode` le remplace.
 */
export function useFiles(getCode: () => string, setCode: (code: string) => void): FilesApi {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Refus d'un second dialogue tant que le premier n'est pas fermé (même si deux clics arrivent vite).
  const busyRef = useRef(false)

  const guarded = useCallback(async (action: () => Promise<void>): Promise<void> => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(`Une erreur inattendue est survenue : ${String(e)}`)
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }, [])

  const openFile = useCallback(
    () =>
      guarded(async () => {
        const result = await window.api.openFile()
        if (result.ok) setCode(result.content)
        else if (result.reason === 'erreur') setError(result.message)
      }),
    [guarded, setCode]
  )

  const saveFile = useCallback(
    () =>
      guarded(async () => {
        const result = await window.api.saveFile(getCode())
        if (!result.ok && result.reason === 'erreur') setError(result.message)
      }),
    [guarded, getCode]
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (!event.ctrlKey && !event.metaKey) return
      if (event.altKey || event.shiftKey) return
      const key = event.key.toLowerCase()
      if (key === 'o') {
        event.preventDefault()
        void openFile()
      } else if (key === 's') {
        event.preventDefault()
        void saveFile()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [openFile, saveFile])

  const clearError = useCallback(() => setError(null), [])

  return { openFile, saveFile, busy, error, clearError }
}
