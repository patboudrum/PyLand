import { describe, expect, it } from 'vitest'
import { design, element, grid, randomDesign } from './designer.testkit'
import type { Design } from './design'
import { newProgram, readDesign, updateProgram, ZONE_END, ZONE_START } from './program'

const write = (d: Design): string => {
  const result = newProgram(d)
  if (result.status !== 'ok') throw new Error(JSON.stringify(result.problems))
  return result.code
}
const read = (code: string): Design => {
  const result = readDesign(code)
  if (result.status !== 'ok') throw new Error(JSON.stringify(result))
  return result.design
}
/** Un programme Tkinter dont la zone contient ces lignes, après la création de la fenêtre. */
const zone = (...lines: string[]): string =>
  ['import tkinter as tk', ZONE_START, 'fenetre = tk.Tk()', ...lines, ZONE_END, ''].join('\n')
const LABEL = ['message = tk.Label(fenetre, text="Salut")', 'message.grid(row=0, column=0)']

describe('écriture', () => {
  it('écrit un programme Tkinter comme dans les leçons', () => {
    const taille = { variable: 'taille' }
    const code = write({
      library: 'tkinter',
      appearance: null,
      window: {
        title: 'Pizza',
        size: { width: 300, height: 200 },
        grid: grid(
          [
            element(
              'radio',
              'petite',
              {},
              { text: 'Petite', ...taille, value: 'p', checked: false }
            ),
            element(
              'radio',
              'grande',
              { column: 1 },
              { text: 'Grande', ...taille, value: 'g', checked: true }
            ),
            element(
              'check',
              'case_olives',
              { row: 1 },
              { text: 'Olives', variable: 'olives', checked: false }
            ),
            element(
              'button',
              'bouton',
              { row: 2, columnSpan: 2, padY: [10, 0], sticky: 'ew' },
              { text: 'Commander', background: 'yellow', command: 'commander' }
            )
          ],
          { columns: { 1: 1 } }
        )
      }
    })
    expect(code).toBe(`import tkinter as tk

${ZONE_START}
fenetre = tk.Tk()
fenetre.title("Pizza")
fenetre.geometry("300x200")
fenetre.grid_columnconfigure(1, weight=1)

taille = tk.StringVar(value="g")
petite = tk.Radiobutton(fenetre, text="Petite", variable=taille, value="p")
petite.grid(row=0, column=0)

grande = tk.Radiobutton(fenetre, text="Grande", variable=taille, value="g")
grande.grid(row=0, column=1)

olives = tk.BooleanVar()
case_olives = tk.Checkbutton(fenetre, text="Olives", variable=olives)
case_olives.grid(row=1, column=0)

bouton = tk.Button(fenetre, text="Commander", bg="yellow", command=commander)
bouton.grid(row=2, column=0, columnspan=2, pady=(10, 0), sticky="ew")
${ZONE_END}

fenetre.mainloop()
`)
  })

  it('écrit un programme CustomTkinter avec un cadre, et coupe les longues lignes', () => {
    const menu = element(
      'frame',
      'menu',
      { sticky: 'nsew' },
      {},
      grid(
        [
          element(
            'slider',
            'curseur',
            {},
            { from: 0, to: 100, start: 30, command: 'changer_volume' }
          ),
          element('switch', 'sombre', { row: 1 }, { text: 'Mode sombre', checked: true })
        ],
        { rows: { 0: 1 } }
      )
    )
    const contact = element(
      'button',
      'contact',
      { column: 1 },
      {
        text: 'Me contacter',
        font: { family: 'Arial', size: 20, bold: true },
        background: ['darkgreen', 'green'],
        cornerRadius: 14
      }
    )
    const code = write(design('customtkinter', [menu, contact], { appearance: 'dark' }))
    expect(code).toBe(`import customtkinter as ctk

${ZONE_START}
ctk.set_appearance_mode("dark")
fenetre = ctk.CTk()
fenetre.title("Essai")

menu = ctk.CTkFrame(fenetre)
menu.grid(row=0, column=0, sticky="nsew")
menu.grid_rowconfigure(0, weight=1)

curseur = ctk.CTkSlider(menu, from_=0, to=100, command=changer_volume)
curseur.grid(row=0, column=0)
curseur.set(30)

sombre = ctk.CTkSwitch(menu, text="Mode sombre")
sombre.grid(row=1, column=0)
sombre.select()

contact = ctk.CTkButton(
    fenetre,
    text="Me contacter",
    font=("Arial", 20, "bold"),
    fg_color=("darkgreen", "green"),
    corner_radius=14,
)
contact.grid(row=0, column=1)
${ZONE_END}

fenetre.mainloop()
`)
  })
})

