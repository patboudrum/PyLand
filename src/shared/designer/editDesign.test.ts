import { describe, expect, it } from 'vitest'
import { LIBRARIES } from './catalog'
import { checkDesign } from './checkDesign'
import {
  allElements,
  type Design,
  type DesignElement,
  type DesignLibrary,
  type ElementKind
} from './design'
import { design, element, grid, randomDesign } from './designer.testkit'
import {
  addElement,
  containerOf,
  emptyDesign,
  findElement,
  gridOf,
  gridSize,
  insertTrack,
  isFree,
  MAX_TRACKS,
  moveElement,
  lostNames,
  removeElement,
  removeTrack,
  renameElement,
  setPlace,
  setSetting,
  setStretch,
  setWindow
} from './editDesign'
import { linesUsing, newProgram, outsideNames, readDesign, ZONE_END, ZONE_START } from './program'

const label = (name: string, place = {}): DesignElement =>
  element('label', name, place, { text: '' })
const add = (d: Design, kind: ElementKind, row: number, used: string[] = []): Design => {
  const result = addElement(d, kind, row, 0, used)
  if (!result) throw new Error('case prise')
  return result.design
}
const names = (d: Design): string[] => d.window.grid.children.map((e) => e.name)
const places = (d: Design | null): number[][] =>
  (d?.window.grid.children ?? []).map(({ place: p }) => [p.row, p.column, p.rowSpan, p.columnSpan])

describe('ajouter', () => {
  it.each<DesignLibrary>(['tkinter', 'customtkinter'])(
    'chaque élément de la palette donne un programme valide (%s)',
    (library) => {
      let drawn = emptyDesign(library)
      Object.keys(LIBRARIES[library].elements).forEach((kind, i) => {
        drawn = add(drawn, kind as ElementKind, 2 * i)
        drawn = add(drawn, kind as ElementKind, 2 * i + 1)
      })
      const program = newProgram(drawn)
      if (program.status !== 'ok') throw new Error(JSON.stringify(program.problems))
      expect(readDesign(program.code)).toEqual({ status: 'ok', design: drawn })
    }
  )

  it('choisit un nom libre, aussi dans le code de l’élève', () => {
    const drawn = add(add(emptyDesign('tkinter'), 'button', 0), 'button', 1, ['bouton2'])
    expect(names(drawn)).toEqual(['bouton1', 'bouton3'])
  })

  it('met les choix uniques dans le même groupe, un seul coché', () => {
    const drawn = add(add(emptyDesign('tkinter'), 'radio', 0), 'radio', 1)
    expect(drawn.window.grid.children.map((e) => e.settings)).toEqual([
      { text: 'Option 1', variable: 'choix', value: 'Option 1', checked: true },
      { text: 'Option 2', variable: 'choix', value: 'Option 2', checked: false }
    ])
  })

  it('refuse une case prise ou trop loin', () => {
    const drawn = design('tkinter', [label('a', { columnSpan: 2 })])
    expect(addElement(drawn, 'button', 0, 1)).toBeNull()
    expect(addElement(drawn, 'button', MAX_TRACKS, 0)).toBeNull()
  })
})

describe('déplacer', () => {
  const drawn = design('tkinter', [label('a', { columnSpan: 2 }), label('b', { row: 1 })])
  it('vers une case libre, même si elle touche son ancienne place', () => {
    expect(places(moveElement(drawn, 'a', 0, 1))[0]).toEqual([0, 1, 1, 2])
  })
  it('refuse une case prise ou hors de la grille', () => {
    expect(moveElement(drawn, 'a', 1, 0)).toBeNull()
    expect(moveElement(drawn, 'b', -1, 0)).toBeNull()
    expect(moveElement(drawn, 'absent', 5, 5)).toBeNull()
  })
  it('reste dans son cadre', () => {
    const inside = design('tkinter', [
      label('x', { row: 3 }),
      element('frame', 'c', {}, {}, grid([label('y')]))
    ])
    const moved = moveElement(inside, 'y', 3, 0)!
    expect(findElement(moved.window.grid, 'y')!.place.row).toBe(3)
    expect(places(moved)).toEqual(places(inside))
  })
})

