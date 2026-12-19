import { spawn, type ChildProcess } from 'child_process'
import { dirname } from 'path'
import { pathToFileURL } from 'url'
import {
  CancellationTokenSource,
  CompletionRequest,
  DidChangeTextDocumentNotification,
  DidCloseTextDocumentNotification,
  DidOpenTextDocumentNotification,
  InitializeRequest,
  InitializedNotification,
  StreamMessageReader,
  StreamMessageWriter,
  createProtocolConnection,
  type CompletionItem,
  type ProtocolConnection
} from 'vscode-languageserver-protocol/node'
import {
  MAX_COMPLETIONS,
  isHiddenName,
  typedPrefix,
  type CompletionQuery,
  type CompletionSuggestion
} from '../../shared/language'

export interface LanguageServiceOptions {
  /** Programme qui lance le serveur : Node, ou Electron avec `ELECTRON_RUN_AS_NODE`. */
  command: string
  /** Variables d'environnement ajoutées pour le serveur (et pour lui seul). */
  env?: NodeJS.ProcessEnv
  /** Fichier JavaScript du serveur de langage Pyright (`langserver.index.js`). */
  serverScript: string
  /**
   * Dossier de travail de Pyright. Il doit rester petit : Pyright en parcourt le contenu
   * (le Bureau ou les Téléchargements de l'élève seraient trop gros). Les `import` entre fichiers
   * sont cherchés à part, dans le dossier du document.
   */
  rootDir: string
  /** Python de l'élève (pour connaître ses modules). null : seuls les modules standard sont connus. */
  getPythonPath: () => Promise<string | null>
  /** Délai maximal d'une requête, en ms. Au-delà : liste vide, l'éditeur reste fluide. */
  requestTimeoutMs?: number
}

export interface DocumentQuery extends CompletionQuery {
  /** Chemin du document (réel, ou fictif pour un programme sans nom). Sert à retrouver ses `import`. */
  documentPath: string
}

export interface LanguageService {
  complete: (query: DocumentQuery) => Promise<CompletionSuggestion[]>
  /** Démarre le serveur à l'avance, pour que la première suggestion soit rapide. */
  warmUp: (documentPath: string) => Promise<void>
  /** Arrête le serveur. Il redémarrera tout seul si on le redemande. */
  stop: () => void
}

interface Session {
  child: ChildProcess
  /** Dossier du document pour lequel ce serveur a été lancé (là où se trouvent les fichiers voisins). */
  documentDir: string
  connection: ProtocolConnection
  /** Le seul document ouvert dans le serveur : celui de l'éditeur. */
  openDocument: { uri: string; version: number; text: string } | null
}

const START_TIMEOUT_MS = 15_000
const DEFAULT_REQUEST_TIMEOUT_MS = 3_000
/** Un serveur qui s'arrête plus de MAX_CRASHES fois en CRASH_WINDOW_MS est mis en pause. */
const MAX_CRASHES = 3
const CRASH_WINDOW_MS = 30_000
const PAUSE_MS = 30_000
/** Après autant de réponses trop lentes d'affilée, le serveur est considéré comme bloqué et relancé. */
const MAX_CONSECUTIVE_TIMEOUTS = 3

/**
 * Réglages de Pyright, réclamés par le serveur (`workspace/configuration`).
 * Pyright ne demande que les sections « python » et « pyright » : les réglages d'analyse
 * sont donc imbriqués dans « python » (sous `analysis`).
 */
function settingsFor(
  section: string | undefined,
  pythonPath: string | null,
  documentDir: string
): unknown {
  if (section !== 'python') return {}
  return {
    ...(pythonPath && { pythonPath }),
    analysis: {
      // Pas de vérification de types : les erreurs sont expliquées par PyLand (étape 6).
      typeCheckingMode: 'off',
      diagnosticMode: 'openFilesOnly',
      // Pas de suggestions qui ajouteraient des `import` tout seuls.
      autoImportCompletions: false,
      useLibraryCodeForTypes: true,
      // Les fichiers à côté du programme de l'élève : `import mon_module` doit fonctionner.
      extraPaths: [documentDir]
    }
  }
}

