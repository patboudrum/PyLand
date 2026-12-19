import { basename } from 'path'
import type { FileService } from '../files/fileService'

/** Ce qu'il faut lancer : le fichier de l'élève, ou un programme sans nom (fichier temporaire). */
export type RunTarget =
  | { kind: 'file'; path: string; name: string }
  | { kind: 'temp' }
  | { kind: 'error'; message: string }

/**
 * Choisit ce qui sera lancé. Si le document a un fichier, le code y est d'abord enregistré
 * (enregistrement automatique : ce qui s'exécute est toujours ce que l'élève voit), pour que
 * les chemins relatifs et les `import` entre fichiers fonctionnent. Sinon : fichier temporaire.
 */
export async function resolveRunTarget(
  files: Pick<FileService, 'getCurrentPath' | 'save'>,
  code: string
): Promise<RunTarget> {
  const path = files.getCurrentPath()
  if (!path) return { kind: 'temp' }
  const saved = await files.save(code)
  if (saved.ok) return { kind: 'file', path: saved.path, name: saved.name || basename(path) }
  return {
    kind: 'error',
    message:
      saved.reason === 'erreur'
        ? `Le programme n'a pas été lancé : ${saved.message}`
        : "Le programme n'a pas été lancé : l'enregistrement a été annulé."
  }
}
