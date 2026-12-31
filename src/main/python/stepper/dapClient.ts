import type { Readable, Writable } from 'stream'

/**
 * Client minimal du protocole de débogage (DAP) parlé par debugpy : des messages JSON précédés de
 * `Content-Length: <octets>`. Indépendant de Python et d'Electron.
 */

interface DapMessage {
  type: 'request' | 'response' | 'event'
  event?: string
  body?: unknown
  request_seq?: number
  success?: boolean
  message?: string
}

const HEADER_END = '\r\n\r\n'

/** Découpe un flux d'octets en messages (un message peut arriver en plusieurs morceaux). */
export function createDapDecoder(onMessage: (message: unknown) => void): (chunk: Buffer) => void {
  let buffer = Buffer.alloc(0)
  return (chunk) => {
    buffer = Buffer.concat([buffer, chunk])
    for (;;) {
      const headerEnd = buffer.indexOf(HEADER_END)
      if (headerEnd < 0) return
      const start = headerEnd + HEADER_END.length
      const length = /Content-Length: *(\d+)/i.exec(buffer.toString('ascii', 0, headerEnd))
      if (!length) {
        buffer = buffer.subarray(start) // en-tête inconnu : on passe au suivant
        continue
      }
      const end = start + Number(length[1])
      if (buffer.length < end) return
      const text = buffer.toString('utf8', start, end)
      buffer = buffer.subarray(end)
      let message: unknown
      try {
        message = JSON.parse(text)
      } catch {
        continue
      }
      onMessage(message)
    }
  }
}

export function encodeDapMessage(message: object): Buffer {
  const body = Buffer.from(JSON.stringify(message), 'utf8')
  return Buffer.concat([Buffer.from(`Content-Length: ${body.length}${HEADER_END}`, 'ascii'), body])
}

export interface DapClient {
  /** Envoie une demande et attend sa réponse ; échoue après `timeoutMs`, ou si la liaison est fermée. */
  request: (command: string, args?: object, timeoutMs?: number) => Promise<unknown>
  /** À appeler quand la liaison est perdue : les demandes en attente échouent. */
  close: () => void
}

const DEFAULT_TIMEOUT_MS = 10_000

export function createDapClient(
  input: Readable,
  output: Writable,
  onEvent: (event: string, body: unknown) => void
): DapClient {
  let seq = 0
  let closed = false
  const pending = new Map<
    number,
    { resolve: (body: unknown) => void; reject: (error: Error) => void }
  >()

  input.on(
    'data',
    createDapDecoder((raw) => {
      const message = raw as DapMessage
      if (message.type === 'event' && message.event) onEvent(message.event, message.body)
      if (message.type !== 'response' || message.request_seq === undefined) return
      const waiting = pending.get(message.request_seq)
      if (message.success) waiting?.resolve(message.body)
      else waiting?.reject(new Error(message.message ?? 'Demande refusée par debugpy.'))
    })
  )
  output.on('error', () => undefined) // liaison coupée : signalé par `close`

  return {
    request: (command, args = {}, timeoutMs = DEFAULT_TIMEOUT_MS) =>
      new Promise((resolve, reject) => {
        if (closed) {
          reject(new Error('Liaison avec debugpy fermée.'))
          return
        }
        const id = ++seq
        const settle = (): void => {
          clearTimeout(timer)
          pending.delete(id)
        }
        const timer = setTimeout(() => {
          pending.delete(id)
          reject(new Error(`debugpy ne répond pas (${command}).`))
        }, timeoutMs)
        pending.set(id, {
          resolve: (body) => {
            settle()
            resolve(body)
          },
          reject: (error) => {
            settle()
            reject(error)
          }
        })
        output.write(encodeDapMessage({ seq: id, type: 'request', command, arguments: args }))
      }),
    close: () => {
      closed = true
      for (const waiting of [...pending.values()]) {
        waiting.reject(new Error('Liaison avec debugpy fermée.'))
      }
    }
  }
}
