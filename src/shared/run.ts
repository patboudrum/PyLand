// Types partagés pour l'exécution du code de l'élève.

export type OutputStream = 'stdout' | 'stderr'

export interface RunOutputEvent {
  runId: string
  stream: OutputStream
  text: string
}

export interface RunExitEvent {
  runId: string
  /** Code de sortie du programme (0 = succès). null si le programme a été interrompu. */
  exitCode: number | null
  signal: string | null
  /** Vrai si l'élève a arrêté le programme (bouton Arrêter). */
  stopped?: boolean
  /** Renseigné si Python n'a pas pu démarrer. */
  error?: string
}

export type RunStartResult =
  | {
      ok: true
      runId: string
      /** Présent si le programme a été enregistré puis lancé depuis ce fichier. */
      file?: { name: string }
    }
  | { ok: false; reason: 'python-absent' | 'deja-en-cours' | 'erreur'; message?: string }
