import { spawn, type ChildProcess } from 'child_process'
import { dirname } from 'path'
import { pathToFileURL } from 'url'
import {
  CancellationTokenSource,
  CompletionRequest,
  CompletionResolveRequest,
  DidChangeTextDocumentNotification,
  DidCloseTextDocumentNotification,
  DidOpenTextDocumentNotification,
  InitializeRequest,
  HoverRequest,
  InitializedNotification,
  SignatureHelpRequest,
  StreamMessageReader,
  StreamMessageWriter,
  createProtocolConnection,
  type CancellationToken,
  type CompletionItem,
  type Hover,
  type MarkupContent,
  type SignatureHelp,
  type ProtocolConnection
} from 'vscode-languageserver-protocol/node'
import {
  MAX_COMPLETIONS,
  isHiddenName,
  typedPrefix,
  type CompletionDetail,
  type CompletionQuery,
  type CompletionSuggestion,
  type HoverInfo,
  type SignatureHelpInfo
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
  /** Bibliothèques livrées avec PyLand, que le programme de l'élève peut importer. */
  librariesDir?: string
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
  /** Détail (type, explication) d'une suggestion de la dernière liste renvoyée par `complete`. */
  resolve: (id: number) => Promise<CompletionDetail | null>
  /** Infobulle du nom situé à la position donnée (null s'il n'y a rien à dire). */
  hover: (query: DocumentQuery) => Promise<HoverInfo | null>
  /** Paramètres de la fonction dont l'élève est en train de saisir les arguments. */
  signatureHelp: (query: DocumentQuery) => Promise<SignatureHelpInfo | null>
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
  extraPaths: string[]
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
      extraPaths
    }
  }
}

/** Texte (ou Markdown) d'une documentation du protocole de langage. */
function markupToString(value: string | MarkupContent | undefined): string | undefined {
  const text = typeof value === 'string' ? value : value?.value
  return text?.trim() ? text : undefined
}

function toHoverInfo(hover: Hover | null): HoverInfo | null {
  if (!hover) return null
  const contents = hover.contents
  // Le contenu peut être un texte, un bloc de code `{ language, value }`, ou une liste de ces éléments.
  const parts = Array.isArray(contents) ? contents : [contents]
  const markdown = parts
    .map((part) =>
      typeof part === 'string'
        ? part
        : 'language' in part
          ? '```' + part.language + '\n' + part.value + '\n```'
          : part.value
    )
    .filter((text) => text.trim())
    .join('\n\n')
  if (!markdown) return null
  const range = hover.range
  return {
    markdown,
    ...(range && {
      range: {
        startLine: range.start.line,
        startColumn: range.start.character,
        endLine: range.end.line,
        endColumn: range.end.character
      }
    })
  }
}

function toSignatureHelpInfo(help: SignatureHelp | null): SignatureHelpInfo | null {
  if (!help || help.signatures.length === 0) return null
  const activeSignature = help.activeSignature ?? 0
  return {
    signatures: help.signatures.map((signature) => ({
      label: signature.label,
      ...(markupToString(signature.documentation) && {
        documentation: markupToString(signature.documentation)
      }),
      parameters: (signature.parameters ?? []).map((parameter) => ({
        label: parameter.label,
        ...(markupToString(parameter.documentation) && {
          documentation: markupToString(parameter.documentation)
        })
      })),
      ...(signature.activeParameter != null && { activeParameter: signature.activeParameter })
    })),
    activeSignature,
    // Selon le protocole, le paramètre actif de la signature l'emporte sur celui de l'ensemble
    // (Pyright met dans ce dernier un nombre sans signification).
    activeParameter: help.signatures[activeSignature]?.activeParameter ?? help.activeParameter ?? 0
  }
}

