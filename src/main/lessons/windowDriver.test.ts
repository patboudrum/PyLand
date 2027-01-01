import { existsSync } from 'fs'
import { mkdir, mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { RawVerification } from '../../shared/verify'
import { createPytestEnv } from '../python/pytestEnv'
import { pythonsWithTkinter } from '../python/pythons.testkit'
import { parseResults, startVerification } from './verifier'

// L'outil `fenetre` des leçons Tkinter, avec un vrai Tkinter et un vrai pytest, sur chaque version
// de Python installée (3.13 a Tk 8.6, 3.14 a Tk 9.0). Ignoré sans Tkinter, sans écran ou sans `wheels/`.
const wheelsDir = join(process.cwd(), 'wheels')
const pythons = existsSync(wheelsDir) ? await pythonsWithTkinter() : []
const T = 90_000

const PROGRAM = `import tkinter as tk

def dire():
    reponse.config(text="Bonjour " + champ.get())

fenetre = tk.Tk()
fenetre.title("Salut")
fenetre.geometry("300x200")
champ = tk.Entry(fenetre)
champ.grid(row=0, column=0)
tk.Button(fenetre, text="Dire bonjour", command=dire).grid(row=1, column=0)
reponse = tk.Label(fenetre, text="")
reponse.grid(row=2, column=0, columnspan=2)
fenetre.mainloop()
print("fini")
`
const IMPORTS = 'from pyland_plugin import cliquer, ecrire\n'
/** Un seul test, qui écrit « Léa » puis clique. */
const CLICK =
  `${IMPORTS}def test_clic(fenetre):\n` +
  '    f = fenetre([ecrire("Léa"), cliquer("dire bonjour !")])\n' +
  '    assert f.montre("bonjour lea"), "La fenêtre doit dire bonjour."\n'

it('parseResults repère un outil absent de l’ordinateur', () => {
  expect(parseResults('{"missing_tool": "Pas de Tkinter."}\n').missingTool).toBe('Pas de Tkinter.')
})

describe.skipIf(pythons.length === 0).each(pythons.map((p) => [p.version, p] as const))(
  'fixture fenetre avec Python %s',
  (_version, python) => {
    let base: string
    let pythonPath: string

    beforeAll(async () => {
      base = await mkdtemp(join(tmpdir(), 'pyland-window-test-'))
      const env = await createPytestEnv({ venvDir: join(base, 'env'), wheelsDir }).ensure(python)
      if (!env.ok) throw new Error(env.message)
      pythonPath = env.python
    }, 180_000)
    afterAll(async () => {
      await rm(base, { recursive: true, force: true })
    })

    const verify = (studentCode: string, testsSource: string): Promise<RawVerification> =>
      startVerification({
        pythonPath,
        testsSource,
        studentCode,
        baseDir: join(base, 'verifs'),
        runTimeoutSeconds: 4
      }).result

    /** Messages des tests échoués (liste vide : tout est réussi). */
    const failures = async (studentCode: string, testsSource: string): Promise<string[]> => {
      const result = await verify(studentCode, testsSource)
      if (result.status !== 'termine') throw new Error(JSON.stringify(result))
      expect(result.tests.length).toBeGreaterThan(0)
      return result.tests.filter((t) => t.outcome !== 'passed').map((t) => t.message ?? t.outcome)
    }

    it.concurrent(
      'écrit, clique et décrit la fenêtre, sans gêner `run`',
      async () => {
        const tests = `${CLICK}
def test_description(fenetre):
    f = fenetre()
    assert f.titre == "Salut"
    assert f.taille == "300x200"
    assert f.textes == ["Dire bonjour"]
    champ, = f.trouver("champ")
    assert (champ.ligne, champ.colonne, champ.valeur) == (0, 0, "")
    assert f.trouver("etiquette")[0].grille["columnspan"] == 2
    assert f.sortie == "fini\\n" and f.sortie.ok and not f.fermee

def test_apres(fenetre, run):
    assert run(delai=8, avant="import tkinter; tkinter.Misc.mainloop = lambda *a: None") == "fini\\n"
    f = fenetre([ecrire("Tom"), cliquer("Dire bonjour"), ecrire("Zoé")], fichiers={"a.txt": "x"})
    assert "Bonjour Tom" in f.textes and f.trouver("champ")[0].valeur == "Zoé"
    assert f.sortie.fichiers == {"a.txt": "x"}
`
        expect(await failures(PROGRAM, tests)).toEqual([])
      },
      T
    )

    it.concurrent(
      'garde la fenêtre invisible, même si le programme la montre',
      async () => {
        const code = `import tkinter as tk
f = tk.Tk()
f.state("normal")
f.attributes("-fullscreen", True)
f.deiconify()
t = tk.Toplevel(f)
t.grab_set()
tk.Label(t, text="autre fenêtre").pack()
def voir():
    f.update()
    print(f.winfo_viewable(), t.winfo_viewable())
tk.Button(f, text="ok", command=voir).pack()
tk.mainloop()
`
        const tests = `${IMPORTS}def test_x(fenetre):
    f = fenetre([cliquer("ok")])
    assert f.sortie == "0 0\\n", f.sortie
    assert "autre fenêtre" in f.textes
`
        expect(await failures(code, tests)).toEqual([])
      },
      T
    )

    it.concurrent(
      'connaît cases, options, ttk, variables, zones de texte et boîtes de message',
      async () => {
        const code = `import tkinter as tk
from tkinter import messagebox, ttk
f = tk.Tk()
coche = tk.BooleanVar()
choix = tk.StringVar(value="rien")
def envoyer():
    if messagebox.askyesno("Envoi", "Sûr ?"):
        messagebox.showinfo("Résultat", f"{coche.get()} {choix.get()}")
tk.Checkbutton(f, text="Sucre", variable=coche).pack()
ttk.Radiobutton(f, text="Thé", variable=choix, value="the").pack()
ttk.Label(f, textvariable=choix).pack()
tk.Text(f).pack()
ttk.Combobox(f, values=["a"]).pack()
ttk.Button(f, text="Envoyer", command=envoyer).pack()
f.mainloop()
`
        const tests = `${IMPORTS}def test_x(fenetre):
    f = fenetre([ecrire("a\\nb"), cliquer("Sucre"), cliquer("Thé"), cliquer("Envoyer")])
    assert f.messages == ["Envoi\\nSûr ?", "Résultat\\nTrue the"], f.messages
    assert "the" in f.textes and f.trouver("zone")[0].valeur == "a\\nb"
    assert len(f.trouver("case")) == len(f.trouver("option")) == len(f.trouver("liste")) == 1
`
        expect(await failures(code, tests)).toEqual([])
      },
      T
    )

    it.concurrent(
      'choisit dans un menu, déplace un curseur, lit couleurs, police, cadres et poids',
      async () => {
        const code = `import tkinter as tk
from tkinter import ttk
f = tk.Tk()
f.columnconfigure(1, weight=2)
cadre = tk.Frame(f)
cadre.grid(row=0, column=1)
etat = tk.Label(cadre, text="", bg="darkgreen", fg="#fff", font=("Arial", 20, "bold"))
etat.grid()
menu = ttk.Combobox(f, values=["Thé", "Café"], state="readonly")
menu.grid(row=1)
menu.bind("<<ComboboxSelected>>", lambda e: etat.config(text=menu.get()))
tk.Scale(f, from_=0, to=10).grid(row=2)
f.mainloop()
`
        const tests = `from pyland_plugin import choisir, deplacer
def test_x(fenetre):
    f = fenetre([choisir("cafe"), deplacer(7)])
    etat, = f.trouver("etiquette")
    assert etat.texte == "Café" and f.trouver("liste")[0].choix == ["Thé", "Café"]
    assert (etat.fond, etat.couleur) == ("#006400", "#ffffff")
    assert etat.police["taille"] == 20 and etat.police["gras"]
    assert etat.parent is f.trouver("cadre")[0] and etat.parent.parent is None
    assert f.trouver("curseur")[0].valeur == 7 and f.trouver("curseur")[0].bornes == [0, 10]
    assert f.colonnes_etirees == {1: 2} and f.lignes_etirees == {}
    assert f.classe == "Tk" and f.mode == ""
def test_menu(fenetre):
    fenetre([choisir("Lait")])
def test_curseur(fenetre):
    fenetre([deplacer(11)])
def test_absent(fenetre):
    fenetre([deplacer(1, curseur=2)])
`
        expect(await failures(code, tests)).toEqual([
          'Ton menu ne propose pas « Lait ».',
          'Ton curseur va de 0 à 10 : on ne peut pas le mettre sur 11.',
          "Il faut 2 éléments de type « curseur » dans ta fenêtre, j'en trouve 1."
        ])
      },
      T
    )

    it.concurrent(
      'signale une fenêtre fermée par le programme',
      async () => {
        for (const command of ['f.destroy', 'f.quit', 'exit']) {
          const code = `import tkinter as tk\nf = tk.Tk()\ntk.Button(f, text="Quitter", command=${command}).pack()\nf.mainloop()\n`
          const tests = `${IMPORTS}def test_x(fenetre):
    f = fenetre([cliquer("Quitter")])
    assert f.fermee and f.textes == []
def test_y(fenetre):
    fenetre([cliquer("Quitter"), cliquer("Quitter")])
`
          const messages = await failures(code, tests)
          // `exit` arrête le programme pendant le premier clic.
          if (command === 'exit') expect(messages).toEqual([])
          else expect(messages).toEqual([expect.stringContaining('fermée trop tôt')])
        }
      },
      T
    )

    it.concurrent.each([
      ['oubli de mainloop', PROGRAM.replace('fenetre.mainloop()', ''), 'il manque `mainloop()`'],
      ['aucune fenêtre', 'print("salut")', 'ne crée pas de fenêtre'],
      [
        'bouton absent',
        PROGRAM.replace('"Dire bonjour"', '"OK"'),
        'pas de bouton « dire bonjour !'
      ],
      [
        'bouton non placé',
        PROGRAM.replace('command=dire).grid(row=1, column=0)', 'command=dire)'),
        'créé mais pas placé'
      ],
      ['champ non placé', PROGRAM.replace('champ.grid(row=0, column=0)', ''), 'pas placé'],
      [
        'bouton désactivé',
        PROGRAM.replace('command=dire)', 'command=dire, state="disabled")'),
        'désactivé'
      ],
      ['erreur dans la fonction', PROGRAM.replace('champ.get()', 'nom'), 'ligne 4, NameError'],
      [
        'commande appelée tout de suite',
        PROGRAM.replace('=dire)', '=dire())'),
        'ligne 4, NameError'
      ],
      ['erreur de syntaxe', PROGRAM.replace('def dire():', 'def dire()'), 'ligne 3, SyntaxError'],
      ['réponse fausse', PROGRAM.replace('"Bonjour "', '"Salut "'), 'doit dire bonjour'],
      [
        'boucle sans fin dans la fonction',
        PROGRAM.replace('    reponse.config', '    while True: pass\n    reponse.config'),
        'ne répond plus'
      ]
    ])(
      'explique à l’élève : %s',
      async (_cas, code, expected) => {
        const messages = await failures(code, CLICK)
        expect(messages).toHaveLength(1)
        expect(messages[0]).toContain(expected)
      },
      T
    )

    it.concurrent(
      'compte les lignes de l’élève même avec `avant`',
      async () => {
        const tests = CLICK.replace('!")])', '!")], avant="import random")')
        const [message] = await failures(PROGRAM.replace('champ.get()', 'nom'), tests)
        expect(message).toContain('ligne 4, NameError')
      },
      T
    )

    // Seul, après les autres : il change l'environnement.
    it(
      'sans Tkinter, ne met pas la réponse en cause',
      async () => {
        const fake = join(base, 'sans-tkinter')
        await mkdir(fake, { recursive: true })
        await writeFile(join(fake, 'tkinter.py'), 'raise ImportError("No module named _tkinter")')
        const before = process.env['PYTHONPATH']
        process.env['PYTHONPATH'] = fake
        try {
          const result = await verify(PROGRAM, CLICK)
          expect(result).toMatchObject({
            status: 'erreur',
            message: expect.stringContaining("n'a pas Tkinter")
          })
        } finally {
          if (before === undefined) delete process.env['PYTHONPATH']
          else process.env['PYTHONPATH'] = before
        }
      },
      T
    )
  }
)
