import { useCallback, useEffect, useRef, useState } from 'react'
import type { LessonCatalog, LessonContent } from '../../../shared/lessons'

export interface LessonsApi {
  /** Chapitres, leçons et problèmes ; null tant que la première lecture n'est pas finie. */
  catalog: LessonCatalog | null
  /** Leçon dont le code de départ est dans l'éditeur. */
  current: LessonContent | null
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
   * Ouvre une leçon : son code de départ remplace le document (après « Enregistrer ? » si besoin).
   * Renvoie false si la leçon n'a pas été ouverte (erreur, ou l'élève a annulé).
   */
  open: (id: string) => Promise<boolean>
}

/**
 * Les leçons : liste lue au démarrage, leçon en cours.
 * `startDocument` remplace le document de l'éditeur (voir `useDocument().startFromText`).
 */
export function useLessons(startDocument: (code: string) => Promise<boolean>): LessonsApi {
  const [catalog, setCatalog] = useState<LessonCatalog | null>(null)
  const [current, setCurrent] = useState<LessonContent | null>(null)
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
        // La leçon n'est « en cours » qu'une fois son code de départ réellement chargé.
        if (!(await startDocument(result.lesson.startCode))) return false
        setCurrent(result.lesson)
        setListOpen(false)
        // Noté pour reprendre ici au prochain lancement ; un échec n'a aucune importance pour l'élève.
        void window.api.markLessonOpened(result.lesson.id).catch(() => undefined)
        return true
      } catch (e) {
        setError(`Impossible d’ouvrir la leçon : ${String(e)}`)
        return false
      } finally {
        openingRef.current = false
        setOpening(false)
      }
    },
    [startDocument]
  )

  return { catalog, current, error, opening, listOpen, setListOpen, refresh, open }
}
