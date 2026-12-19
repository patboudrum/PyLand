import { PYTHON_MIN_VERSION } from './python'

export const PYTHON_DOWNLOAD_URL = 'https://www.python.org/downloads/'

export interface InstallGuide {
  systeme: string
  etapes: string[]
  /** Commande à copier dans un terminal (Linux). */
  commande?: string
}

const version = `${PYTHON_MIN_VERSION.major}.${PYTHON_MIN_VERSION.minor}`

/** Guide d'installation de Python adapté au système (valeur de `process.platform`). */
export function getInstallGuide(platform: string): InstallGuide {
  if (platform === 'win32') {
    return {
      systeme: 'Windows',
      etapes: [
        `Télécharge Python ${version} ou plus récent depuis python.org.`,
        'Lance le fichier téléchargé.',
        'Sur le premier écran, coche la case « Add python.exe to PATH » (très important).',
        'Clique sur « Install Now » et attends la fin de l’installation.',
        'Reviens ici et clique sur « Revérifier ».'
      ]
    }
  }
  if (platform === 'darwin') {
    return {
      systeme: 'macOS',
      etapes: [
        `Télécharge Python ${version} ou plus récent depuis python.org (fichier « macOS installer »).`,
        'Ouvre le fichier téléchargé et suis les étapes de l’installateur.',
        'Reviens ici et clique sur « Revérifier ».'
      ]
    }
  }
  return {
    systeme: 'Linux',
    etapes: [
      `Ouvre un terminal et installe Python ${version} ou plus récent avec le gestionnaire de paquets de ta distribution. Exemple pour Ubuntu ou Debian :`,
      'Si ta distribution ne propose pas une version assez récente, télécharge Python depuis python.org.',
      'Reviens ici et clique sur « Revérifier ».'
    ],
    commande: 'sudo apt install python3 python3-tk python3-venv'
  }
}
