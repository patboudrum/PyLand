import { access, readdir, stat } from 'fs/promises'
import { dirname, extname, join } from 'path'
import {
  MAX_FOLDER_ENTRIES,
  checkFileName,
  nameWithPyExtension,
  type FolderAction,
  type FolderEntry,
  type FolderPlace,
  type FolderView
} from '../../shared/fileDialog'

/** Un raccourci : l'interface ne voit que `id` et `label`, jamais `path`. */
export interface PlaceDef extends FolderPlace {
  path: string
}

export interface FolderBrowserOptions {
  /** Raccourcis fixes (Mes programmes, Documents, Bureau...). */
  places: PlaceDef[]
  /** Disques de l'ordinateur, lus une seule fois par boîte de dialogue (peut être lent). */
  listDrives?: () => Promise<PlaceDef[]>
  /** Dossier où se replier si le dossier de départ est introuvable. */
  fallbackDir: string
}

export type ResolveResult =
  { ok: true; path: string } | { ok: false; reason: 'invalide' | 'existe'; message: string }

export interface FolderBrowser {
  /** Commence dans `startDir` (ou dans le premier dossier lisible au-dessus, ou en repli). */
  open: (startDir: string) => Promise<void>
  view: () => Promise<FolderView>
  navigate: (action: FolderAction) => Promise<FolderView>
  /** Chemin du fichier `name` du dossier affiché, s'il existe. */
  resolveToOpen: (name: string) => Promise<ResolveResult>
  /** Chemin où enregistrer `name` dans le dossier affiché (`.py` ajouté si besoin). */
  resolveToSave: (name: string, overwrite: boolean) => Promise<ResolveResult>
}

/**
 * Parcourt les dossiers pour la boîte « Ouvrir / Enregistrer ». Indépendant d'Electron, testé avec de
 * vrais dossiers. C'est lui qui retient le dossier affiché : l'interface n'envoie jamais de chemin,
 * seulement le nom d'un élément du dossier affiché (`entrer`) ou l'identifiant d'un raccourci.
 */
export function createFolderBrowser(options: FolderBrowserOptions): FolderBrowser {
  let current = options.fallbackDir
  let entries: FolderEntry[] = []
  let truncated = false
  let drives: PlaceDef[] | null = null

  /** Lit un dossier. En cas de succès il devient le dossier affiché ; sinon renvoie la raison. */
  async function load(dir: string): Promise<string | null> {
    try {
      const names = await readdir(dir, { withFileTypes: true })
      const found: FolderEntry[] = []
      for (const item of names) {
        if (item.name.startsWith('.')) continue
        let kind: FolderEntry['kind'] | null = null
        if (item.isDirectory()) kind = 'dossier'
        else if (item.isFile()) kind = isPython(item.name) ? 'fichier' : null
        else if (item.isSymbolicLink()) kind = await linkKind(join(dir, item.name), item.name)
        if (kind) found.push({ name: item.name, kind })
      }
      found.sort(compareEntries)
      truncated = found.length > MAX_FOLDER_ENTRIES
      entries = truncated ? found.slice(0, MAX_FOLDER_ENTRIES) : found
      current = dir
      return null
    } catch (error) {
      return describeFolderError(error)
    }
  }

  async function allPlaces(): Promise<PlaceDef[]> {
    if (drives === null) drives = (await options.listDrives?.().catch(() => [])) ?? []
    return [...options.places, ...drives]
  }

  async function buildView(error?: string): Promise<FolderView> {
    const places = await allPlaces()
    return {
      path: current,
      canGoUp: dirname(current) !== current,
      entries,
      truncated,
      places: places.map(({ id, label }) => ({ id, label })),
      ...(error ? { error } : {})
    }
  }

  return {
    async open(startDir) {
      drives = null
      // Le dossier de départ a pu disparaître : on remonte jusqu'à un dossier lisible.
      let dir = startDir
      for (;;) {
        if ((await load(dir)) === null) return
        const parent = dirname(dir)
        if (parent === dir) break
        dir = parent
      }
      await load(options.fallbackDir)
    },

    view: () => buildView(),

    async navigate(action) {
      let target: string | null = null
      if (action.kind === 'up') {
        const parent = dirname(current)
        if (parent !== current) target = parent
      } else if (action.kind === 'enter') {
        // Seul un dossier du dossier affiché est accepté.
        if (entries.some((e) => e.kind === 'dossier' && e.name === action.name)) {
          target = join(current, action.name)
        }
      } else {
        const place = (await allPlaces()).find((p) => p.id === action.id)
        if (place) target = place.path
      }
      if (target === null) return buildView()
      const error = await load(target)
      return buildView(error ?? undefined)
    },

    async resolveToOpen(name) {
      if (!isPlainName(name)) return invalid('Ce nom de fichier n’est pas valide.')
      const path = join(current, name)
      try {
        if ((await stat(path)).isFile()) return { ok: true, path }
      } catch {
        // introuvable : message ci-dessous
      }
      return invalid(`Le fichier « ${name} » n'existe plus (déplacé ou supprimé ?).`)
    },

    async resolveToSave(name, overwrite) {
      const problem = checkFileName(name)
      if (problem) return invalid(problem)
      const finalName = nameWithPyExtension(name)
      const path = join(current, finalName)
      try {
        const info = await stat(path)
        if (info.isDirectory()) return invalid(`Il existe déjà un dossier nommé « ${finalName} ».`)
        if (!overwrite) {
          return { ok: false, reason: 'existe', message: `« ${finalName} » existe déjà.` }
        }
      } catch {
        // Le fichier n'existe pas : c'est le cas normal.
      }
      return { ok: true, path }
    }
  }
}

