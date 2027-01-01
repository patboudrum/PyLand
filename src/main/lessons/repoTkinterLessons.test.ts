import { readFileSync } from 'fs'
import { join } from 'path'
import { describeAnswers, type StudentAnswer } from './lessonAnswers.testkit'

// Chapitre 18 (Tkinter). Les solutions du dépôt servent de base ; les tests des solutions
// elles-mêmes sont dans `repoLessonsSolutions.test.ts`.
const L1 = '18-tkinter/01-ouvrir-fenetre'
const L2 = '18-tkinter/02-placer-grid'
const L3 = '18-tkinter/03-bouton'
const L4 = '18-tkinter/04-champ-saisie'
const L5 = '18-tkinter/05-cases-choix'

const solution = (id: string): string =>
  readFileSync(join(process.cwd(), 'lecons', ...id.split('/'), 'solution.py'), 'utf8').replace(
    /\r\n/g,
    '\n'
  )

/** La solution, avec des morceaux remplacés ; échoue s'il en manque un (réponse mal écrite). */
function change(id: string, ...changes: [from: string, to: string][]): string {
  return changes.reduce((text, [from, to]) => {
    if (!text.includes(from)) throw new Error(`Absent de la réponse : ${from}`)
    return text.replace(from, () => to)
  }, solution(id))
}

const BONJOUR = `from tkinter import *
f = Tk()
f.title("bienvenue !")
f.geometry("300x150+200+100")
Label(f, text="bonjour").pack()
Label(f, text="Ma premiere fenetre.", fg="blue").pack()
mainloop()
`
const TELECOMMANDE = `import tkinter as tk
f = tk.Tk()
tk.Label(f, text="Télécommande").grid(row=1, column=1, columnspan=3)
for i in range(6):
    tk.Button(f, text=str(i + 1)).grid(row=2 + i // 3, column=1 + i % 3, padx=4)
tk.Button(f, text="Marche").grid(row=4, column=1, columnspan=3, sticky="nsew")
f.mainloop()
`
const LAMPE = `import tkinter as tk
f = tk.Tk()
etat = tk.StringVar(value="La lampe est éteinte.")
tk.Label(f, textvariable=etat).grid()
tk.Button(f, text="Allumer", command=lambda: etat.set("la lampe est allumée !")).grid()
tk.Button(f, text="Éteindre", command=lambda: etat.set("La lampe est éteinte.")).grid()
f.mainloop()
`
const PIZZA = `import tkinter as tk
f = tk.Tk()
taille = tk.IntVar(value=8)
fromage = tk.IntVar()
olives = tk.IntVar()
tk.Radiobutton(f, text="Petite", variable=taille, value=8).grid()
tk.Radiobutton(f, text="Grande", variable=taille, value=12).grid()
tk.Checkbutton(f, text="Fromage", variable=fromage, onvalue=2).grid()
tk.Checkbutton(f, text="Olives", variable=olives).grid()
def go():
    prix["text"] = f"Prix : {taille.get() + fromage.get() + olives.get():.2f} €"
tk.Button(f, text="Commander", command=go).grid()
prix = tk.Label(f)
prix.grid()
f.mainloop()
`

