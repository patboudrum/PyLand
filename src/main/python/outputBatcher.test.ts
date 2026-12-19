import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createOutputBatcher } from './outputBatcher'
import type { OutputStream } from '../../shared/run'

describe('createOutputBatcher', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  function setup(): {
    sent: [OutputStream, string][]
    batcher: ReturnType<typeof createOutputBatcher>
  } {
    const sent: [OutputStream, string][] = []
    const batcher = createOutputBatcher((stream, text) => sent.push([stream, text]), 30)
    return { sent, batcher }
  }

  it('n’envoie rien avant la fin du délai, puis tout en un seul envoi', () => {
    const { sent, batcher } = setup()
    batcher.push('stdout', 'a')
    batcher.push('stdout', 'b')
    expect(sent).toEqual([])
    vi.advanceTimersByTime(30)
    expect(sent).toEqual([['stdout', 'ab']])
  })

  it('garde l’ordre entre stdout et stderr', () => {
    const { sent, batcher } = setup()
    batcher.push('stdout', 'a')
    batcher.push('stderr', 'b')
    batcher.push('stdout', 'c')
    vi.advanceTimersByTime(30)
    expect(sent).toEqual([
      ['stdout', 'a'],
      ['stderr', 'b'],
      ['stdout', 'c']
    ])
  })

  it('flush() envoie tout de suite, et le minuteur ne renvoie rien ensuite', () => {
    const { sent, batcher } = setup()
    batcher.push('stdout', 'a')
    batcher.flush()
    expect(sent).toEqual([['stdout', 'a']])
    vi.advanceTimersByTime(100)
    expect(sent).toHaveLength(1)
  })

  it('flush() sans rien en attente ne fait rien', () => {
    const { sent, batcher } = setup()
    batcher.flush()
    expect(sent).toEqual([])
  })

  it('recommence un nouveau lot après un envoi', () => {
    const { sent, batcher } = setup()
    batcher.push('stdout', 'a')
    vi.advanceTimersByTime(30)
    batcher.push('stdout', 'b')
    vi.advanceTimersByTime(30)
    expect(sent).toEqual([
      ['stdout', 'a'],
      ['stdout', 'b']
    ])
  })
})