describe('les cadres', () => {
  const frame = (name: string, children: DesignElement[] = [], place = {}): DesignElement =>
    element('frame', name, place, {}, grid(children))
  // « dehors » contient « dedans », qui contient « x ».
  const nested = design('tkinter', [
    frame('dehors', [frame('dedans', [label('x')]), label('y', { row: 1 })]),
    label('z', { column: 1, columnSpan: 2, padX: 7 })
  ])
  const inside = (d: Design | null, container: string | null): string[] =>
    gridOf(d!, container)!.children.map((e) => e.name)

  it('dit où se trouve un élément', () => {
    expect(['x', 'dedans', 'dehors', 'absent'].map((name) => containerOf(nested, name))).toEqual([
      'dedans',
      'dehors',
      null,
      null
    ])
    expect(gridOf(nested, 'x')).toBeNull()
    expect(gridOf(nested, 'absent')).toBeNull()
  })
  it('ajoute dans un cadre imbriqué, si la case est libre', () => {
    const added = addElement(nested, 'button', 1, 0, [], 'dedans')!
    expect(inside(added.design, 'dedans')).toEqual(['x', 'bouton1'])
    expect(addElement(nested, 'button', 0, 0, [], 'dedans')).toBeNull()
    expect(addElement(nested, 'button', 5, 5, [], 'x')).toBeNull()
  })
  it('fait entrer et sortir un élément, avec ses réglages de place', () => {
    const entered = moveElement(nested, 'z', 1, 0, 'dedans')!
    expect(inside(entered, 'dedans')).toEqual(['x', 'z'])
    expect(findElement(entered.window.grid, 'z')!.place).toMatchObject({ columnSpan: 2, padX: 7 })
    expect(inside(entered, null)).toEqual(['dehors'])
    expect(inside(moveElement(nested, 'x', 4, 0, null), null)).toEqual(['dehors', 'z', 'x'])
    expect(moveElement(nested, 'z', 0, 0, 'dedans')).toBeNull()
  })
  it('déplace un cadre avec son contenu, mais jamais dans lui-même', () => {
    const out = moveElement(nested, 'dedans', 4, 0, null)
    expect(inside(out, null)).toEqual(['dehors', 'z', 'dedans'])
    expect(inside(out, 'dedans')).toEqual(['x'])
    expect(moveElement(nested, 'dehors', 3, 0, 'dedans')).toBeNull()
    expect(moveElement(nested, 'dehors', 3, 0, 'dehors')).toBeNull()
  })
  it('agit sur les lignes et les colonnes du cadre seulement', () => {
    const row = insertTrack(nested, 'row', 1, 'dehors')!
    expect(findElement(row.window.grid, 'y')!.place.row).toBe(2)
    expect(places(row)).toEqual(places(nested))
    expect(removeTrack(row, 'row', 1, 'dehors')).toEqual(nested)
    expect(removeTrack(nested, 'row', 0, 'dehors')).toBeNull()
    const wide = setStretch(nested, 'column', 0, 2, 'dedans')!
    expect(gridOf(wide, 'dedans')!.columns).toEqual({ 0: 2 })
    expect(wide.window.grid.columns).toEqual({})
  })
  it('donne un programme relu à l’identique, quels que soient les déplacements', () => {
    let moves = 0
    for (let seed = 0; seed < 150; seed++) {
      let drawn = randomDesign(seed % 2 ? 'tkinter' : 'customtkinter', seed)
      const all = allElements(drawn.window.grid)
      const containers = [null, ...all.filter((e) => e.grid).map((e) => e.name)]
      all.forEach(({ name }, i) => {
        const next = moveElement(drawn, name, 10 + i, 0, containers[(seed + i) % containers.length])
        if (!next) return
        moves += 1
        expect(allElements(next.window.grid)).toHaveLength(all.length)
        drawn = next
      })
      const program = newProgram(drawn)
      if (program.status !== 'ok') throw new Error(`${seed} ${JSON.stringify(program.problems)}`)
      expect(readDesign(program.code), `graine ${seed}`).toEqual({ status: 'ok', design: drawn })
    }
    expect(moves).toBeGreaterThan(300)
  })
})

