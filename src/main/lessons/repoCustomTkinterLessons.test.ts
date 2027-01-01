import { readFileSync } from 'fs'
import { join } from 'path'
import { describeAnswers, type StudentAnswer } from './lessonAnswers.testkit'

// Chapitre 19 (CustomTkinter). Les solutions du dépôt servent de base ; les tests des solutions
// elles-mêmes sont dans `repoLessonsSolutions.test.ts`.
const L1 = '19-customtkinter/01-moderniser'
const L2 = '19-customtkinter/02-couleurs-polices'
const L3 = '19-customtkinter/03-cadres-etirer'
const L4 = '19-customtkinter/04-interrupteurs-menus'

const read = (id: string, name: string): string =>
  readFileSync(join(process.cwd(), 'lecons', ...id.split('/'), name), 'utf8').replace(/\r\n/g, '\n')

/** La solution, avec des morceaux remplacés partout ; échoue s'il en manque un (réponse mal écrite). */
function change(id: string, ...changes: [from: string, to: string][]): string {
  return changes.reduce(
    (text, [from, to]) => {
      if (!text.includes(from)) throw new Error(`Absent de la réponse : ${from}`)
      return text.replaceAll(from, () => to)
    },
    read(id, 'solution.py')
  )
}

const LAMPE = `from customtkinter import *
set_appearance_mode("Dark")
f = CTk()
etat = StringVar(value="la lampe est éteinte.")
CTkLabel(f, textvariable=etat).pack()
CTkButton(f, text="allumer", command=lambda: etat.set("La lampe est allumée !")).pack()
CTkButton(f, text="éteindre", command=lambda: etat.set("La lampe est éteinte")).pack()
f.mainloop()
`
const CARTE = `import customtkinter as ctk
f = ctk.CTk()
nom = ctk.CTkLabel(f, text="Zoé Martin")
nom.configure(font=ctk.CTkFont(family="Arial", size=28, weight="bold"))
nom.pack()
ctk.CTkLabel(f, text="Photographe", text_color=["#00008B", "#ffa500"]).pack()
ctk.CTkButton(f, text="Me contacter", fg_color="#006400", text_color="#fff", corner_radius=20).pack()
f.mainloop()
`
const MESSAGERIE = `import customtkinter as ctk
f = ctk.CTk()
f.columnconfigure(2, weight=3)
f.rowconfigure(1, weight=1)
gauche = ctk.CTkFrame(f)
gauche.grid(row=1, column=1, sticky="ns")
droite = ctk.CTkFrame(f, fg_color="white")
droite.grid(row=1, column=2, sticky="nesw")
for nom in ["Reçus", "Envoyés", "Corbeille"]:
    ctk.CTkButton(gauche, text=nom).pack(pady=5)
ctk.CTkLabel(droite, text="Aucun message.").pack()
f.mainloop()
`
const REGLAGES = `import customtkinter as ctk
MOTS = {"Français": "Bonjour", "English": "Hello", "Español": "Hola"}
f = ctk.CTk()
nuit = ctk.StringVar(value="light")
ctk.CTkSwitch(f, text="Mode sombre", variable=nuit, onvalue="dark", offvalue="light",
              command=lambda: ctk.set_appearance_mode(nuit.get())).grid()
volume = ctk.CTkLabel(f, text="Volume : 50 %")
volume.grid()
ctk.CTkSlider(f, from_=0, to=100, number_of_steps=100,
              command=lambda v: volume.configure(text=f"Volume : {round(v)} %")).grid()
salut = ctk.CTkLabel(f, text="Bonjour !")
salut.grid()
ctk.CTkComboBox(f, values=list(MOTS), command=lambda c: salut.configure(text=MOTS[c] + " !")).grid()
f.mainloop()
`

/** La solution, comme sur un écran où Windows agrandit tout à 150 %. */
const ZOOM: StudentAnswer[] = [L1, L2, L3, L4].map((id) => [
  'écran agrandi à 150 %',
  id,
  change(id, [
    'import customtkinter as ctk\n',
    'import customtkinter as ctk\nctk.set_widget_scaling(1.5)\nctk.set_window_scaling(1.5)\n'
  ]),
  null
])

