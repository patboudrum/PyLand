// Règles d'affichage du document ouvert dans l'éditeur (fonctions pures, sans dépendance).

export const UNTITLED_NAME = 'Sans titre'

/** Le document est « modifié » dès que son contenu diffère de la dernière version enregistrée. */
export function isDirty(code: string, savedCode: string): boolean {
  return code !== savedCode
}

/** Nom à afficher : celui du fichier, ou « Sans titre » s'il n'a pas encore été enregistré. */
export function displayName(name: string | null): string {
  return name ?? UNTITLED_NAME
}

/** Titre de la fenêtre : « ● programme.py — PyLand » (le point signale des changements non enregistrés). */
export function documentTitle(name: string | null, dirty: boolean): string {
  return `${dirty ? '● ' : ''}${displayName(name)} — PyLand`
}