function invalid(message: string): ResolveResult {
  return { ok: false, reason: 'invalide', message }
}

/** Un nom seul, sans dossier : jamais de chemin venant de l'interface. */
function isPlainName(name: string): boolean {
  return name !== '' && name !== '.' && name !== '..' && !/[\\/]/.test(name) && !name.includes('\0')
}

function isPython(name: string): boolean {
  return extname(name).toLowerCase() === '.py'
}

async function linkKind(path: string, name: string): Promise<FolderEntry['kind'] | null> {
  try {
    const info = await stat(path)
    if (info.isDirectory()) return 'dossier'
    return info.isFile() && isPython(name) ? 'fichier' : null
  } catch {
    return null // lien cassé
  }
}

const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true })

function compareEntries(a: FolderEntry, b: FolderEntry): number {
  if (a.kind !== b.kind) return a.kind === 'dossier' ? -1 : 1
  return collator.compare(a.name, b.name)
}

function describeFolderError(error: unknown): string {
  switch ((error as NodeJS.ErrnoException | null)?.code) {
    case 'ENOENT':
    case 'ENOTDIR':
      return "Ce dossier n'existe plus."
    case 'EACCES':
    case 'EPERM':
      return "PyLand n'a pas le droit d'ouvrir ce dossier."
    case 'EBUSY':
      return 'Ce dossier est utilisé par un autre programme.'
    default:
      return 'Impossible de lire ce dossier.'
  }
}

/** Disques présents sous Windows (C:, D:...). Un disque qui ne répond pas en 0,5 s est ignoré. */
export async function listWindowsDrives(): Promise<PlaceDef[]> {
  const letters = 'CDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
  const found = await Promise.all(
    letters.map(async (letter) => {
      const root = `${letter}:\\`
      const present = await Promise.race([
        access(root).then(
          () => true,
          () => false
        ),
        new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 500).unref())
      ])
      return present ? { id: `disque-${letter}`, label: `Disque ${letter}:`, path: root } : null
    })
  )
  return found.filter((d): d is PlaceDef => d !== null)
}
