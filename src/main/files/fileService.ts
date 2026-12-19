import { mkdir, readFile, stat, writeFile } from 'fs/promises'
import { basename, extname, join } from 'path'
import {
  MAX_FILE_LENGTH,
  type FileFailure,
  type FileOpenResult,
  type FileSaveResult
} from '../../shared/files'

/** Boîtes « Ouvrir » et « Enregistrer ». Injectées pour pouvoir tester le service sans Electron. */
export interface FileDialogs {
  /** Renvoie le chemin choisi, ou null si l'élève annule. */
  chooseFileToOpen: (defaultDir: string) => Promise<string | null>
  chooseFileToSave: (defaultPath: string) => Promise<string | null>
}

export interface FileServiceOptions {
  dialogs: FileDialogs
  /** Dossier proposé par défaut dans les boîtes de dialogue (créé au besoin). */
  defaultDir: string
}

export interface FileService {
  /** Choisit un fichier et renvoie son contenu. Il devient le fichier courant. */
  open: () => Promise<FileOpenResult>
  /** Enregistre dans le fichier courant, ou demande où enregistrer s'il n'y en a pas. */
  save: (content: string) => Promise<FileSaveResult>
  /** Demande toujours où enregistrer. Le nouveau fichier devient le fichier courant (sauf échec ou annulation). */
  saveAs: (content: string) => Promise<FileSaveResult>
  /** Repart d'un document sans nom : le fichier courant est oublié. */
  newDocument: () => void
  /** Chemin du fichier courant (null pour un document sans nom). */
  getCurrentPath: () => string | null
  /**
   * Chemin du document pour l'aide à la saisie : le fichier courant, ou un chemin fictif
   * dans le dossier par défaut pour un document sans nom (rien n'est jamais écrit à cet endroit).
   */
  getDocumentPath: () => string
  /** Dossier proposé par défaut dans les boîtes de dialogue. */
  defaultDir: string
}

const DEFAULT_FILE_NAME = 'programme.py'
const UNTITLED_FILE_NAME = '__sans_titre__.py'

export function createFileService({ dialogs, defaultDir }: FileServiceOptions): FileService {
  let currentPath: string | null = null

  async function ensureDefaultDir(): Promise<void> {
    // Sans importance si ça échoue : la boîte de dialogue s'ouvrira alors ailleurs.
    await mkdir(defaultDir, { recursive: true }).catch(() => undefined)
  }

  return {
    getCurrentPath: () => currentPath,
    getDocumentPath: () => currentPath ?? join(defaultDir, UNTITLED_FILE_NAME),
    defaultDir,

    async open() {
      await ensureDefaultDir()
      const chosen = await dialogs.chooseFileToOpen(defaultDir)
      if (!chosen) return { ok: false, reason: 'annule' }
      try {
        const info = await stat(chosen)
        if (info.size > MAX_FILE_LENGTH) {
          return {
            ok: false,
            reason: 'erreur',
            message: `Ce fichier est trop gros pour PyLand (plus de ${MAX_FILE_LENGTH / 1000} Ko).`
          }
        }
        const content = decodeUtf8(await readFile(chosen))
        if (content === null) {
          return {
            ok: false,
            reason: 'erreur',
            message:
              "Ce fichier n'est pas un texte UTF-8 lisible. PyLand ne peut ouvrir que des programmes Python en UTF-8."
          }
        }
        currentPath = chosen
        return { ok: true, path: chosen, name: basename(chosen), content }
      } catch (error) {
        return { ok: false, reason: 'erreur', message: describeFsError(error, 'ouvrir', chosen) }
      }
    },

    async save(content) {
      return currentPath ? writeTo(currentPath, content) : saveAs(content)
    },

    saveAs,

    newDocument() {
      currentPath = null
    }
  }

  async function saveAs(content: string): Promise<FileSaveResult> {
    const tooLong = checkLength(content)
    if (tooLong) return tooLong
    await ensureDefaultDir()
    // La boîte de dialogue s'ouvre sur le fichier courant s'il y en a un.
    const chosen = await dialogs.chooseFileToSave(
      currentPath ?? join(defaultDir, DEFAULT_FILE_NAME)
    )
    if (!chosen) return { ok: false, reason: 'annule' }
    return writeTo(withPyExtension(chosen), content)
  }

  async function writeTo(target: string, content: string): Promise<FileSaveResult> {
    const tooLong = checkLength(content)
    if (tooLong) return tooLong
    try {
      await writeFile(target, content, 'utf8')
      currentPath = target
      return { ok: true, path: target, name: basename(target) }
    } catch (error) {
      return {
        ok: false,
        reason: 'erreur',
        message: describeFsError(error, 'enregistrer', target)
      }
    }
  }
}

function checkLength(content: string): FileFailure | null {
  if (content.length <= MAX_FILE_LENGTH) return null
  return {
    ok: false,
    reason: 'erreur',
    message: `Le programme est trop long pour être enregistré (plus de ${MAX_FILE_LENGTH / 1000} Ko).`
  }
}

/** Décode du texte UTF-8 (BOM retiré). Renvoie null si le contenu n'est pas de l'UTF-8 valide. */
function decodeUtf8(bytes: Uint8Array): string | null {
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes)
  } catch {
    return null
  }
}

/** Ajoute `.py` si l'élève a tapé un nom sans extension. */
export function withPyExtension(path: string): string {
  return extname(path) === '' ? `${path}.py` : path
}

/** Traduit une erreur du système de fichiers en message clair, en français. */
export function describeFsError(
  error: unknown,
  action: 'ouvrir' | 'enregistrer',
  path: string
): string {
  const name = basename(path)
  const code = (error as NodeJS.ErrnoException | null)?.code
  const verb = action
  switch (code) {
    case 'ENOENT':
      return action === 'ouvrir'
        ? `Le fichier « ${name} » n'existe plus (déplacé ou supprimé ?).`
        : `Le dossier de « ${name} » n'existe plus. Utilise « Enregistrer sous » pour choisir un autre endroit.`
    case 'EACCES':
    case 'EPERM':
      return `PyLand n'a pas le droit de ${verb} « ${name} ». Essaie un autre dossier, comme Documents.`
    case 'EBUSY':
      return `« ${name} » est utilisé par un autre programme. Ferme-le puis réessaie.`
    case 'ENOSPC':
      return `Il n'y a plus de place sur le disque pour enregistrer « ${name} ».`
    case 'EISDIR':
      return `« ${name} » est un dossier, pas un fichier.`
    default:
      return `Impossible de ${verb} « ${name} » (${error instanceof Error ? error.message : String(error)}).`
  }
}
