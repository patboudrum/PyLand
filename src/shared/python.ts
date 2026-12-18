// Types et constantes partagés entre le processus principal et l'interface.

/** Version minimale de Python acceptée par PyLand. */
export const PYTHON_MIN_VERSION = { major: 3, minor: 13 } as const

export type PythonDetection =
  | {
      status: 'ok'
      /** Commande à lancer, par exemple "py" avec args ["-3"]. */
      command: string
      args: string[]
      version: string
      executable: string
      /** Tkinter est nécessaire pour les fenêtres graphiques des élèves. */
      tkinter: boolean
    }
  | { status: 'trop-ancien'; version: string; executable: string }
  | { status: 'absent' }
