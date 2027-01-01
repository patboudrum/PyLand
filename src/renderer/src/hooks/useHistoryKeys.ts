import { useEffect } from 'react'
import { historyAction, type HistoryAction } from '../../../shared/historyKeys'

/** Ces endroits ont leur propre historique : l'éditeur, et les champs qui ne sont pas des réglages. */
function hasOwnHistory(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.closest('.monaco-editor')) return true
  return (
    target.matches('textarea, input:not([type="checkbox"]):not([type="color"])') &&
    !target.closest('.prop-field')
  )
}

/** Ctrl+Z et Ctrl+Y pendant qu'on dessine : le même historique que celui du code. */
export function useHistoryKeys(active: boolean, onAction: (action: HistoryAction) => void): void {
  useEffect(() => {
    if (!active) return
    const onKeyDown = (event: KeyboardEvent): void => {
      const action = historyAction(event)
      if (!action || hasOwnHistory(event.target)) return
      event.preventDefault()
      onAction(action)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active, onAction])
}