describe('aller-retour', () => {
  it.each(['tkinter', 'customtkinter'] as const)('retrouve le même dessin (%s)', (library) => {
    for (let seed = 0; seed < 500; seed++) {
      const drawn = randomDesign(library, seed)
      expect(read(write(drawn)), `graine ${seed}`).toEqual(drawn)
    }
  })
})

describe('remplacement de la zone', () => {
  const before = '# mes fonctions\nimport random\n\n\ndef saluer():\n\tprint("é") \n\n\n'
  const after = '\n  \nfenetre.mainloop()\n# fin sans retour à la ligne'
  const program = (newline: string): string =>
    `${before}import tkinter as tk\n${ZONE_START}\nfenetre = tk.Tk()\n${ZONE_END}${after}`.replaceAll(
      '\n',
      newline
    )

  it.each([
    ['\\n', '\n'],
    ['\\r\\n', '\r\n']
  ])('ne change rien en dehors de la zone (%s)', (_name, newline) => {
    const code = program(newline)
    const drawn = design('tkinter', [element('label', 'message', {}, { text: 'Salut' })])
    const result = updateProgram(code, drawn)
    if (result.status !== 'ok') throw new Error(JSON.stringify(result))
    const cut = (text: string): string[] => [
      text.slice(0, text.indexOf(ZONE_START)),
      text.slice(text.indexOf(ZONE_END))
    ]
    expect(cut(result.code)).toEqual(cut(code))
    expect(result.code.split(newline)).toEqual(result.code.split(/\r\n|\n/))
    expect(read(result.code)).toEqual(drawn)
    // Écrire une deuxième fois le même dessin ne change plus rien.
    expect(updateProgram(result.code, drawn)).toEqual(result)
  })

  const refusal = (code: string, d: Design): string => {
    const result = updateProgram(code, d)
    return result.status === 'refuse' ? result.problems[0].message : 'accepté'
  }

  it('refuse un nom déjà utilisé par l’élève', () => {
    const named = (name: string): Design =>
      design('tkinter', [element('label', name, {}, { text: '' })])
    expect(refusal(program('\n'), named('saluer'))).toContain('déjà utilisé dans ton programme')
    expect(refusal(program('\n'), named('random'))).toContain('déjà utilisé dans ton programme')
    expect(refusal(program('\n'), named('message'))).toBe('accepté')
  })

  it('refuse une autre bibliothèque, une zone absente ou une zone non comprise', () => {
    expect(refusal(program('\n'), design('customtkinter'))).toContain('La bibliothèque')
    expect(refusal('print("salut")\n', design('tkinter'))).toContain('pas de zone')
    expect(refusal(zone('for i in range(3):', '    pass'), design('tkinter'))).toMatch(/^Ligne 4 :/)
  })
})

