// Types et règles pures de la boîte « Ouvrir / Enregistrer » de PyLand (dessinée dans l'interface).
//
// Le renderer ne manipule jamais de chemin pour agir : le processus principal retient le dossier
// affiché ; l'interface envoie des ordres (entrer dans « nom », remonter, aller à un raccourci) et,
// à la fin, un simple nom de fichier. Les chemins ci-dessous ne servent qu'à l'affichage.

export type FileDialogMode = 'ouvrir' | 'enregistrer'

/** Demande du processus principal : afficher la boîte. */
export interface FileDialogRequest {
  mode: FileDialogMode
  /** Nom proposé dans le champ (enregistrement). */
  initialName: string
}

export interface FolderEntry {
  name: string
  kind: 'dossier' | 'fichier'
}

/** Raccourci (Documents, Bureau, un disque...). Désigné par son `id` : jamais par un chemin. */
export interface FolderPlace {
  id: string
  label: string
}

export interface FolderView {
  /** Chemin du dossier affiché (pour l'affichage seulement). */
  path: string
  canGoUp: boolean
  /** Dossiers d'abord, puis fichiers `.py`, chacun par ordre alphabétique. */
  entries: FolderEntry[]
  /** Vrai si la liste a été coupée (dossier énorme). */
  truncated: boolean
  places: FolderPlace[]
  /** Pourquoi le dernier déplacement a échoué (l'élève reste alors dans le dossier précédent). */
  error?: string
}

export type FolderAction =
  { kind: 'enter'; name: string } | { kind: 'up' } | { kind: 'place'; id: string }

/** Réponse du processus principal quand l'élève valide. */
export type FileDialogConfirmResult =
  | { ok: true }
  | {
      ok: false
      /** `existe` : demander « Remplacer ? » puis renvoyer avec `overwrite`. */
      reason: 'invalide' | 'existe'
      message: string
    }

/** Nombre maximal d'éléments affichés dans un dossier. */
export const MAX_FOLDER_ENTRIES = 2000

const MAX_NAME_LENGTH = 100
const FORBIDDEN_CHARACTERS = /[<>:"/\\|?*]/
const RESERVED_NAMES = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i

/**
 * Vérifie un nom de fichier à enregistrer. Les règles de Windows s'appliquent partout : un
 * programme doit pouvoir être copié d'un ordinateur à l'autre. Renvoie un message pour l'élève,
 * ou `null` si le nom est correct.
 */
export function checkFileName(rawName: string): string | null {
  const name = rawName.trim()
  if (name === '') return 'Écris un nom pour ton programme.'
  if (name.length > MAX_NAME_LENGTH)
    return `Ce nom est trop long (${MAX_NAME_LENGTH} lettres au plus).`
  if (FORBIDDEN_CHARACTERS.test(name) || hasControlCharacter(name)) {
    return 'Un nom de fichier ne peut pas contenir : \\ / : * ? " < > |'
  }
  if (name.endsWith('.')) return 'Un nom de fichier ne peut pas finir par un point.'
  const base = name.split('.')[0]
  if (RESERVED_NAMES.test(base))
    return `« ${base} » est un nom réservé par Windows. Choisis-en un autre.`
  return null
}

/** Ajoute `.py` à un nom sans extension (`jeu` → `jeu.py`) ; un nom avec extension reste tel quel. */
export function nameWithPyExtension(rawName: string): string {
  const name = rawName.trim()
  const dot = name.lastIndexOf('.')
  return dot > 0 && dot < name.length - 1 ? name : `${name}.py`
}

/**
 * Élément sélectionné après une flèche du clavier (`delta` = 1 : vers le bas, -1 : vers le haut).
 * Sans sélection, ↓ choisit le premier et ↑ le dernier ; aux extrémités, la sélection ne bouge pas.
 */
export function moveSelection(
  entries: readonly FolderEntry[],
  selected: string | null,
  delta: 1 | -1
): string | null {
  if (entries.length === 0) return null
  const index = entries.findIndex((e) => e.name === selected)
  if (index < 0) return (delta === 1 ? entries[0] : entries[entries.length - 1]).name
  const next = Math.min(entries.length - 1, Math.max(0, index + delta))
  return entries[next].name
}

function hasControlCharacter(text: string): boolean {
  return Array.from(text).some((char) => char.charCodeAt(0) < 32)
}
