import { useCallback, useEffect, useRef, useState } from 'react'
import type { LessonCatalog, LessonContent } from '../../../shared/lessons'

export interface LessonsApi {
  /** Chapitres, leçons et problèmes ; null tant que la première lecture n'est pas finie. */
  catalog: LessonCatalog | null
  /** Leçon dont le code de départ est dans l'éditeur. */
  current: LessonContent | null
  /**
   * Numéro (`documentId`) du document ouvert pour la leçon en cours. Tant que l'éditeur affiche ce
   * document, son contenu est le travail de l'élève sur la leçon (brouillon enregistré, bouton
   * « Recommencer »). Après « Nouveau » ou « Ouvrir », ce n'est plus le cas.
   */
  lessonDocumentId: number | null
  /** Message à afficher si la liste ou la leçon n'a pas pu être lue. */
  error: string | null
  /** Vrai pendant l'ouverture d'une leçon. */
  opening: boolean
  /**
   * Le panneau montre la liste des leçons plutôt que la leçon en cours. Vrai au départ, et quand
   * l'élève revient à la liste ; faux dès qu'une leçon est ouverte.
   */
  listOpen: boolean
  setListOpen: (open: boolean) => void
  /** Relit le dossier des leçons (utile à qui écrit une leçon). */
  refresh: () => Promise<void>
  /**
   * Ouvre une leçon : son code remplace le document (après « Enregistrer ? » si besoin). C'est le
   * brouillon de l'élève s'il en a un (étape 7C), sinon le code de départ. Renvoie false si la leçon n'a pas été ouverte (erreur, ou l'élève a annulé).
   */
  open: (id: string) => Promise<boolean>
  /** Referme la leçon en cours et revient à la liste (l'éditeur n'est pas touché ici). */
  close: () => void
}

/**
 * Les leçons : liste lue au démarrage, leçon en cours.
 * `startDocument` remplace le document de l'éditeur (voir `useDocument().startFromText`).
 * `onOpened` est appelé quand l'ouverture d'une leçon a été notée dans la progression.
 */
export function useLessons(
  startDocument: (code: string) => Promise<number | null>,
  onOpened: () => Promise<void>
): LessonsApi {
  const [catalog, setCatalog] = useState<LessonCatalog | null>(null)
  const [current, setCurrent] = useState<LessonContent | null>(null)
  const [lessonDocumentId, setLessonDocumentId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [opening, setOpening] = useState(false)
  const [listOpen, setListOpen] = useState(true)
  const openingRef = useRef(false)

  const refresh = useCallback(
    (): Promise<void> =>
      window.api
        .listLessons()
        .then((list) => {
          setCatalog(list)
          setError(null)
        })
        .catch((e: unknown) => setError(`Impossible de lire les leçons : ${String(e)}`)),
    []
  )

  useEffect(() => {
    void refresh()
  }, [refresh])

  const open = useCallback(
    async (id: string): Promise<boolean> => {
      if (openingRef.current) return false
      openingRef.current = true
      setOpening(true)
      setError(null)
      try {
        const result = await window.api.getLesson(id)
        if (!result.ok) {
          setError(result.message)
          return false
        }
        // Le travail déjà fait sur cette leçon (brouillon) est retrouvé ; un échec de lecture n'empêche
        // jamais d'ouvrir la leçon avec son code de départ.
        const draft = await window.api.getDraft(id).catch(() => null)
        // La leçon n'est « en cours » qu'une fois son code réellement chargé.
        const documentId = await startDocument(draft ?? result.lesson.startCode)
        if (documentId === null) return false
        setCurrent(result.lesson)
        setLessonDocumentId(documentId)
        setListOpen(false)
        // Noté pour reprendre ici au prochain lancement ; un échec n'a aucune importance pour l'élève.
        void window.api
          .markLessonOpened(result.lesson.id)
          .then(onOpened)
          .catch(() => undefined)
        return true
      } catch (e) {
        setError(`Impossible d’ouvrir la leçon : ${String(e)}`)
        return false
      } finally {
        openingRef.current = false
        setOpening(false)
      }
    },
    [startDocument, onOpened]
  )

  const close = useCallback((): void => {
    setCurrent(null)
    setLessonDocumentId(null)
    setError(null)
    setListOpen(true)
  }, [])

  return {
    catalog,
    current,
    lessonDocumentId,
    error,
    opening,
    listOpen,
    setListOpen,
    refresh,
    open,
    close
  }
}