describe('relecture d’une zone modifiée à la main', () => {
  it('accepte une petite retouche', () => {
    const drawn = read(
      zone(
        "message = tk.Label(fenetre, bg='red', text=('Coucou'),)   ",
        '   ',
        'fenetre.columnconfigure(0, weight=2)',
        'message.grid(column=1, row=0, padx=(5, 0), sticky="wens")'
      )
    )
    expect(drawn.window.title).toBe('tk')
    expect(drawn.window.grid).toEqual(
      grid(
        [
          element(
            'label',
            'message',
            { column: 1, padX: [5, 0], sticky: 'nsew' },
            { text: 'Coucou', background: 'red' }
          )
        ],
        { columns: { 0: 2 } }
      )
    )
  })

  it.each<[string, number, string, string[]]>([
    ['une boucle', 4, 'ne reconnaît pas', ['for i in range(3):', '    print(i)']],
    ['une ligne décalée', 4, 'ne reconnaît pas', ['    fenetre.title("x")']],
    ['un commentaire', 5, 'commentaire', [LABEL[0], '# mon texte', LABEL[1]]],
    ['un commentaire en fin de ligne', 5, 'commentaire', [LABEL[0], `${LABEL[1]}  # ici`]],
    ['un calcul', 4, 'ne reconnaît pas', ['message = tk.Label(fenetre, text="a" + "b")']],
    ['une f-string', 4, 'ne reconnaît pas', ['fenetre.title(f"x")']],
    ['un texte non fermé', 4, 'guillemet', ['fenetre.title("x)']],
    ['une affectation libre', 4, 'ne reconnaît pas', ['total = 0']],
    ['un élément inconnu', 4, '« Canvas »', ['dessin = tk.Canvas(fenetre)']],
    ['un réglage inconnu', 4, '« relief »', ['m = tk.Label(fenetre, text="", relief="flat")']],
    ['une valeur étrange', 4, '« text »', ['m = tk.Label(fenetre, text=3)']],
    ['une fonction lancée', 4, 'ne reconnaît', ['b = tk.Button(fenetre, text="", command=f())']],
    ['un texte manquant', 4, '« text »', ['m = tk.Label(fenetre)']],
    ['un élément non placé', 4, 'pas placé', [LABEL[0]]],
    ['un élément placé deux fois', 6, 'deux fois', [...LABEL, LABEL[1]]],
    ['pack', 5, 'ne reconnaît pas', [LABEL[0], 'message.pack()']],
    ['une colonne oubliée', 5, 'la colonne', [LABEL[0], 'message.grid(row=0)']],
    ['un nom repris', 6, 'deux fois', [...LABEL, LABEL[0]]],
    ['un parent inconnu', 4, 'un cadre', ['m = tk.Label(cadre, text="")']],
    ['une variable inutile', 4, 'aucun élément', ['x = tk.StringVar()']],
    ['une deuxième fenêtre', 4, 'une seule fenêtre', ['autre = tk.Tk()']],
    ['un mélange', 4, 'mélange', ['m = ctk.CTkLabel(fenetre, text="")']],
    [
      'un départ sans choix',
      4,
      'Aucun choix',
      [
        'v = tk.StringVar(value="z")',
        'r = tk.Radiobutton(fenetre, text="", variable=v, value="a")',
        'r.grid(row=0, column=0)'
      ]
    ]
  ])('refuse %s en donnant la ligne', (_name, line, message, lines) => {
    const result = readDesign(zone(...lines))
    expect(result).toMatchObject({ status: 'illisible', line })
    expect((result as { message: string }).message).toContain(message)
  })

  it('compte les lignes d’une création sur plusieurs lignes', () => {
    const lines = ['message = tk.Label(', '    fenetre,', '    text="a",  # ici', ')']
    expect(readDesign(zone(...lines))).toMatchObject({ status: 'illisible', line: 6 })
  })

  it('reconnaît une zone absente, vide ou abîmée', () => {
    expect(readDesign('print("salut")')).toEqual({ status: 'absente' })
    expect(readDesign('')).toEqual({ status: 'absente' })
    expect(readDesign(`${ZONE_START}\n${ZONE_END}`)).toMatchObject({ line: 2 })
    expect(readDesign(`x = 1\n${ZONE_START}\n`)).toMatchObject({ status: 'illisible', line: 2 })
    expect(readDesign(`x = 1\n${ZONE_END}\n`)).toMatchObject({ status: 'illisible', line: 2 })
    expect(readDesign(`${ZONE_END}\n${ZONE_START}\n`)).toMatchObject({
      status: 'illisible',
      line: 1
    })
    expect(readDesign(zone() + zone())).toMatchObject({ status: 'illisible', line: 6 })
  })
})