describe('supprimer', () => {
  const radio = (name: string, row: number, checked: boolean): DesignElement =>
    element('radio', name, { row }, { text: '', variable: 'v', value: name, checked })
  it('coche un autre choix si celui qui part était coché', () => {
    const drawn = removeElement(design('tkinter', [radio('a', 0, true), radio('b', 1, false)]), 'a')
    expect(drawn.window.grid.children[0].settings.checked).toBe(true)
    expect(checkDesign(drawn)).toEqual([])
  })
  it('dit quels noms disparaissent du programme', () => {
    const lost = (d: Design, name: string): string[] => lostNames(d, removeElement(d, name))
    const two = design('tkinter', [radio('a', 0, true), radio('b', 1, false)])
    expect(lost(two, 'a')).toEqual(['a'])
    expect(lost(removeElement(two, 'a'), 'b')).toEqual(['b', 'v'])
    const frame = design('tkinter', [element('frame', 'c', {}, {}, grid([label('d')]))])
    expect(lost(frame, 'c')).toEqual(['c', 'd'])
  })
})

describe('lignes et colonnes', () => {
  const drawn: Design = {
    ...design('tkinter'),
    window: {
      title: '',
      size: null,
      grid: grid([label('a', { columnSpan: 3 }), label('b', { row: 1, column: 1 })], {
        columns: { 1: 2 }
      })
    }
  }
  it('insère une colonne : les suivantes avancent, un élément étalé s’agrandit', () => {
    const next = insertTrack(drawn, 'column', 1)!
    expect(places(next)).toEqual([
      [0, 0, 1, 4],
      [1, 2, 1, 1]
    ])
    expect(next.window.grid.columns).toEqual({ 2: 2 })
    expect(removeTrack(next, 'column', 1)).toEqual(drawn)
  })
  it('refuse de retirer une ligne occupée', () => {
    expect(removeTrack(drawn, 'row', 1)).toBeNull()
    expect(removeTrack(drawn, 'column', 1)).toBeNull()
    expect(removeTrack(drawn, 'column', 2)).not.toBeNull()
  })
  it('compte les lignes et les colonnes, poids compris', () => {
    expect(gridSize(grid())).toEqual({ rows: 0, columns: 0 })
    expect(gridSize(drawn.window.grid)).toEqual({ rows: 2, columns: 3 })
    expect(gridSize(grid([], { rows: { 4: 1 } }))).toEqual({ rows: 5, columns: 0 })
  })
  it('garde un dessin valide, quel que soit le geste', () => {
    for (let seed = 0; seed < 200; seed++) {
      const start = randomDesign('customtkinter', seed)
      for (const axis of ['row', 'column'] as const)
        for (let i = 0; i < 4; i++)
          for (const next of [insertTrack(start, axis, i), removeTrack(start, axis, i)])
            if (next) expect(checkDesign(next), `graine ${seed}`).toEqual([])
      for (const { name } of start.window.grid.children)
        expect(checkDesign(removeElement(start, name)), `graine ${seed}`).toEqual([])
    }
  })
  it('isFree tient compte des lignes étalées', () => {
    const place = { row: 1, column: 0, rowSpan: 1, columnSpan: 1 }
    expect(isFree(grid([label('a', { rowSpan: 2 })]), place)).toBe(false)
    expect(isFree(grid([label('a', { rowSpan: 2 })]), place, 'a')).toBe(true)
  })
})

describe('le code de l’élève autour de la zone', () => {
  const code = [
    'import tkinter as tk', // 1
    '# champ', // 2
    'def dire():', // 3
    '    texte = "champ"', // 4
    '    print(f"Bonjour {champ.get()}")', // 5
    '    autre.champ = champ2', // 6
    '    message.config(text="""', // 7
    'champ', // 8
    '""" + champ.get())', // 9
    ZONE_START, // 10
    'fenetre = tk.Tk()', // 11
    'champ = tk.Entry(fenetre)', // 12
    ZONE_END, // 13
    'champ.focus()', // 14
    'fenetre.mainloop()' // 15
  ]
  it.each(['\n', '\r\n'])('donne les lignes qui utilisent un nom (%j)', (newline) => {
    expect(linesUsing(code.join(newline), ['champ'])).toEqual([5, 9, 14])
    expect(linesUsing(code.join(newline), ['message', 'champ2'])).toEqual([6, 7])
    expect(linesUsing(code.join(newline), ['bouton'])).toEqual([])
  })
  it('donne les noms créés en dehors de la zone', () => {
    expect(outsideNames(code.join('\n'))).toEqual(['dire'])
  })
})

