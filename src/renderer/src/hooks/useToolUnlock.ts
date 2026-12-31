import { useCallback, useState } from 'react'

/**
 * Annonce d'un outil au moment où l'élève le débloque : vrai après le passage de « verrouillé » à
 * « débloqué » pendant la session. Un outil déjà débloqué au lancement n'est donc pas annoncé.
 * `unlocked` : null tant que la progression et les leçons ne sont pas lues.
 */
export function useToolUnlock(unlocked: boolean | null): {
  announced: boolean
  dismiss: () => void
} {
  const [known, setKnown] = useState(unlocked)
  const [announced, setAnnounced] = useState(false)
  if (unlocked !== known) {
    setKnown(unlocked)
    setAnnounced(known === false && unlocked === true)
  }
  const dismiss = useCallback(() => setAnnounced(false), [])
  return { announced, dismiss }
}