export function createLanguageService(options: LanguageServiceOptions): LanguageService {
  const timeoutMs = options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS
  let session: Session | null = null
  let starting: Promise<Session | null> | null = null
  let crashes: number[] = []
  let pausedUntil = 0
  let consecutiveTimeouts = 0
  /** Les suggestions de la dernière liste, telles que Pyright les a envoyées (pour en demander le détail). */
  const lastItems = new Map<number, CompletionItem>()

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

    // Les fichiers à côté du programme de l'élève (`import mon_module` doit fonctionner), puis les
    // bibliothèques de PyLand : le même ordre que Python.
    const extraPaths = [documentDir, ...(options.librariesDir ? [options.librariesDir] : [])]
    connection.onRequest('workspace/configuration', (params: { items: { section?: string }[] }) =>
      params.items.map((item) => settingsFor(item.section, pythonPath, extraPaths))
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
            completion: {
              completionItem: {
                snippetSupport: false,
                documentationFormat: ['markdown', 'plaintext']
              }
            },
            hover: { contentFormat: ['markdown', 'plaintext'] },
            signatureHelp: {
              signatureInformation: {
                documentationFormat: ['markdown', 'plaintext'],
                parameterInformation: { labelOffsetSupport: true },
                activeParameterSupport: true
              }
            }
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
    lastItems.clear()
    for (const item of items) {
      if (isHiddenName(item.label, prefix)) continue
      const edit = item.textEdit
      const range = edit && 'range' in edit ? edit.range : undefined
      const id = suggestions.length
      lastItems.set(id, item)
      suggestions.push({
        id,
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

  /**
   * Envoie une requête sur le document de l'élève. Toute défaillance (serveur absent, trop lent,
   * erreur) donne `empty` : l'éditeur ne doit jamais attendre ni afficher d'erreur à cause de Pyright.
   */
  async function request<T>(
    query: DocumentQuery,
    empty: T,
    send: (connection: ProtocolConnection, uri: string, token: CancellationToken) => Promise<T>
  ): Promise<T> {
    const target = await ensureSession(dirname(query.documentPath))
    if (!target) return empty

    // Pas d'attente entre la synchronisation et la requête (voir syncDocument).
    const uri = syncDocument(target, query.documentPath, query.text)
    const cancellation = new CancellationTokenSource()
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      cancellation.cancel()
    }, timeoutMs)
    try {
      const result = await send(target.connection, uri, cancellation.token)
      consecutiveTimeouts = 0
      return result
    } catch {
      if (timedOut && ++consecutiveTimeouts >= MAX_CONSECUTIVE_TIMEOUTS) {
        consecutiveTimeouts = 0
        kill(target) // serveur bloqué : on repart d'un serveur neuf à la requête suivante
      }
      return empty
    } finally {
      clearTimeout(timer)
      cancellation.dispose()
    }
  }

  const positionOf = (query: DocumentQuery): { line: number; character: number } => ({
    line: query.line,
    character: query.column
  })

  function complete(query: DocumentQuery): Promise<CompletionSuggestion[]> {
    return request<CompletionSuggestion[]>(query, [], async (connection, uri, token) => {
      const result = await connection.sendRequest(
        CompletionRequest.type,
        { textDocument: { uri }, position: positionOf(query) },
        token
      )
      return toSuggestions(result, typedPrefix(query.text, query.line, query.column))
    })
  }

  function hover(query: DocumentQuery): Promise<HoverInfo | null> {
    return request<HoverInfo | null>(query, null, async (connection, uri, token) => {
      const result = await connection.sendRequest(
        HoverRequest.type,
        { textDocument: { uri }, position: positionOf(query) },
        token
      )
      return toHoverInfo(result)
    })
  }

  function signatureHelp(query: DocumentQuery): Promise<SignatureHelpInfo | null> {
    return request<SignatureHelpInfo | null>(query, null, async (connection, uri, token) => {
      const result = await connection.sendRequest(
        SignatureHelpRequest.type,
        { textDocument: { uri }, position: positionOf(query) },
        token
      )
      return toSignatureHelpInfo(result)
    })
  }

  async function resolve(id: number): Promise<CompletionDetail | null> {
    const item = lastItems.get(id)
    const target = session
    if (!item || !target) return null
    const cancellation = new CancellationTokenSource()
    const timer = setTimeout(() => cancellation.cancel(), timeoutMs)
    try {
      const resolved = await target.connection.sendRequest(
        CompletionResolveRequest.type,
        item,
        cancellation.token
      )
      const documentation = markupToString(resolved.documentation)
      return {
        ...(resolved.detail && { detail: resolved.detail }),
        ...(documentation && { documentation })
      }
    } catch {
      return null
    } finally {
      clearTimeout(timer)
      cancellation.dispose()
    }
  }

  return {
    complete,
    resolve,
    hover,
    signatureHelp,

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