const ANSWERS: StudentAnswer[] = [
  // Texte imposé, à une lettre près : le message montre l'écart.
  [
    'une lettre d’écart, titre',
    L1,
    change(L1, ['"Bienvenue"', '"Bienvenu"']),
    'Tu y es presque : ta fenêtre affiche « Bienvenu » au lieu de « Bienvenue »'
  ],
  [
    'une lettre d’écart, texte',
    L1,
    change(L1, ['première fenêtre', 'premièr fenêtre']),
    'Tu y es presque : ta fenêtre affiche « Ma premièr fenêtre » au lieu de « Ma première fenêtre »'
  ],
  [
    'une lettre d’écart, lampe',
    L3,
    change(L3, ['est allumée', 'est alumée']),
    'Tu y es presque : ta fenêtre affiche « La lampe est alumée » au lieu de « La lampe est allumée »'
  ],
  [
    'une lettre d’écart, bouton',
    L3,
    change(L3, ['"Éteindre"', '"Éteindr"']),
    'Tu y es presque : ta fenêtre affiche « Éteindr » au lieu de « Éteindre »'
  ],
  [
    'une lettre d’écart, bouton',
    L4,
    change(L4, ['"Convertir"', '"Convertire"']),
    'Tu y es presque : ta fenêtre affiche « Convertire » au lieu de « Convertir »'
  ],
  [
    'une lettre d’écart, message',
    L4,
    change(L4, ['Écris un nombre', 'Écrit un nombre']),
    'Tu y es presque : ta fenêtre affiche « Écrit un nombre » au lieu de « Écris un nombre »'
  ],

  ['from tkinter import *, pack, position', L1, BONJOUR, null],
  ['mainloop oublié', L1, change(L1, ['fenetre.mainloop()', '']), 'il manque `mainloop()`'],
  ['pas de titre', L1, change(L1, ['fenetre.title("Bienvenue")', '']), "n'a pas encore de titre"],
  [
    'titre remplacé au lieu d’être appelé',
    L1,
    change(L1, ['fenetre.title("Bienvenue")', 'fenetre.title = "Bienvenue"']),
    "n'a pas encore de titre"
  ],
  [
    'taille remplacée au lieu d’être appelée',
    L1,
    change(L1, ['fenetre.geometry("300x150")', 'fenetre.geometry = "300x150"']),
    'Choisis la taille'
  ],
  ['mauvais titre', L1, change(L1, ['"Bienvenue"', '"Accueil"']), "c'est « Accueil »"],
  ['pas de taille', L1, change(L1, ['fenetre.geometry("300x150")', '']), 'Choisis la taille'],
  ['taille inversée', L1, change(L1, ['300x150', '150x300']), 'sont inversées'],
  ['mauvaise taille', L1, change(L1, ['300x150', '300x200']), 'elle mesure "300x200"'],
  ['texte non placé', L1, change(L1, ['message.grid(row=1, column=0)', '']), 'pas placé'],
  ['texte absent', L1, change(L1, ['Ma première fenêtre', 'Salut']), 'Je ne trouve pas le texte'],
  ['textes superposés', L1, change(L1, ['row=1', 'row=0']), 'dans la même case'],
  [
    'ordre inversé',
    L1,
    change(L1, ['row=1', 'row=5'], ['row=0', 'row=6']),
    'doit être sous « Bonjour ! »'
  ],

  ['boucle, numéros à partir de 1', L2, TELECOMMANDE, null],
  ['bouton non placé', L2, change(L2, ['bouton5.grid', '#']), "« 5 » n'est pas encore placé"],
  [
    'boutons échangés',
    L2,
    change(
      L2,
      ['bouton2.grid(row=1, column=1', 'bouton2.grid(row=1, column=2'],
      ['bouton3.grid(row=1, column=2', 'bouton3.grid(row=1, column=1']
    ),
    'column=1. Il est dans la case row=1, column=2'
  ],
  ['titre sans columnspan', L2, change(L2, [', columnspan=3, pady', ', pady']), 'Le titre doit'],
  [
    'Marche sans columnspan',
    L2,
    change(L2, ['columnspan=3, sticky', 'sticky']),
    'Le bouton Marche doit occuper'
  ],
  ['Marche sans sticky', L2, change(L2, ['sticky="ew", ', '']), 'reste au milieu'],
  ['Marche collé d’un seul côté', L2, change(L2, ['"ew"', '"w"']), 'reste au milieu'],
  ['tout avec pack', L2, solution(L2).replace(/\.grid\(.*\)/g, '.pack()'), 'utilise grid'],

  ['lambda et StringVar', L3, LAMPE, null],
  [
    'parenthèses après command',
    L3,
    change(L3, ['command=allumer', 'command=allumer()']),
    'Enlève les parenthèses après command=allumer'
  ],
  [
    'command oublié',
    L3,
    change(L3, [', command=allumer', '']),
    'Un clic sur Allumer ne change rien'
  ],
  [
    'même fonction pour les deux boutons',
    L3,
    change(L3, ['command=eteindre', 'command=allumer']),
    'Un clic sur Éteindre ne change rien'
  ],
  ['bouton Éteindre absent', L3, change(L3, ['"Éteindre"', '"Stop"']), 'le bouton « Éteindre »'],
  ['bouton non placé', L3, change(L3, ['bouton_eteindre.grid(row=1, column=1)', '']), 'pas placé'],
  [
    'nouveau Label à chaque clic',
    L3,
    change(L3, [
      'lampe.config(text="La lampe est allumée", bg="yellow")',
      'tk.Label(fenetre, text="La lampe est allumée").grid(row=0, column=0)'
    ]),
    'Ne crée pas un nouveau Label'
  ],
  [
    'mauvais texte',
    L3,
    change(L3, ['est allumée', 'brille']),
    'doit montrer « La lampe est allumée »'
  ],

  [
    'virgule acceptée et deux décimales',
    L4,
    change(
      L4,
      ['champ.get()', 'champ.get().replace(",", ".")'],
      ['{euros * TAUX}', '{euros * TAUX:.2f}']
    ),
    null
  ],
  ['champ absent', L4, change(L4, ['tk.Entry(fenetre)', 'tk.Label(fenetre)']), 'pas de champ'],
  ['champ non placé', L4, change(L4, ['champ.grid(row=0, column=1)', '']), 'champ.grid(...)'],
  ['bouton mal nommé', L4, change(L4, ['"Convertir"', '"OK"']), 'le bouton « Convertir »'],
  [
    'parenthèses après command',
    L4,
    change(L4, ['command=convertir', 'command=convertir()']),
    'Enlève les parenthèses après command=convertir'
  ],
  ['command oublié', L4, change(L4, [', command=convertir', '']), 'ne change rien dans la fenêtre'],
  [
    'print au lieu de config',
    L4,
    change(L4, [
      'resultat.config(text=f"{euros * TAUX} dollars")',
      'print(euros * TAUX, "dollars")'
    ]),
    'écrit dans la console'
  ],
  ['division', L4, change(L4, ['euros * TAUX', 'euros / TAUX']), 'doit afficher 12.5 dollars'],
  ['sans la monnaie', L4, change(L4, [' dollars"', '"']), 'Écris aussi la monnaie'],
  [
    'erreur non prévue',
    L4,
    change(L4, ['ValueError', 'ZeroDivisionError']),
    'ton programme fait une erreur'
  ],
  ['mauvais message', L4, change(L4, ['Écris un nombre', 'Erreur']), '« Écris un nombre »'],
  ['int au lieu de float', L4, change(L4, ['float(', 'int(']), 'Pour 1.2 euros'],

  ['IntVar, onvalue, symbole €', L5, PIZZA, null],
  ['Grande absente', L5, change(L5, ['text="Grande"', 'text="Géante"']), '« Grande »'],
  [
    'case au lieu d’un choix',
    L5,
    change(L5, [
      'tk.Radiobutton(fenetre, text="Grande", variable=taille, value="grande")',
      'tk.Checkbutton(fenetre, text="Grande")'
    ]),
    "n'est pas le bon élément"
  ],
  ['case non placée', L5, change(L5, ['case_olives.grid(row=1, column=1)', '']), 'pas placé'],
  [
    'même value pour les deux tailles',
    L5,
    change(L5, ['value="grande"', 'value="petite"']),
    'reste à 8 euros'
  ],
  ['get oublié', L5, change(L5, ['taille.get() ==', 'taille ==']), 'reste à 8 euros'],
  ['command oublié', L5, change(L5, [', command=commander', '']), "n'affiche pas de prix"],
  [
    'parenthèses oubliées après get',
    L5,
    change(L5, ['if fromage.get():', 'if fromage.get:']),
    'coûte 8 euros'
  ],
  [
    'une seule variable pour les deux cases',
    L5,
    change(L5, ['variable=olives', 'variable=fromage']),
    'Une petite pizza avec des olives coûte 9 euros'
  ],
  [
    'un supplément remplace l’autre',
    L5,
    change(L5, ['    if olives.get()', '    elif olives.get()']),
    'avec du fromage et des olives coûte 15 euros'
  ],
  [
    'prix dans la console',
    L5,
    change(L5, ['prix.config(text=f"Prix : {total} euros")', 'print(total)']),
    'écrit dans la console'
  ]
]

describeAnswers('chapitre 18 : réponses d’élèves', ANSWERS)
