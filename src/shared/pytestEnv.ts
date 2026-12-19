// Environnement virtuel de PyLand (pytest) : types partagés et explication des échecs.

export type PytestEnvFailureReason =
  /** Aucun Python compatible n'a été trouvé. */
  | 'python-absent'
  /** Les fichiers d'installation de pytest fournis avec PyLand sont introuvables. */
  | 'wheels-absentes'
  /** Le module `venv` de Python n'est pas utilisable (ex. `python3-venv` manquant sous Linux). */
  | 'venv-indisponible'
  /** Autre échec : création, installation, délai dépassé... */
  | 'echec'

/** Résultat de la préparation de l'environnement, tel que le voit l'interface. */
export type PytestEnvResult =
  | {
      ok: true
      pytestVersion: string
      /** true si l'environnement vient d'être créé (la première fois, ou après un changement de Python). */
      created: boolean
    }
  | {
      ok: false
      reason: PytestEnvFailureReason
      /** Message en français, destiné à l'élève. */
      message: string
      /** Détail technique (fin de la sortie d'erreur), pour comprendre le problème. */
      detail?: string
    }

/** Commande Linux qui ajoute `venv` à Python. */
export const VENV_INSTALL_COMMAND = 'sudo apt install python3-venv'

/**
 * Transforme l'échec de `python -m venv` en explication pour l'élève.
 * Sous Debian et Ubuntu, `venv` est un paquet à part (`python3-venv`) : c'est le cas le plus fréquent.
 */
export function explainVenvFailure(
  stderr: string,
  platform: string
): { reason: PytestEnvFailureReason; message: string } {
  if (/ensurepip is not available|python3[.\d]*-venv/i.test(stderr)) {
    return {
      reason: 'venv-indisponible',
      message:
        platform === 'linux'
          ? `Il manque un morceau de Python pour préparer la correction automatique. Ouvre un terminal et tape : ${VENV_INSTALL_COMMAND} — puis réessaie.`
          : 'Ton Python ne sait pas créer d’environnement virtuel (module « venv » ou « ensurepip » absent). Réinstalle Python depuis python.org, puis réessaie.'
    }
  }
  return {
    reason: 'echec',
    message:
      'Impossible de préparer la correction automatique (la création de l’environnement a échoué). Vérifie qu’il reste de la place sur le disque, puis réessaie.'
  }
}
