// Raccourcis de l'historique : Ctrl+Z annule, Ctrl+Y ou Ctrl+Maj+Z rétablit (Cmd sur Mac).

export type HistoryAction = 'annuler' | 'retablir'

interface KeyPress {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
  shiftKey: boolean
}

export function historyAction(press: KeyPress): HistoryAction | null {
  if (!(press.ctrlKey || press.metaKey) || press.altKey) return null
  const key = press.key.toLowerCase()
  if (key === 'z') return press.shiftKey ? 'retablir' : 'annuler'
  return key === 'y' && !press.shiftKey ? 'retablir' : null
}
