import { useCallback, useEffect, useRef, useState } from 'react'
import { displayName, documentTitle, isDirty } from '../../../shared/document'
import type { FileSaveResult, UnsavedChoice } from '../../../shared/files'

const STARTER_CODE = 'print("Bonjour PyLand")\n'

export interface DocumentApi {
  /** Contenu actuel de l'éditeur. */
  code: string
  /** À appeler à chaque modification faite par l'élève dans l'éditeur. */
  setCode: (code: string) => void
  /** Nom du fichier, ou null tant que le document n'a pas été enregistré. */
  name: string | null
  /** Vrai si le contenu diffère de la dernière version enregistrée. */
  dirty: boolean
  /** Change à chaque nouveau document ou fichier ouvert : l'éditeur repart alors d'un historique vierge. */
  documentId: number
  /**
   * À appeler quand le programme a été enregistré par le lancement (Exécuter) :
   * `code` est le contenu qui a été écrit dans le fichier `fileName`.
   */
  markSaved: (code: string, fileName: string) => void
  newFile: () => Promise<void>
  openFile: () => Promise<void>
  /**
   * Remplace le document par un nouveau document sans fichier (code de départ d'une leçon).
   * Demande d'abord « Enregistrer ? » si besoin. Renvoie le `documentId` du nouveau document,
   * ou `null` si l'élève annule.
   */
  startFromText: (content: string) => Promise<number | null>
  /**
   * Vide l'éditeur **sans** demander « Enregistrer ? » : réservé à la réinitialisation de la
   * progression, où l'élève a déjà confirmé que le code des leçons est effacé.
   */
  discardDocument: () => Promise<void>
  saveFile: () => Promise<void>
  saveFileAs: () => Promise<void>
  /** Nom à afficher dans « Enregistrer les modifications ? » tant que la question est posée, sinon null. */
  unsavedName: string | null
  /** Réponse de l'élève à « Enregistrer les modifications ? ». */
  answerUnsaved: (choice: UnsavedChoice) => void
  /** Vrai pendant qu'une boîte de dialogue ou une lecture/écriture est en cours. */
  busy: boolean
  /** Dernier message d'erreur (ouverture ou enregistrement), à afficher à l'élève. */
  error: string | null
  clearError: () => void
}

/**
 * Le document en cours d'édition : contenu, nom, état « modifié », et les actions
 * Nouveau / Ouvrir / Enregistrer / Enregistrer sous (boutons, raccourcis, fermeture de la fenêtre).
 * Chaque action qui ferait perdre des modifications demande d'abord « Enregistrer ? ».
 */
