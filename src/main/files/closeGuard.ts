/**
 * Décide si la fermeture d'une fenêtre doit être retardée pour demander
 * « Enregistrer les modifications ? ». Indépendant d'Electron, donc testable.
 *
 * L'interface signale l'état « modifié » (`setDirty`) ; quand elle a réglé la question
 * (enregistré, ou « Ne pas enregistrer »), elle confirme la fermeture (`confirm`).
 */
export interface CloseGuard {
  setDirty: (windowId: number, dirty: boolean) => void
  /** L'élève a tranché : la prochaine fermeture ne doit plus être bloquée. */
  confirm: (windowId: number) => void
  /** Vrai si la fermeture doit être interceptée. */
  shouldBlock: (windowId: number) => boolean
  forget: (windowId: number) => void
}

export function createCloseGuard(): CloseGuard {
  const dirty = new Set<number>()
  const confirmed = new Set<number>()
  return {
    setDirty(id, value) {
      if (value) dirty.add(id)
      else dirty.delete(id)
      // De nouvelles modifications annulent une confirmation précédente.
      confirmed.delete(id)
    },
    confirm: (id) => void confirmed.add(id),
    shouldBlock: (id) => dirty.has(id) && !confirmed.has(id),
    forget(id) {
      dirty.delete(id)
      confirmed.delete(id)
    }
  }
}