export function createLanguageService(options: LanguageServiceOptions): LanguageService {
  const timeoutMs = options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS
  let session: Session | null = null
  let starting: Promise<Session | null> | null = null
  let crashes: number[] = []
  let pausedUntil = 0
  let consecutiveTimeouts = 0

  function recordCrash(): void {
    const now = Date.now()
    crashes = crashes.filter((time) => now - time < CRASH_WINDOW_MS)
    crashes.push(now)
    if (crashes.length >= MAX_CRASHES) {
      pausedUntil = now + PAUSE_MS
      crashes = []
    }
  }

  function kill(target: Session): void {
    if (session === target) session = null
    try {
      target.connection.dispose()
    } catch {
      // déjà fermée
    }
    target.child.kill()
  }

  async function startSession(documentDir: string): Promise<Session | null> {
    const pythonPath = await options.getPythonPath().catch(() => null)
    const child = spawn(options.command, [options.serverScript, '--stdio'], {
      env: { ...process.env, ...options.env },
      stdio: ['pipe', 'pipe', 'ignore'],
      windowsHide: true
    })
    // Écrire dans un serveur déjà arrêté provoque une erreur sans gravité.
    child.stdin?.on('error', () => undefined)
    child.on('error', () => undefined)
    if (!child.stdout || !child.stdin) return null

    const connection = createProtocolConnection(
      new StreamMessageReader(child.stdout),
      new StreamMessageWriter(child.stdin)
    )
    const target: Session = { child, documentDir, connection, openDocument: null }

    connection.onRequest('workspace/configuration', (params: { items: { section?: string }[] }) =>
      params.items.map((item) => settingsFor(item.section, pythonPath, documentDir))
    )
    connection.onRequest('client/registerCapability', () => null)
    connection.onRequest('client/unregisterCapability', () => null)
    connection.onRequest('window/workDoneProgress/create', () => null)
    connection.onError(() => undefined)
    connection.onClose(() => undefined)
    child.on('exit', () => {
      if (session === target) {
        session = null
        recordCrash()
      }
      // Les requêtes en attente échouent tout de suite, au lieu d'attendre une réponse qui ne viendra pas.
      try {
        connection.dispose()
      } catch {
        // déjà fermée
      }
    })
    connection.listen()

    const rootUri = pathToFileURL(options.rootDir).href
    const timer = setTimeout(() => target.child.kill(), START_TIMEOUT_MS)
    try {
      await connection.sendRequest(InitializeRequest.type, {
        processId: process.pid,
        rootUri,
        workspaceFolders: [{ uri: rootUri, name: 'PyLand' }],
        capabilities: {
          workspace: { configuration: true },
          textDocument: {
            completion: { completionItem: { snippetSupport: false } }
          }
        }
      })
      await connection.sendNotification(InitializedNotification.type, {})
    } catch {
      recordCrash()
      kill(target)
      return null
    } finally {
      clearTimeout(timer)
    }
    session = target
    return target
  }

  async function ensureSession(documentDir: string): Promise<Session | null> {
    // Autre dossier = autres fichiers voisins : on repart d'un serveur réglé pour ce dossier.
    if (session && session.documentDir !== documentDir) kill(session)
    if (session) return session
    if (starting) {
      const other = await starting
      return other && other.documentDir === documentDir ? other : null
    }
    if (Date.now() < pausedUntil) return null
    starting = startSession(documentDir).finally(() => {
      starting = null
    })
    return starting
  }

  /**
   * Met le serveur à jour avec le texte de l'éditeur. Volontairement synchrone : les messages
   * partent dans l'ordre, donc la requête qui suit voit toujours ce texte, même si deux
   * requêtes s'enchaînent vite.
   */
  function syncDocument(target: Session, path: string, text: string): string {
    const uri = pathToFileURL(path).href
    const send = (promise: Promise<void>): void => void promise.catch(() => undefined)
    const open = target.openDocument

    if (open && open.uri !== uri) {
      send(
        target.connection.sendNotification(DidCloseTextDocumentNotification.type, {
          textDocument: { uri: open.uri }
        })
      )
      target.openDocument = null
    }
    if (!target.openDocument) {
      target.openDocument = { uri, version: 1, text }
      send(
        target.connection.sendNotification(DidOpenTextDocumentNotification.type, {
          textDocument: { uri, languageId: 'python', version: 1, text }
        })
      )
    } else if (target.openDocument.text !== text) {
      target.openDocument.version += 1
      target.openDocument.text = text
      send(
        target.connection.sendNotification(DidChangeTextDocumentNotification.type, {
          textDocument: { uri, version: target.openDocument.version },
          contentChanges: [{ text }]
        })
      )
    }
    return uri
  }

  function toSuggestions(
    result: CompletionItem[] | { items: CompletionItem[] } | null,
    prefix: string
  ): CompletionSuggestion[] {
    const items = Array.isArray(result) ? result : (result?.items ?? [])
    const suggestions: CompletionSuggestion[] = []
    for (const item of items) {
      if (isHiddenName(item.label, prefix)) continue
      const edit = item.textEdit
      const range = edit && 'range' in edit ? edit.range : undefined
      suggestions.push({
        label: item.label,
        kind: item.kind ?? 1,
        insertText: edit?.newText ?? item.insertText ?? item.label,
        ...(item.sortText && { sortText: item.sortText }),
        ...(item.filterText && { filterText: item.filterText }),
        ...(range && {
          range: {
            startLine: range.start.line,
            startColumn: range.start.character,
            endLine: range.end.line,
            endColumn: range.end.character
          }
        })
      })
      if (suggestions.length >= MAX_COMPLETIONS) break
    }
    return suggestions
  }

  async function complete(query: DocumentQuery): Promise<CompletionSuggestion[]> {
    const target = await ensureSession(dirname(query.documentPath))
    if (!target) return []

    // Pas d'attente entre la synchronisation et la requête (voir syncDocument).
    const uri = syncDocument(target, query.documentPath, query.text)
    const cancellation = new CancellationTokenSource()
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      cancellation.cancel()
    }, timeoutMs)
    try {
      const result = await target.connection.sendRequest(
        CompletionRequest.type,
        { textDocument: { uri }, position: { line: query.line, character: query.column } },
        cancellation.token
      )
      consecutiveTimeouts = 0
      return toSuggestions(result, typedPrefix(query.text, query.line, query.column))
    } catch {
      if (timedOut && ++consecutiveTimeouts >= MAX_CONSECUTIVE_TIMEOUTS) {
        consecutiveTimeouts = 0
        kill(target) // serveur bloqué : on repart d'un serveur neuf à la requête suivante
      }
      return []
    } finally {
      clearTimeout(timer)
      cancellation.dispose()
    }
  }

  return {
    complete,

    async warmUp(documentPath) {
      // Une vraie requête : la première analyse (modules standard) est la plus longue.
      await complete({ documentPath, text: 'import math\nmath.', line: 1, column: 5 })
    },

    stop() {
      starting = null
      if (session) kill(session)
    }
  }
}
