import type {
  FileDialogConfirmResult,
  FileDialogMode,
  FileDialogRequest,
  FolderAction,
  FolderView
} from '../../shared/fileDialog'
import type { FolderBrowser } from './folderBrowser'

export interface FileDialogHostOptions {
  browser: FolderBrowser
  /**
   * Demande à l'interface d'afficher la boîte. `cancel` doit être appelé si l'interface disparaît
   * (fenêtre rechargée ou fermée). Renvoie une fonction de nettoyage, ou `null` si aucune fenêtre
   * ne peut afficher la boîte.
   */
  notify: (request: FileDialogRequest, cancel: () => void) => (() => void) | null
}

/** La boîte « Ouvrir / Enregistrer » vue du processus principal : une seule à la fois. */
export interface FileDialogHost {
  /** Renvoie le chemin choisi, ou null si l'élève annule. */
  chooseFileToOpen: (defaultDir: string) => Promise<string | null>
  chooseFileToSave: (defaultPath: string) => Promise<string | null>
  /** `null` : aucune boîte n'est ouverte. */
  view: () => Promise<FolderView | null>
  navigate: (action: FolderAction) => Promise<FolderView | null>
  confirm: (name: string, overwrite: boolean) => Promise<FileDialogConfirmResult>
  cancel: () => void
}

interface Session {
  mode: FileDialogMode
  finish: (path: string | null) => void
}

export function createFileDialogHost({ browser, notify }: FileDialogHostOptions): FileDialogHost {
  let session: Session | null = null

  async function start(
    mode: FileDialogMode,
    startDir: string,
    initialName: string
  ): Promise<string | null> {
    session?.finish(null)
    await browser.open(startDir)
    return new Promise<string | null>((resolve) => {
      let dispose: (() => void) | null = null
      const mine: Session = {
        mode,
        finish(path) {
          if (session !== mine) return
          session = null
          dispose?.()
          resolve(path)
        }
      }
      session = mine
      dispose = notify({ mode, initialName }, () => mine.finish(null))
      if (dispose === null) mine.finish(null)
    })
  }

  return {
    chooseFileToOpen: (defaultDir) => start('ouvrir', defaultDir, ''),

    chooseFileToSave(defaultPath) {
      const slash = Math.max(defaultPath.lastIndexOf('/'), defaultPath.lastIndexOf('\\'))
      return start(
        'enregistrer',
        slash >= 0 ? defaultPath.slice(0, slash) : defaultPath,
        defaultPath.slice(slash + 1)
      )
    },

    view: async () => (session ? browser.view() : null),

    navigate: async (action) => (session ? browser.navigate(action) : null),

    async confirm(name, overwrite) {
      const current = session
      if (!current) {
        return { ok: false, reason: 'invalide', message: 'Cette boîte de dialogue est fermée.' }
      }
      const result =
        current.mode === 'ouvrir'
          ? await browser.resolveToOpen(name)
          : await browser.resolveToSave(name, overwrite)
      if (!result.ok) return { ok: false, reason: result.reason, message: result.message }
      current.finish(result.path)
      return { ok: true }
    },

    cancel: () => session?.finish(null)
  }
}
