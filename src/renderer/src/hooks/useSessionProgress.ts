import { useCallback, useState } from 'react'

export interface SessionProgress {
  /** Identifiants des leçons réussies depuis le lancement de PyLand. */
  validated: ReadonlySet<string>
  /** Note une leçon comme réussie. Sans effet si elle l'est déjà. */
  markValidated: (lessonId: string) => void
}

/**
 * Progression **de la session** : en mémoire seulement, perdue à la fermeture de PyLand.
 * L'enregistrement durable (base SQLite) viendra à l'étape 7B, branché sur `markValidated`.
 * Une leçon réussie le reste : un échec ultérieur (l'élève essaie autre chose) ne l'annule pas.
 */
export function useSessionProgress(): SessionProgress {
  const [validated, setValidated] = useState<ReadonlySet<string>>(() => new Set())

  const markValidated = useCallback((lessonId: string): void => {
    setValidated((previous) =>
      previous.has(lessonId) ? previous : new Set(previous).add(lessonId)
    )
  }, [])

  return { validated, markValidated }
}