export function useDocument(): DocumentApi {
  const [code, setCode] = useState(STARTER_CODE)
  const [savedCode, setSavedCode] = useState(STARTER_CODE)
  const [name, setName] = useState<string | null>(null)
  const [documentId, setDocumentId] = useState(0)
  /** Dernier numéro de document attribué (pour annoncer celui d'un nouveau document sans attendre l'affichage). */
  const lastDocumentId = useRef(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const dirty = isDirty(code, savedCode)

  // Les actions asynchrones relisent l'état le plus récent (l'élève a pu continuer à taper).
  const latest = useRef({ code, savedCode, name })
  useEffect(() => {
    latest.current = { code, savedCode, name }
  }, [code, savedCode, name])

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

  /** Enregistre le contenu actuel. Renvoie true si le fichier est bien écrit. */
  const write = useCallback(async (save: (code: string) => Promise<FileSaveResult>) => {
    const codeToSave = latest.current.code
    const result = await save(codeToSave)
    if (result.ok) {
      setName(result.name)
      setSavedCode(codeToSave)
      return true
    }
    if (result.reason === 'erreur') setError(result.message)
    return false
  }, [])

  // « Enregistrer les modifications ? » : la question s'affiche dans l'interface (UnsavedDialog) ;
  // l'action en cours attend la réponse.
  const [unsavedName, setUnsavedName] = useState<string | null>(null)
  const unsavedResolver = useRef<((choice: UnsavedChoice) => void) | null>(null)
  const askUnsaved = useCallback(
    (fileName: string): Promise<UnsavedChoice> =>
      new Promise((resolve) => {
        unsavedResolver.current = resolve
        setUnsavedName(fileName)
      }),
    []
  )
  const answerUnsaved = useCallback((choice: UnsavedChoice): void => {
    const resolve = unsavedResolver.current
    unsavedResolver.current = null
    setUnsavedName(null)
    resolve?.(choice)
  }, [])
  // Si la question est encore posée quand l'interface disparaît, l'action est annulée.
  useEffect(
    () => () => {
      unsavedResolver.current?.('annuler')
      unsavedResolver.current = null
    },
    []
  )

  /** Si des modifications risquent d'être perdues, demande quoi faire. Renvoie false pour annuler l'action. */
  const ensureSaved = useCallback(async (): Promise<boolean> => {
    const current = latest.current
    if (!isDirty(current.code, current.savedCode)) return true
    const choice = await askUnsaved(displayName(current.name))
    if (choice === 'annuler') return false
    if (choice === 'ne-pas-enregistrer') return true
    return write(window.api.saveFile)
  }, [write, askUnsaved])

  const markSaved = useCallback((savedContent: string, fileName: string) => {
    setSavedCode(savedContent)
    setName(fileName)
  }, [])

  const startDocument = useCallback((content: string, fileName: string | null): number => {
    const id = ++lastDocumentId.current
    setCode(content)
    setSavedCode(content)
    setName(fileName)
    setDocumentId(id)
    return id
  }, [])

  const newFile = useCallback(
    () =>
      guarded(async () => {
        if (!(await ensureSaved())) return
        await window.api.newFile()
        startDocument('', null)
      }),
    [guarded, ensureSaved, startDocument]
  )

  const openFile = useCallback(
    () =>
      guarded(async () => {
        if (!(await ensureSaved())) return
        const result = await window.api.openFile()
        if (result.ok) startDocument(result.content, result.name)
        else if (result.reason === 'erreur') setError(result.message)
      }),
    [guarded, ensureSaved, startDocument]
  )

  const startFromText = useCallback(
    async (content: string): Promise<number | null> => {
      let started: number | null = null
      await guarded(async () => {
        if (!(await ensureSaved())) return
        // Le fichier courant est oublié : Exécuter et Enregistrer ne doivent pas toucher l'ancien fichier.
        await window.api.newFile()
        started = startDocument(content, null)
      })
      return started
    },
    [guarded, ensureSaved, startDocument]
  )

  const discardDocument = useCallback(
    () =>
      guarded(async () => {
        await window.api.newFile()
        startDocument('', null)
      }),
    [guarded, startDocument]
  )

  const saveFile = useCallback(
    () => guarded(async () => void (await write(window.api.saveFile))),
    [guarded, write]
  )

  const saveFileAs = useCallback(
    () => guarded(async () => void (await write(window.api.saveFileAs))),
    [guarded, write]
  )

  // Fermeture de la fenêtre avec des modifications : le processus principal nous demande de trancher.
  useEffect(
    () =>
      window.api.onCloseRequested(() => {
        void guarded(async () => {
          if (await ensureSaved()) await window.api.confirmClose()
        })
      }),
    [guarded, ensureSaved]
  )

  // Le processus principal doit savoir si la fermeture est à retarder.
  useEffect(() => {
    void window.api.setDirty(dirty)
  }, [dirty])

  useEffect(() => {
    document.title = documentTitle(name, dirty)
  }, [name, dirty])

  // Raccourcis : Ctrl+N, Ctrl+O, Ctrl+S, Ctrl+Maj+S (Cmd sur Mac).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (!event.ctrlKey && !event.metaKey) return
      if (event.altKey) return
      const key = event.key.toLowerCase()
      if (key === 's') {
        event.preventDefault()
        void (event.shiftKey ? saveFileAs() : saveFile())
      } else if (!event.shiftKey && key === 'o') {
        event.preventDefault()
        void openFile()
      } else if (!event.shiftKey && key === 'n') {
        event.preventDefault()
        void newFile()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [newFile, openFile, saveFile, saveFileAs])

  const clearError = useCallback(() => setError(null), [])

  return {
    code,
    setCode,
    name,
    dirty,
    documentId,
    markSaved,
    newFile,
    openFile,
    startFromText,
    discardDocument,
    saveFile,
    saveFileAs,
    unsavedName,
    answerUnsaved,
    busy,
    error,
    clearError
  }
}