const ANSWERS: StudentAnswer[] = [
  ...ZOOM,
  ['import *, pack, lambda', L1, LAMPE, null],
  ['rien de changé', L1, read(L1, 'depart.py'), 'vient encore de Tkinter'],
  [
    'un bouton oublié',
    L1,
    'import tkinter as tk\n' +
      change(L1, ['ctk.CTkButton(fenetre, text="Éteindre"', 'tk.Button(fenetre, text="Éteindre"']),
    '« Éteindre » vient encore de Tkinter : crée-le avec ctk.CTkButton'
  ],
  [
    'config oublié dans une fonction',
    L1,
    change(L1, ['lampe.configure(text="La lampe est allumée")', 'lampe.config(text="a")']),
    'Quand on clique sur « Allumer », ton programme fait une erreur (ligne 5, AttributeError)'
  ],
  ['mode en français', L1, change(L1, ['"dark"', '"sombre"']), 'le mot doit être en anglais'],
  ['mode clair', L1, change(L1, ['"dark"', '"light"']), 'Ta fenêtre est en mode clair'],
  [
    'mode oublié',
    L1,
    change(L1, ['ctk.set_appearance_mode("dark")\n', '']),
    'Choisis le mode sombre'
  ],
  [
    'mode choisi après mainloop',
    L1,
    change(
      L1,
      ['ctk.set_appearance_mode("dark")\n', ''],
      ['mainloop()', 'mainloop()\nctk.set_appearance_mode("dark")']
    ),
    'placée avant mainloop()'
  ],
  ['command avec parenthèses', L1, change(L1, ['=allumer)', '=allumer())']), 'Enlève les parenth'],

  ['codes de couleur, CTkFont, configure', L2, CARTE, null],
  ['mode sombre', L2, change(L2, ['"light"', '"dark"']), null],
  ['rien de changé', L2, read(L2, 'depart.py'), 'Le nom a encore sa police de départ'],
  ['pas de gras', L2, change(L2, [', "bold"', '']), "n'est pas en gras"],
  ['mauvaise taille', L2, change(L2, ['28', '18']), 'il est en taille 18'],
  ['mauvaise police', L2, change(L2, ['"Arial"', '"Courier"']), 'c\'est "Courier"'],
  [
    'fond au lieu du texte',
    L2,
    change(L2, ['text_color=("darkblue"', 'fg_color=("darkblue"']),
    'Tu as coloré le fond du métier'
  ],
  [
    'une seule couleur',
    L2,
    change(L2, ['("darkblue", "orange")', '"darkblue"']),
    'Donne deux couleurs au métier'
  ],
  [
    'couleurs inversées',
    L2,
    change(L2, ['("darkblue", "orange")', '("orange", "darkblue")']),
    'sont inversées'
  ],
  [
    'bouton : fond et texte inversés',
    L2,
    change(
      L2,
      ['fg_color="darkgreen"', 'fg_color="white"'],
      ['text_color="white"', 'text_color="darkgreen"']
    ),
    'Le vert foncé est la couleur du fond'
  ],
  ['coins oubliés', L2, change(L2, ['    corner_radius=14,\n', '']), 'corner_radius=14'],
  ['réglage de Tkinter', L2, change(L2, ['fg_color="darkgreen"', 'bg="darkgreen"']), 'ValueError'],

  ['autres numéros, boucle, pack dans les cadres', L3, MESSAGERIE, null],
  ['rien de changé', L3, read(L3, 'depart.py'), 'encore directement dans la fenêtre'],
  [
    'cadre non placé',
    L3,
    change(L3, ['menu.grid(row=0, column=0, padx=10, pady=10, sticky="nsew")\n', '']),
    'il manque menu.grid(...)'
  ],
  ['tout dans le menu', L3, change(L3, ['CTkLabel(contenu', 'CTkLabel(menu']), 'le même cadre'],
  [
    'cadre dans le cadre',
    L3,
    change(L3, ['contenu = ctk.CTkFrame(fenetre)', 'contenu = ctk.CTkFrame(menu)']),
    "et non l'un dans l'autre"
  ],
  [
    'cadres l’un sur l’autre',
    L3,
    change(L3, ['contenu.grid(row=0, column=1', 'contenu.grid(row=0, column=0']),
    "l'un sur l'autre"
  ],
  [
    'cadres l’un sous l’autre',
    L3,
    change(L3, ['contenu.grid(row=0, column=1', 'contenu.grid(row=1, column=0']),
    'sur la même ligne (row)'
  ],
  [
    'boutons dans le désordre',
    L3,
    change(L3, ['recus.grid(row=0', 'recus.grid(row=5']),
    "dans l'ordre Reçus, Envoyés, Corbeille"
  ],
  [
    'poids sans sticky',
    L3,
    change(L3, [', sticky="nsew"', '']),
    'Le cadre menu ne remplit pas la hauteur'
  ],
  [
    'sticky sans poids de ligne',
    L3,
    change(L3, ['fenetre.grid_rowconfigure(0, weight=1)\n', '']),
    'La ligne des cadres ne grandit pas'
  ],
  [
    'poids sur la mauvaise colonne',
    L3,
    change(L3, ['columnconfigure(1,', 'columnconfigure(0,']),
    'La colonne du cadre contenu ne grandit pas'
  ],
  [
    'le menu grandit aussi',
    L3,
    change(L3, ['columnconfigure(1,', 'columnconfigure((0, 1),']),
    'La colonne du menu grandit aussi'
  ],
  [
    'poids donné au cadre et non à la fenêtre',
    L3,
    change(L3, ['fenetre.grid_columnconfigure', 'contenu.grid_columnconfigure']),
    'ajoute fenetre.grid_columnconfigure(1, weight=1)'
  ],

  ['variable, pas, CTkComboBox, dictionnaire', L4, REGLAGES, null],
  ['rien de changé', L4, read(L4, 'depart.py'), "Je ne trouve pas l'interrupteur"],
  [
    'interrupteur sans fonction',
    L4,
    change(L4, [', command=changer_mode', '']),
    'command=changer_mode'
  ],
  [
    'ne revient pas en clair',
    L4,
    change(L4, ['    else:\n        ctk.set_appearance_mode("light")\n', '']),
    'doit revenir en clair'
  ],
  ['mode en français', L4, change(L4, ['"dark"', '"sombre"']), 'doit passer en sombre'],
  ['limites oubliées', L4, change(L4, ['from_=0, to=100, ', '']), 'il va de 0 à 1'],
  ['valeur à virgule', L4, change(L4, ['int(valeur)', 'float(valeur)']), 'affiche int(valeur)'],
  ['int oublié', L4, change(L4, ['{int(valeur)}', '{valeur}']), 'affiche int(valeur)'],
  ['round au lieu de int', L4, change(L4, ['int(valeur)', 'round(valeur)']), null],
  [
    'fonction du curseur sans paramètre',
    L4,
    change(L4, ['changer_volume(valeur)', 'changer_volume()']),
    'Quand on déplace le curseur, ton programme fait une erreur'
  ],
  [
    'curseur sans fonction',
    L4,
    change(L4, [', command=changer_volume', '']),
    'Déplacer le curseur ne change rien'
  ],
  ['volume fixe', L4, change(L4, ['{int(valeur)}', '70']), 'Quand le curseur est sur 20'],
  ['langue absente', L4, change(L4, [', "Español"]', ']']), 'Le menu doit proposer « Español »'],
  [
    'langue mal écrite',
    L4,
    change(L4, ['"Français"', '"Francais"'], ['"English"', '"Englich"']),
    'il faut « English »'
  ],
  [
    'menu sans fonction',
    L4,
    change(L4, [', command=changer_langue', '']),
    'Quand on choisit « English », la fenêtre doit montrer « Hello »'
  ],
  [
    'mot à une lettre près',
    L4,
    change(L4, ['"Hello"', '"Helo"']),
    'Tu y es presque : ta fenêtre affiche « Helo » au lieu de « Hello »'
  ],
  [
    'ne revient pas au français',
    L4,
    change(L4, ['    else:\n        salut.configure(text="Bonjour")\n', '']),
    'Quand on choisit « Français »'
  ],
  ['menu non placé', L4, change(L4, ['langues.grid(', 'dict(']), 'sans le placer']
]

describeAnswers('chapitre 19 : réponses d’élèves', ANSWERS)
