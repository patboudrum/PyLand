import { describe, expect, it } from 'vitest'
import { design, element, grid, randomDesign } from './designer.testkit'
import { allElements, type Design } from './design'
import type { DesignPart } from './partLines'
import { linesOfPart, newProgram, ZONE_END, ZONE_START } from './program'

const write = (d: Design): string => {
  const result = newProgram(d)
  if (result.status !== 'ok') throw new Error(JSON.stringify(result.problems))
  return result.code
}
/** Le texte des lignes allumées. */
const lit = (code: string, part: DesignPart): string[] => {
  const lines = code.split(/\r\n|\r|\n/)
  return linesOfPart(code, part).map((line) => lines[line - 1])
}
const named = (name: string): DesignPart => ({ kind: 'element', name })

describe('lignes d’une partie du dessin', () => {
  const taille = { variable: 'taille' }
  const code = write(
    design('tkinter', [], {
      window: {
        title: 'Essai',
        size: { width: 300, height: 200 },
        grid: grid(
          [
            element('radio', 'petite', {}, { text: 'P', ...taille, value: 'p', checked: true }),
            element(
              'radio',
              'grande',
              { row: 1 },
              { text: 'G', ...taille, value: 'g', checked: false }
            ),
            element('label', 'message', { row: 2 }, { text: 'petite' })
          ],
          { columns: { 0: 1, 1: 2 } }
        )
      }
    })
  )

  it('allume la création et la place, sans les textes qui portent le même nom', () => {
    expect(lit(code, named('message'))).toEqual([
      'message = tk.Label(fenetre, text="petite")',
      'message.grid(row=2, column=0)'
    ])
  })
  it('allume la variable pour chaque choix du groupe', () => {
    expect(lit(code, named('petite'))[0]).toBe('taille = tk.StringVar(value="p")')
    expect(lit(code, named('grande'))).toEqual([
      'taille = tk.StringVar(value="p")',
      'grande = tk.Radiobutton(fenetre, text="G", variable=taille, value="g")',
      'grande.grid(row=1, column=0)'
    ])
  })
  it('allume la fenêtre, ou seulement une colonne', () => {
    expect(lit(code, null)).toEqual([
      'fenetre = tk.Tk()',
      'fenetre.title("Essai")',
      'fenetre.geometry("300x200")',
      'fenetre.grid_columnconfigure(0, weight=1)',
      'fenetre.grid_columnconfigure(1, weight=2)'
    ])
    expect(lit(code, { kind: 'track', axis: 'column', index: 1, container: null })).toEqual([
      'fenetre.grid_columnconfigure(1, weight=2)'
    ])
    expect(lit(code, { kind: 'track', axis: 'row', index: 1, container: null })).toEqual([])
  })
  it('allume la ligne d’un cadre, pas celle de la fenêtre', () => {
    const inner = grid([], { rows: { 0: 3 } })
    const window = {
      title: '',
      size: null,
      grid: grid([element('frame', 'c', {}, {}, inner)], { rows: { 0: 1 } })
    }
    const both = write(design('tkinter', [], { window }))
    const row = (container: string | null): DesignPart => ({
      kind: 'track',
      axis: 'row',
      index: 0,
      container
    })
    expect(lit(both, row('c'))).toEqual(['c.grid_rowconfigure(0, weight=3)'])
    expect(lit(both, row(null))).toEqual(['fenetre.grid_rowconfigure(0, weight=1)'])
  })
  it('allume toute une création écrite sur plusieurs lignes, même retouchée à la main', () => {
    const edited = [
      'import customtkinter as ctk',
      'x = 1',
      ZONE_START,
      'ctk.set_appearance_mode("dark")',
      'fenetre = ctk.CTk()',
      'volume = ctk.CTkSlider(',
      '    fenetre, from_=0,',
      '',
      '    to=10',
      ')',
      'volume.grid(row=0, column=0)',
      'fenetre.title("Son")',
      'volume.set(3)',
      ZONE_END,
      'volume.set(5)'
    ]
    for (const newline of ['\n', '\r\n']) {
      const text = edited.join(newline)
      expect(linesOfPart(text, named('volume'))).toEqual([6, 7, 8, 9, 10, 11, 13])
      expect(linesOfPart(text, null)).toEqual([4, 5, 12])
    }
  })
  it('ne donne rien sans zone, pour une zone incomprise ou un nom inconnu', () => {
    expect(linesOfPart('fenetre = 1', null)).toEqual([])
    expect(linesOfPart(`${ZONE_START}\nfenetre = tk.Tk(\n${ZONE_END}`, null)).toEqual([])
    expect(linesOfPart(code, named('absent'))).toEqual([])
  })
  it('couvre toute la zone, chaque ligne appartenant à une partie', () => {
    for (let seed = 0; seed < 100; seed++) {
      const d = randomDesign(seed % 2 ? 'tkinter' : 'customtkinter', seed)
      const text = write(d)
      const parts = [null, ...allElements(d.window.grid).map((e) => named(e.name))]
      const found = new Set(parts.flatMap((part) => linesOfPart(text, part)))
      const lines = text.split('\n')
      const from = lines.indexOf(ZONE_START) + 1
      const expected = lines.flatMap((line, i) =>
        i >= from && i < lines.lastIndexOf(ZONE_END) && line !== '' ? [i + 1] : []
      )
      expect([...found].sort((a, b) => a - b)).toEqual(expected)
    }
  })
})
