import { useCallback, useEffect, useRef, useState } from 'react'
import type { BadgeId } from '../../../shared/badges'
import type { AppMode } from '../../../shared/mode'
import type { LessonProgress } from '../../../shared/progress'

export interface ProgressApi {
  /** La progression enregistrée a été lue (faux pendant le tout début). */
  loaded: boolean
  /** Progression par leçon (leçons sans trace : absentes). */
  lessons: Readonly<Record<string, LessonProgress>>
  /** Dernière leçon ouverte, retenue d'un lancement à l'autre (reprise au lancement, 7C). */
  lastLessonId: string | null
  /** Dernier mode choisi, retenu d'un lancement à l'autre (`null` : jamais choisi). */
  mode: AppMode | null
  /** Jours où une vérification a réussi (« 2026-12-31 »). */
  learningDays: readonly string[]
  /** Badges obtenus. */
  badges: readonly BadgeId[]
  /** Problème d'enregistrement à signaler à l'élève, ou `null`. */
  warning: string | null
  /** Relit la progression (à appeler après un événement noté par le processus principal). */
  reload: () => Promise<void>
}

const NO_LESSONS: Readonly<Record<string, LessonProgress>> = {}
const NO_DAYS: readonly string[] = []
const NO_BADGES: readonly BadgeId[] = []

/**
 * Progression **enregistrée** (base SQLite, étape 7B). L'interface ne fait que la lire : les
 * réussites, indices et solutions vues sont notés par le processus principal quand ils ont lieu ;
 * on relit ensuite (`reload`). Si la lecture échoue, on garde ce qu'on avait.
 */
export function useProgress(): ProgressApi {
  const [loaded, setLoaded] = useState(false)
  const [lessons, setLessons] = useState(NO_LESSONS)
  const [lastLessonId, setLastLessonId] = useState<string | null>(null)
  const [mode, setMode] = useState<AppMode | null>(null)
  const [learningDays, setLearningDays] = useState(NO_DAYS)
  const [badges, setBadges] = useState(NO_BADGES)
  const [warning, setWarning] = useState<string | null>(null)
  /** Numéro de la dernière lecture demandée : une réponse plus ancienne est écartée. */
  const latest = useRef(0)

  const reload = useCallback((): Promise<void> => {
    const mine = ++latest.current
    return window.api
      .getProgress()
      .then(
        (snapshot) => {
          if (latest.current !== mine) return
          setLessons(snapshot.lessons)
          setLastLessonId(snapshot.lastLessonId)
          setMode(snapshot.mode)
          setLearningDays(snapshot.learningDays)
          setBadges(snapshot.badges)
          setWarning(snapshot.warning)
        },
        (e: unknown) => {
          if (latest.current === mine)
            setWarning(`Impossible de lire ta progression : ${String(e)}`)
        }
      )
      .then(() => {
        if (latest.current === mine) setLoaded(true)
      })
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  return { loaded, lessons, lastLessonId, mode, learningDays, badges, warning, reload }
}
