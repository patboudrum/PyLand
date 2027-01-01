// Types partagés pour l'exécution du code de l'élève.

export type OutputStream = 'stdout' | 'stderr'

/** Nom donné, dans les messages d'erreur, à un programme qui n'est pas enregistré dans un fichier. */
export const UNNAMED_PROGRAM_NAME = 'ton programme'

export interface RunOutputEvent {
  runId: string
  stream: OutputStream
  text: string
  /** Nom du programme dans les messages d'erreur (voir `RunExitEvent.programName`). */
  programName: string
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
  /**
   * Nom sous lequel le programme apparaît dans les messages d'erreur de Python : le nom du
   * fichier enregistré, ou `UNNAMED_PROGRAM_NAME`.
   */
  programName?: string
}

export type RunStartResult =
  | {
      ok: true
      runId: string
      /** Présent si le programme a été enregistré puis lancé depuis ce fichier. */
      file?: { name: string }
    }
  | { ok: false; reason: 'python-absent' | 'deja-en-cours' | 'annule' | 'erreur'; message?: string }
