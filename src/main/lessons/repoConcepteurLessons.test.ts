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
const L2 = `${CHAPTER}/02-carnet-fenetre`

const read = (path: string): string =>
  readFileSync(join(process.cwd(), 'lecons', path), 'utf8').replace(/\r\n/g, '\n')

/** La solution, avec des morceaux remplacés partout ; échoue s'il en manque un. */
function change(path: string, ...changes: [from: string, to: string][]): string {
  const solution = read(`${path}/solution.py`)
  return changes.reduce((text, [from, to]) => {
    if (!text.includes(from)) throw new Error(`Absent de la réponse : ${from}`)
    return text.replaceAll(from, () => to)
  }, solution)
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

/** Un carnet terminé, avec des morceaux remplacés. */
const carnet = (...changes: [from: string, to: string][]): string =>
  change(`${L2}/etape-4`, ...changes)

/** Le même carnet écrit à la main : Tkinter, \`pack\`, une classe, et une colonne \`id\`. */
const CARNET_TKINTER = `import sqlite3
import tkinter as tk


class Carnet:
    def __init__(self):
        self.base = sqlite3.connect("carnet.db")
        self.base.execute("CREATE TABLE IF NOT EXISTS contacts (id INTEGER PRIMARY KEY, nom TEXT UNIQUE, telephone TEXT)")

    def lignes(self):
        return sorted(self.base.execute("SELECT nom, telephone FROM contacts").fetchall())


def montrer():
    texte = "\\n".join(f"- {nom} ({tel})" for nom, tel in carnet.lignes())
    liste.config(text=texte or "Le carnet est vide.")


def ajouter():
    if not nom.get().strip():
        info.set("écris un nom !")
        return
    carnet.base.execute("INSERT OR REPLACE INTO contacts (nom, telephone) VALUES (?, ?)", (nom.get(), tel.get()))
    carnet.base.commit()
    info.set("Contact ajouté : " + nom.get())
    nom.delete(0, "end")
    tel.delete(0, "end")
    montrer()


def chercher():
    for n, t in carnet.lignes():
        if n == nom.get():
            info.set(f"Le numéro de {n} est {t}")
            return
    info.set("contact introuvable...")


def supprimer():
    nombre = carnet.base.execute("DELETE FROM contacts WHERE nom = ?", (nom.get(),)).rowcount
    carnet.base.commit()
    info.set("Contact supprimé !" if nombre else "Contact introuvable")
    montrer()


carnet = Carnet()
fenetre = tk.Tk()
info = tk.StringVar()
nom = tk.Entry(fenetre)
nom.pack()
tel = tk.Entry(fenetre)
tel.pack()
for texte, action in (("Ajouter", ajouter), ("Chercher", chercher), ("Supprimer", supprimer)):
    tk.Button(fenetre, text=texte, command=action).pack()
tk.Label(fenetre, textvariable=info).pack()
liste = tk.Label(fenetre)
liste.pack()
montrer()
fenetre.mainloop()
`

const CHAMP_NOM = 'champ_nom.grid(row=0, column=0,'
const CHAMP_TELEPHONE = 'champ_telephone.grid(row=0, column=1,'
const INSERT = 'connexion.execute("INSERT INTO contacts VALUES (?, ?)", [nom, telephone])\n'
const DELETE = 'connexion.execute("DELETE FROM contacts WHERE nom = ?", [nom])\n        '
const TROUVE = 'message.configure(text=f"{nom} : {telephone}")'
const SUPPRIME = 'message.configure(text="Contact supprimé")\n'
const LIGNE = 'f"{nom} : {telephone}\\n"'

describeAnswers('20-concepteur : le carnet en fenêtre', [
  ['à la main, avec Tkinter et une classe', L2, CARNET_TKINTER, null],
  [
    'téléphone créé avant le nom, mais placé après',
    L2,
    carnet(
      ['champ_nom = ctk.CTkEntry(fenetre, placeholder_text="Nom", width=220)\n', ''],
      [`${CHAMP_NOM} padx=10, pady=10)\n`, ''],
      [
        `${CHAMP_TELEPHONE} padx=10, pady=10)\n`,
        `${CHAMP_TELEPHONE} padx=10, pady=10)\nchamp_nom = ctk.CTkEntry(fenetre)\n${CHAMP_NOM} padx=10, pady=10)\n`
      ]
    ),
    null
  ],
  [
    'rien de dessiné',
    L2,
    read(`${L2}/depart.py`),
    "deux champs de saisie, un pour le nom et un pour le téléphone : j'en trouve 0"
  ],
  [
    'bouton oublié',
    L2,
    carnet(['"Chercher"', '"Bouton 2"']),
    'Aucun bouton ne porte le texte « Chercher »'
  ],
  ['faute dans un bouton', L2, carnet(['"Supprimer"', '"Suprimer"']), 'Tu y es presque'],
  [
    'un seul texte',
    L2,
    carnet([
      'message = ctk.CTkLabel(fenetre, text="")\nmessage.grid(row=2, column=0, columnspan=2, padx=10, pady=10)\n',
      ''
    ]),
    "j'en trouve 1"
  ],
  [
    'dessin seul : rien à l’ouverture',
    L2,
    read(`${L2}/etape-1/solution.py`),
    "À l'ouverture, un carnet sans contact doit afficher"
  ],
  [
    'dessin seul : Ajouter sans fonction',
    L2,
    read(`${L2}/etape-1/solution.py`),
    'Un clic sur « Ajouter » ne change rien'
  ],
  [
    'étape 2 : Chercher sans fonction',
    L2,
    read(`${L2}/etape-2/solution.py`),
    'Un clic sur « Chercher » ne change rien'
  ],
  [
    'étape 3 : Supprimer sans fonction',
    L2,
    read(`${L2}/etape-3/solution.py`),
    'Un clic sur « Supprimer » ne change rien'
  ],
  [
    'parenthèses après la fonction',
    L2,
    carnet(['command=ajouter', 'command=ajouter()']),
    'Enlève les parenthèses'
  ],
  [
    'affichage oublié à l’ouverture',
    L2,
    carnet(['\nafficher_liste()\n', '\n']),
    "As-tu appelé ta fonction d'affichage sous la zone"
  ],
  [
    'champs inversés',
    L2,
    carnet([CHAMP_NOM, 'champ_nom.grid(row=1, column=0,']),
    'Le nom et le téléphone sont inversés'
  ],
  [
    'liste pas mise à jour après un ajout',
    L2,
    carnet(['text="Contact ajouté")\n        afficher_liste()', 'text="Contact ajouté")']),
    'Après avoir ajouté Zoé, la liste doit montrer Zoé'
  ],
  [
    'message dans la console',
    L2,
    carnet(['message.configure(text="Contact ajouté")', 'print("Contact ajouté")']),
    'écrit dans la console'
  ],
  [
    'apostrophe dans une f-string',
    L2,
    carnet([
      INSERT,
      `connexion.execute(f"INSERT INTO contacts VALUES ('{nom}', '{telephone}')")\n`
    ]),
    "ajouter L'Ours provoque une erreur"
  ],
  [
    'ancien numéro gardé',
    L2,
    carnet([`${DELETE}connexion.execute("INSERT`, 'connexion.execute("INSERT']),
    "doit remplacer l'ancien"
  ],
  ['téléphone en nombre', L2, carnet(['telephone TEXT', 'telephone INTEGER']), 'a perdu son 0'],
  [
    'commit oublié',
    L2,
    carnet(['connexion.commit()', 'pass']),
    "As-tu écrit connexion.commit() après l'INSERT"
  ],
  ['pas d’ordre alphabétique', L2, carnet([' ORDER BY nom', '']), 'ORDER BY nom'],
  [
    'contacts sur une seule ligne',
    L2,
    carnet([LIGNE, 'f"{nom} : {telephone}, "']),
    'un seul contact par ligne'
  ],
  [
    'seulement le dernier contact',
    L2,
    carnet([`texte = texte + ${LIGNE}`, `texte = ${LIGNE}`]),
    'Après trois ajouts, la liste doit montrer'
  ],
  [
    'numéros sans les noms',
    L2,
    carnet([LIGNE, 'f"{telephone}\\n"']),
    'Mets le nom et le numéro sur la même ligne'
  ],
  [
    'nom vide accepté',
    L2,
    carnet(['    if nom == "":', '    if nom == "rien":']),
    'Quand le champ du nom est vide'
  ],
  [
    'nom vide signalé, mais ajouté',
    L2,
    carnet(
      [
        'message.configure(text="Écris un nom")\n    else:',
        'message.configure(text="Écris un nom")\n    if True:'
      ],
      [
        'message.configure(text="Contact ajouté")\n        ',
        'if nom != "":\n            message.configure(text="Contact ajouté")\n        '
      ]
    ),
    'il ne faut rien ajouter'
  ],
  [
    'recherche sans WHERE',
    L2,
    carnet([
      'SELECT telephone FROM contacts WHERE nom = ?"\n    ligne = connexion.execute(phrase, [nom])',
      'SELECT telephone FROM contacts"\n    ligne = connexion.execute(phrase)'
    ]),
    "la fenêtre montre le numéro de quelqu'un d'autre"
  ],
  ['recherche dans la console', L2, carnet([TROUVE, 'print(telephone)']), 'écrit dans la console'],
  [
    '« introuvable » oublié',
    L2,
    carnet(['    if telephone is None:', '    if telephone == "rien":']),
    'Quand on cherche Max'
  ],
  [
    'DELETE sans WHERE',
    L2,
    carnet([
      `${DELETE}connexion.commit()\n        ${SUPPRIME}`,
      `connexion.execute("DELETE FROM contacts")\n        connexion.commit()\n        ${SUPPRIME}`
    ]),
    'vide tout le carnet'
  ],
  [
    'message sans suppression',
    L2,
    carnet([`${DELETE}connexion.commit()\n        ${SUPPRIME}`, SUPPRIME]),
    "L'Ours est toujours dans la liste"
  ],
  [
    'liste pas mise à jour après une suppression',
    L2,
    carnet([`${SUPPRIME}        afficher_liste()`, SUPPRIME]),
    'la liste le montre encore'
  ],
  [
    'commit oublié après la suppression',
    L2,
    carnet([`connexion.commit()\n        ${SUPPRIME}`, SUPPRIME]),
    'ce contact est là'
  ]
])
