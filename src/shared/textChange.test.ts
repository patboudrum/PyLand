import { describe, expect, it } from 'vitest'
import { textChange } from './textChange'

const apply = (before: string, after: string): string => {
  const change = textChange(before, after)
  return change ? before.slice(0, change.start) + change.text + before.slice(change.end) : before
}

describe('textChange', () => {
  it('ne touche que la partie différente', () => {
    expect(textChange('a\nb\nc\n', 'a\nB\nc\n')).toEqual({ start: 2, end: 3, text: 'B' })
    expect(textChange('ab', 'ab')).toBeNull()
  })
  it.each([
    ['', 'x'],
    ['x', ''],
    ['aaa', 'aa'],
    ['aa', 'aaaa'],
    ['a\r\nb', 'a\r\n\r\nb'],
    ['x🐍y', 'x🐙y'],
    ['début fin', 'début milieu fin']
  ])('donne le nouveau texte (%j → %j)', (before, after) => {
    expect(apply(before, after)).toBe(after)
  })
  it('ne coupe ni un emoji ni un retour à la ligne', () => {
    expect(textChange('x🐍y', 'x🐙y')).toEqual({ start: 1, end: 3, text: '🐙' })
    expect(textChange('a\r\nb', 'a\rb')!.start).toBe(1)
  })
})
