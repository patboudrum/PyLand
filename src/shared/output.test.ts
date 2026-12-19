import { describe, expect, it } from 'vitest'
import { appendOutput, type OutputChunk } from './output'

describe('appendOutput', () => {
  it('ajoute un premier morceau', () => {
    const r = appendOutput([], { stream: 'stdout', text: 'a' })
    expect(r).toEqual({ chunks: [{ stream: 'stdout', text: 'a' }], truncated: false })
  })

  it('fusionne les morceaux consécutifs du même flux', () => {
    let chunks: OutputChunk[] = []
    for (const t of ['a', 'b', 'c'])
      chunks = appendOutput(chunks, { stream: 'stdout', text: t }).chunks
    expect(chunks).toEqual([{ stream: 'stdout', text: 'abc' }])
  })

  it('garde l’ordre quand les flux alternent', () => {
    let chunks: OutputChunk[] = []
    chunks = appendOutput(chunks, { stream: 'stdout', text: 'a' }).chunks
    chunks = appendOutput(chunks, { stream: 'stderr', text: 'b' }).chunks
    chunks = appendOutput(chunks, { stream: 'stdout', text: 'c' }).chunks
    expect(chunks.map((c) => c.stream)).toEqual(['stdout', 'stderr', 'stdout'])
  })

  it('ne modifie pas le tableau reçu', () => {
    const before: OutputChunk[] = [{ stream: 'stdout', text: 'a' }]
    appendOutput(before, { stream: 'stdout', text: 'b' })
    expect(before).toEqual([{ stream: 'stdout', text: 'a' }])
  })

  it('supprime le début quand la limite est dépassée', () => {
    const r = appendOutput(
      [{ stream: 'stdout', text: '12345' }],
      { stream: 'stdout', text: '678' },
      6
    )
    expect(r.truncated).toBe(true)
    expect(r.chunks).toEqual([{ stream: 'stdout', text: '345678' }])
  })

  it('supprime des morceaux entiers si nécessaire', () => {
    const start: OutputChunk[] = [
      { stream: 'stdout', text: 'aaaa' },
      { stream: 'stderr', text: 'bb' }
    ]
    const r = appendOutput(start, { stream: 'stdout', text: 'cccc' }, 6)
    expect(r.truncated).toBe(true)
    expect(r.chunks).toEqual([
      { stream: 'stderr', text: 'bb' },
      { stream: 'stdout', text: 'cccc' }
    ])
  })

  it('reste sous la limite avec un énorme morceau unique', () => {
    const r = appendOutput([], { stream: 'stdout', text: 'x'.repeat(1000) }, 100)
    expect(r.chunks[0].text.length).toBe(100)
    expect(r.truncated).toBe(true)
  })

  it('ne signale pas de troncature pile à la limite', () => {
    const r = appendOutput(
      [{ stream: 'stdout', text: 'abc' }],
      { stream: 'stdout', text: 'def' },
      6
    )
    expect(r.truncated).toBe(false)
  })
})
