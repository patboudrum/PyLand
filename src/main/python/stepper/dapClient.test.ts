import { PassThrough } from 'stream'
import { describe, expect, it } from 'vitest'
import { createDapClient, createDapDecoder, encodeDapMessage } from './dapClient'

describe('createDapDecoder', () => {
  it('reconstitue des messages coupés n’importe où, accents compris', () => {
    const received: unknown[] = []
    const decode = createDapDecoder((m) => received.push(m))
    const bytes = Buffer.concat([
      encodeDapMessage({ nom: 'Léa' }),
      encodeDapMessage({ valeur: '€' })
    ])
    for (const byte of bytes) decode(Buffer.from([byte]))
    expect(received).toEqual([{ nom: 'Léa' }, { valeur: '€' }])
  })

  it('lit plusieurs messages arrivés d’un coup et écarte un contenu illisible', () => {
    const received: unknown[] = []
    const decode = createDapDecoder((m) => received.push(m))
    decode(
      Buffer.concat([
        encodeDapMessage({ a: 1 }),
        Buffer.from('Content-Length: 3\r\n\r\n{x}'),
        encodeDapMessage({ b: 2 })
      ])
    )
    expect(received).toEqual([{ a: 1 }, { b: 2 }])
  })
})

describe('createDapClient', () => {
  it('associe chaque réponse à sa demande et transmet les événements', async () => {
    const input = new PassThrough()
    const events: string[] = []
    const client = createDapClient(input, new PassThrough(), (event) => events.push(event))
    const first = client.request('un')
    const second = client.request('deux')
    input.write(encodeDapMessage({ type: 'event', event: 'stopped' }))
    input.write(encodeDapMessage({ type: 'response', request_seq: 2, success: true, body: 'b' }))
    input.write(
      encodeDapMessage({ type: 'response', request_seq: 1, success: false, message: 'non' })
    )
    expect(await second).toBe('b')
    await expect(first).rejects.toThrow('non')
    expect(events).toEqual(['stopped'])
  })

  it('n’attend jamais sans fin : délai dépassé ou liaison fermée', async () => {
    const client = createDapClient(new PassThrough(), new PassThrough(), () => undefined)
    await expect(client.request('lent', {}, 20)).rejects.toThrow('ne répond pas')
    const waiting = client.request('coupé')
    client.close()
    await expect(waiting).rejects.toThrow('fermée')
    await expect(client.request('après')).rejects.toThrow('fermée')
  })
})
