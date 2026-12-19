// Réécriture des chemins dans les messages d'erreur de Python.
//
// Python écrit le chemin complet du fichier : `File "C:\Users\...\pyland-runs\<id>\main.py", line 3`.
// Pour un élève, c'est du bruit (et le chemin du fichier temporaire n'a aucun sens pour lui) : on
// le remplace par le nom de son fichier, ou par « ton programme ». Seules les lignes `File "...", line N`
// sont touchées ; les fichiers de Python lui-même et des bibliothèques gardent leur chemin.

import { basename, dirname } from 'path'
import { UNNAMED_PROGRAM_NAME } from '../../shared/run'

/** Ce qui est lancé : un fichier de l'élève, ou un programme sans fichier (dossier temporaire). */
export type ErrorPathTarget =
  { kind: 'file'; path: string; name: string } | { kind: 'temp'; baseDir: string }

type PathMapper = (path: string) => string | null

/** Normalise pour comparer : séparateurs unifiés, et majuscules ignorées sous Windows. */
function comparable(path: string, platform: NodeJS.Platform): string {
  const unified = path.replace(/\\/g, '/')
  return platform === 'win32' ? unified.toLowerCase() : unified
}

/**
 * Fonction qui donne le nom à afficher pour un chemin de l'élève, ou `null` si le chemin n'est
 * pas à lui (fichier de Python, bibliothèque).
 */
export function createPathMapper(
  target: ErrorPathTarget,
  platform: NodeJS.Platform = process.platform
): PathMapper {
  if (target.kind === 'temp') {
    const base = comparable(target.baseDir, platform).replace(/\/+$/, '') + '/'
    return (path) => (comparable(path, platform).startsWith(base) ? UNNAMED_PROGRAM_NAME : null)
  }

  const script = comparable(target.path, platform)
  const folder = comparable(dirname(target.path), platform).replace(/\/+$/, '') + '/'
  return (path) => {
    const candidate = comparable(path, platform)
    if (candidate === script) return target.name
    // Autre fichier du même dossier (un `import` de l'élève) : son chemin à partir de ce dossier.
    if (candidate.startsWith(folder)) {
      const relative = path.slice(folder.length)
      return relative.length > 0 ? relative : basename(path)
    }
    return null
  }
}

export interface ErrorPathRewriter {
  /** Réécrit un morceau de texte d'erreur. Une ligne coupée en deux est gardée jusqu'à sa fin. */
  push: (text: string) => string
  /** À la fin du programme : rend ce qui était gardé. */
  flush: () => string
}

const FILE_LINE = /^( {2}File ")(.+)(", line \d+.*)$/
const FILE_PREFIX = '  File "'

/** Une ligne incomplète peut-elle devenir une ligne « File » ? Si non, inutile de la retenir. */
function mayBecomeFileLine(partial: string): boolean {
  return partial.startsWith(FILE_PREFIX) || FILE_PREFIX.startsWith(partial)
}

/**
 * Réécrit les chemins des lignes `  File "...", line N` selon `mapPath`. La sortie arrive par
 * morceaux de taille quelconque : une ligne « File » n'est donc rendue qu'une fois entière. Le
 * reste (texte quelconque écrit sur stderr, sans retour à la ligne) passe tout de suite.
 */
export function createErrorPathRewriter(mapPath: PathMapper): ErrorPathRewriter {
  let held = ''

  const rewriteLine = (line: string): string => {
    const match = FILE_LINE.exec(line)
    if (!match) return line
    const shown = mapPath(match[2])
    return shown === null ? line : `${match[1]}${shown}${match[3]}`
  }

  return {
    push(text) {
      const pieces = (held + text).split('\n')
      const partial = pieces.pop() ?? ''
      held = ''
      let result = pieces.map((line) => rewriteLine(line) + '\n').join('')
      if (partial !== '') {
        if (mayBecomeFileLine(partial)) held = partial
        else result += partial
      }
      return result
    },
    flush() {
      const rest = held === '' ? '' : rewriteLine(held)
      held = ''
      return rest
    }
  }
}