describe('propriétés', () => {
  const radio = (name: string, row: number, variable: string, checked: boolean): DesignElement =>
    element('radio', name, { row }, { text: '', variable, value: name, checked })
  const checked = (d: Design): string[] =>
    d.window.grid.children.filter((e) => e.settings.checked).map((e) => e.name)

  it('change un réglage, ou le retire', () => {
    const drawn = design('tkinter', [label('a'), label('b', { row: 1 })])
    const red = setSetting(drawn, 'a', 'textColor', 'red')
    expect(red.window.grid.children.map((e) => e.settings)).toEqual([
      { text: '', textColor: 'red' },
      { text: '' }
    ])
    expect(setSetting(red, 'a', 'textColor', undefined)).toEqual(drawn)
    expect(
      'textColor' in setSetting(red, 'a', 'textColor', undefined).window.grid.children[0].settings
    ).toBe(false)
  })

  it('agit aussi dans un cadre', () => {
    const drawn = design('tkinter', [element('frame', 'c', {}, {}, grid([label('x')]))])
    const next = renameElement(setSetting(drawn, 'x', 'text', 'Bonjour'), 'x', 'y')
    expect(findElement(next.window.grid, 'y')?.settings.text).toBe('Bonjour')
    expect(lostNames(drawn, next)).toEqual(['x'])
  })

  it('garde un seul choix coché par groupe', () => {
    const drawn = design('tkinter', [
      radio('a', 0, 'v', true),
      radio('b', 1, 'v', false),
      radio('c', 2, 'w', true)
    ])
    expect(checked(setSetting(drawn, 'b', 'checked', true))).toEqual(['b', 'c'])
    // « a » rejoint l'autre groupe, puis en crée un nouveau.
    expect(checked(setSetting(drawn, 'a', 'variable', 'w'))).toEqual(['b', 'c'])
    expect(checked(setSetting(drawn, 'a', 'variable', 'z'))).toEqual(['a', 'b', 'c'])
    // « c », seul dans son groupe : l'ancien nom disparaît.
    const joined = setSetting(drawn, 'c', 'variable', 'v')
    expect(checked(joined)).toEqual(['a'])
    expect(lostNames(drawn, joined)).toEqual(['w'])
    expect(checkDesign(joined)).toEqual([])
  })

  it('agrandit un élément seulement si les cases sont libres', () => {
    const drawn = design('tkinter', [label('a'), label('b', { column: 2 })])
    expect(places(setPlace(drawn, 'a', { columnSpan: 2 }))[0]).toEqual([0, 0, 1, 2])
    expect(setPlace(drawn, 'a', { columnSpan: 3 })).toBeNull()
    expect(setPlace(drawn, 'a', { rowSpan: MAX_TRACKS + 1 })).toBeNull()
    expect(setPlace(drawn, 'a', { sticky: 'ew', padX: 4 })?.window.grid.children[0].place).toEqual({
      ...drawn.window.grid.children[0].place,
      sticky: 'ew',
      padX: 4
    })
  })

  it('étire une ligne ou une colonne, sans dépasser la grille', () => {
    const drawn = design('tkinter')
    const stretched = setStretch(drawn, 'column', 1, 2)!
    expect(stretched.window.grid.columns).toEqual({ 1: 2 })
    expect(setStretch(stretched, 'column', 1, 0)).toEqual(drawn)
    expect(setStretch(drawn, 'row', MAX_TRACKS, 1)).toBeNull()
  })

  it('change la fenêtre', () => {
    const next = setWindow(design('tkinter'), { size: { width: 300, height: 200 } })
    expect(next.window).toMatchObject({ title: 'Essai', size: { width: 300, height: 200 } })
  })
})
