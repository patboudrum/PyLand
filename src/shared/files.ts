// Types partagés pour l'ouverture et l'enregistrement de fichiers.
//
// Le renderer ne fournit jamais de chemin : c'est le processus principal qui retient le dossier
// affiché dans la boîte « Ouvrir / Enregistrer » (voir fileDialog.ts) et le fichier courant. Les chemins ci-dessous ne servent qu'à l'affichage.

export type FileFailure =
  { ok: false; reason: 'annule' } | { ok: false; reason: 'erreur'; message: string }

export type FileOpenResult = { ok: true; path: string; name: string; content: string } | FileFailure

export type FileSaveResult = { ok: true; path: string; name: string } | FileFailure

/** Taille maximale d'un fichier ouvert ou enregistré (alignée sur la limite de code exécutable). */
export const MAX_FILE_LENGTH = 1_000_000

/** Réponse de l'élève à « Enregistrer les modifications ? ». */
export type UnsavedChoice = 'enregistrer' | 'ne-pas-enregistrer' | 'annuler'
