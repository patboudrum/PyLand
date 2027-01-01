import { readdirSync, readFileSync } from 'fs'
import { join } from 'path'
import { describe, expect, it } from 'vitest'
import { newProgram, readDesign, updateProgram } from '../../shared/designer/program'
import { emptyDesign } from '../../shared/designer/editDesign'
import { commandProblem } from '../../shared/designer/studentFunctions'
import { allElements } from '../../shared/designer/design'
import { describeAnswers } from './lessonAnswers.testkit'

// Chapitre 20 (le concepteur). Les tests des solutions sont dans `repoLessonsSolutions.test.ts`.
const CHAPTER = '20-concepteur'
const L1 = `${CHAPTER}/01-dessiner-fenetre`

const read = (path: string): string =>
  readFileSync(join(process.cwd(), 'lecons', path), 'utf8').replace(/\r\n/g, '\n')

/** La solution, avec des morceaux remplacés partout ; échoue s'il en manque un. */
function change(id: string, ...changes: [from: string, to: string][]): string {
  return changes.reduce(
    (text, [from, to]) => {
      if (!text.includes(from)) throw new Error(`Absent de la réponse : ${from}`)
      return text.replaceAll(from, () => to)
    },
    read(`${id}/solution.py`)
  )
}

describe('les programmes du chapitre et le concepteur', () => {
  const programs = readdirSync(join(process.cwd(), 'lecons', CHAPTER), {
    recursive: true,
    encoding: 'utf8'
  }).filter((path) => /(depart|solution)\.py$/.test(path))

  it.each(programs)('%s se rouvre, et le concepteur l’écrirait de la même façon', (path) => {
    const code = read(`${CHAPTER}/${path}`)
    const result = readDesign(code)
    if (result.status !== 'ok') throw new Error(JSON.stringify(result))
    expect(updateProgram(code, result.design)).toEqual({ status: 'ok', code })
    for (const { kind, settings } of allElements(result.design.window.grid))
      if (typeof settings.command === 'string')
        expect(commandProblem(code, kind, settings.command)).toBeNull()
  })

  it('le chapitre a au moins un départ et une solution', () => {
    expect(programs.length).toBeGreaterThanOrEqual(2)
  })

  it('la zone citée dans la leçon est celle du concepteur', () => {
    const written = newProgram(emptyDesign('customtkinter'))
    if (written.status !== 'ok') throw new Error('zone impossible')
    const marks = written.code.split('\n').filter((line) => line.startsWith('# ==='))
    expect(marks).toHaveLength(2)
    expect(read(`${L1}/lecon.md`)).toContain(marks.join('\n'))
  })
})

const AU_CLAVIER = `import tkinter as tk
f = tk.Tk()
cadre = tk.Frame(f)
cadre.pack()
champ = tk.Entry(cadre)
champ.pack()
texte = tk.StringVar(value="Écris ton prénom")
tk.Button(cadre, text="dire bonjour !", command=lambda: texte.set(f"bonjour, {champ.get()} !")).pack()
tk.Label(f, textvariable=texte).pack()
f.mainloop()
`
const TEXTE = 'message.configure(text=f"Bonjour {prenom.get()}")'

describeAnswers('20-concepteur : réponses d’élèves', [
  ['à la main, avec Tkinter', L1, AU_CLAVIER, null],
  [
    'texte laissé comme au départ',
    L1,
    change(L1, ['(fenetre, text="")', '(fenetre, text="Texte 1")']),
    null
  ],
  ['rien de dessiné', L1, read(`${L1}/depart.py`), 'Il manque un champ de saisie'],
  [
    'texte du bouton pas changé',
    L1,
    change(L1, ['"Dire bonjour"', '"Bouton 1"']),
    'Aucun bouton ne porte le texte'
  ],
  [
    'faute dans le bouton',
    L1,
    change(L1, ['"Dire bonjour"', '"Dire bonjoure"']),
    'Tu y es presque'
  ],
  [
    'pas de texte',
    L1,
    change(
      L1,
      ['message = ctk.CTkLabel(fenetre, text="")\n', ''],
      ['message.grid(row=2, column=0, padx=10, pady=10)\n', '']
    ),
    'Il manque un texte'
  ],
  [
    'bouton sans fonction',
    L1,
    change(L1, [', command=saluer', '']),
    'Un clic sur le bouton ne change rien'
  ],
  [
    'fonction créée par PyLand, pas complétée',
    L1,
    change(L1, [TEXTE, 'print("Clic sur bouton1")']),
    'écrit dans la console'
  ],
  [
    'parenthèses après la fonction',
    L1,
    change(L1, ['command=saluer', 'command=saluer()']),
    'Enlève les parenthèses'
  ],
  [
    'prénom oublié',
    L1,
    change(L1, [TEXTE, 'message.configure(text="Bonjour")']),
    'doit afficher « Bonjour Léa »'
  ],
  [
    'toujours Léa',
    L1,
    change(L1, [TEXTE, 'message.configure(text="Bonjour Léa")']),
    'doit afficher « Bonjour Karim »'
  ],
  [
    'un nouveau texte à chaque clic',
    L1,
    change(L1, [TEXTE, 'ctk.CTkLabel(fenetre, text=f"Bonjour {prenom.get()}").grid()']),
    "L'ancien message est encore dans la fenêtre"
  ],
  [
    'élément renommé après coup',
    L1,
    change(L1, ['message = ', 'texte1 = '], ['message.grid', 'texte1.grid']),
    'ton programme fait une erreur (ligne 5, NameError)'
  ]
])
