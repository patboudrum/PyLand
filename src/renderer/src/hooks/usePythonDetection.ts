import { useCallback, useEffect, useState } from 'react'
import type { PythonDetection } from '../../../shared/python'

export type PythonState = { loading: true } | { loading: false; detection: PythonDetection }

/** Détecte Python au démarrage ; `recheck` relance la détection (bouton « Revérifier »). */
export function usePythonDetection(): { state: PythonState; recheck: () => void } {
  const [state, setState] = useState<PythonState>({ loading: true })

  const detect = useCallback(() => {
    window.api
      .detectPython()
      .then((detection) => setState({ loading: false, detection }))
      .catch(() => setState({ loading: false, detection: { status: 'absent' } }))
  }, [])

  const recheck = useCallback(() => {
    setState({ loading: true })
    detect()
  }, [detect])

  useEffect(() => {
    detect()
  }, [detect])

  return { state, recheck }
}
