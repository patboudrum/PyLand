import { describeAnswers, type StudentAnswer } from './lessonAnswers.testkit'

// Chapitre 16 (les classes).
const L1 = '16-classes/01-creer-classe'
const L2 = '16-classes/02-methodes'
const L3 = '16-classes/03-liste-objets'

/** Remplace des morceaux d'une réponse juste ; échoue s'il en manque un (réponse mal écrite). */
function change(source: string, ...changes: [from: string, to: string][]): string {
  return changes.reduce((text, [from, to]) => {
    if (!text.includes(from)) throw new Error(`Absent de la réponse : ${from}`)
    return text.replace(from, () => to)
  }, source)
}

const LIVRE = `class Livre:
    def __init__(self, titre, pages):
        self.titre = titre
        self.pages = pages
a = Livre("Matilda", 240)
b = Livre("Momo", 320)
print(a.titre, ":", a.pages, "pages")
print(b.titre, ":", b.pages, "pages")
`
const LIVRE_BOUCLE = `class Livre:
    def __init__(moi, t, p=0):
        moi.titre, moi.pages = t, p
    def montrer(moi):
        print(f"{moi.titre} : {moi.pages} pages.")
for t, p in [("Matilda", 240), ("Momo", 320)]:
    Livre(t, p).montrer()
`
const COMPTE = `class Compte:
    def __init__(self, nom):
        self.nom = nom
        self.solde = 0
    def deposer(self, montant):
        self.solde += montant
    def retirer(self, montant):
        if self.solde >= montant:
            self.solde -= montant
            return True
        else:
            return False
compte = Compte("Léa")
compte.deposer(50)
if compte.retirer(80):
    print("Retrait accepté")
else:
    print("Retrait refusé")
print("Solde :", compte.solde)
`
const PANIER = `class Article:
    def __init__(self, nom, prix, quantite):
        self.nom = nom
        self.prix = prix
        self.quantite = quantite
    def total(self):
        return self.prix * self.quantite
panier = [Article("Lait", 1, 4), Article("Fromage", 5, 2)]
panier.append(Article("Pain", 2, 3))
total = 0
for a in panier:
    print(a.nom, ":", a.total())
    total += a.total()
print("Total :", total)
`
const BOUCLE = PANIER.slice(PANIER.indexOf('total = 0'))
const PANIER_SUM = change(PANIER, [
  BOUCLE,
  `for i in range(len(panier)):
    print(f"{panier[i].nom} : {panier[i].total()} €")
print(f"total : {sum([a.total() for a in panier])} €")
`
])

const ANSWERS: StudentAnswer[] = [
  ['réponse simple', L1, LIVRE, null],
  ['boucle, méthode, autre nom que self', L1, LIVRE_BOUCLE, null],
  ['classe en minuscules', L1, LIVRE.replaceAll('Livre', 'livre'), "Ta classe s'appelle livre"],
  ['pas de classe', L1, 'print("Matilda : 240 pages")\n', 'Définis la classe avec class Livre:'],
  ['_init_', L1, change(LIVRE, ['__init__', '_init_']), 'Tu as écrit _init_'],
  ['self oublié', L1, change(LIVRE, ['(self, ', '(']), 'doit être self'],
  ['pages oubliées', L1, change(LIVRE, [', pages)', ')']), '__init__ reçoit self, puis le titre'],
  [
    'self. oublié',
    L1,
    change(LIVRE, ['self.pages = pages', 'pages = pages']),
    'écris self.pages = pages'
  ],
  [
    'attributs dans la classe',
    L1,
    change(LIVRE, ['self.titre =', 'Livre.titre ='], ['self.pages =', 'Livre.pages =']),
    'Tous les livres ont les mêmes informations'
  ],
  [
    'attributs inversés',
    L1,
    change(LIVRE, ['titre = titre', 'titre = pages'], ['pages = pages', 'pages = titre']),
    'sont inversés'
  ],
  [
    'valeurs fixes',
    L1,
    change(LIVRE, ['self.pages = pages', 'self.pages = 240']),
    'Range les valeurs reçues'
  ],
  [
    'un seul livre',
    L1,
    change(LIVRE, ['b = Livre("Momo", 320)\n', ''], ['print(b.titre, ":", b.pages, "pages")', '']),
    'Il manque le second livre'
  ],
  ['objet affiché', L1, change(LIVRE, ['a.titre, ":", a.pages, "pages"', 'a']), "l'objet entier"],
  [
    'textes réécrits',
    L1,
    change(
      LIVRE,
      ['a.titre, ":", a.pages, "pages"', '"Matilda : 240 pages"'],
      ['b.titre, ":", b.pages, "pages"', '"Momo : 320 pages"']
    ),
    'au lieu de les réécrire'
  ],
  ['mauvais nombre de pages', L1, change(LIVRE, ['320', '230']), 'Momo : 320 pages'],
  ['erreur de syntaxe', L1, change(LIVRE, ['class Livre:', 'class Livre']), 'exécute-le'],

  ['réponse simple', L2, COMPTE, null],
  [
    'refus en premier, sans else',
    L2,
    change(COMPTE, [
      `        if self.solde >= montant:
            self.solde -= montant
            return True
        else:
            return False`,
      `        if montant > self.solde:
            return False
        self.solde = self.solde - montant
        return True`
    ]),
    null
  ],
  ['dépôt non rangé', L2, change(COMPTE, ['+= montant', '+ montant']), 'toujours 0'],
  ['dépôt qui remplace', L2, change(COMPTE, ['+= montant', '= montant']), 'efface le premier'],
  ['self. oublié', L2, change(COMPTE, ['self.solde +=', 'solde +=']), 'écris self.solde'],
  ['self. oublié (lecture)', L2, change(COMPTE, ['if self.solde', 'if solde']), 'self.solde'],
  ['self oublié', L2, change(COMPTE, ['deposer(self, ', 'deposer(']), 'def deposer(self, montant)'],
  ['méthode renommée', L2, change(COMPTE, ['def retirer', 'def retrait']), 'la méthode retirer'],
  ['> au lieu de >=', L2, change(COMPTE, ['>=', '>']), "retirer tout l'argent"],
  ['return True oublié', L2, change(COMPTE, ['            return True\n', '']), 'return True.'],
  ['return False oublié', L2, change(COMPTE, ['return False', 'pass']), 'ajoute return False'],
  [
    'return avant de retirer',
    L2,
    change(COMPTE, [
      '            self.solde -= montant\n            return True',
      '            return True\n            self.solde -= montant'
    ]),
    'avant le return'
  ],
  [
    'aucune vérification',
    L2,
    change(COMPTE, ['if self.solde >= montant', 'if True']),
    'ne doit rien changer'
  ],
  ['texte au lieu de True', L2, change(COMPTE, ['return True', 'return "ok"']), 'renvoie : ok'],
  ['dépôt changé', L2, change(COMPTE, ['deposer(50)', 'deposer(60)']), 'telles quelles'],

  ['réponse simple', L3, PANIER, null],
  ['positions, sum et €', L3, PANIER_SUM, null],
  [
    'print au lieu de return',
    L3,
    change(PANIER, ['return self.prix * self.quantite', 'print(self.prix * self.quantite)']),
    'ne renvoie rien'
  ],
  [
    'parenthèses oubliées dans le calcul',
    L3,
    change(PANIER, ['total += a.total()', 'total += a.total']),
    'Il manque les parenthèses'
  ],
  [
    "parenthèses oubliées dans l'affichage",
    L3,
    change(PANIER, ['":", a.total())', '":", a.total)']),
    'Il manque les parenthèses'
  ],
  ['addition', L3, change(PANIER, ['self.prix * ', 'self.prix + ']), 'doit donner 21'],
  ['self. oublié', L3, change(PANIER, ['return self.prix', 'return prix']), 'écris self.prix'],
  ['self oublié', L3, change(PANIER, ['total(self)', 'total()']), 'écris def total(self):'],
  [
    'total rangé dans __init__',
    L3,
    change(PANIER, ['self.nom = nom', 'self.nom = nom; self.total = prix * quantite']),
    'a pris la place de la méthode'
  ],
  ['pain oublié', L3, change(PANIER, ['panier.append', '#']), 'Ajoute le pain'],
  [
    'pain en texte',
    L3,
    change(PANIER, ['Article("Pain", 2, 3)', '"Pain"']),
    'seulement des articles'
  ],
  ['valeurs inversées', L3, change(PANIER, ['"Pain", 2, 3', '"Pain", 3, 2']), 'un seul article'],
  ['quantité oubliée', L3, change(PANIER, ['"Pain", 2, 3', '"Pain", 2']), 'trois valeurs'],
  [
    'panier = panier.append',
    L3,
    change(PANIER, ['panier.append', 'panier = panier.append']),
    'sans « panier = »'
  ],
  [
    'article de départ retiré',
    L3,
    change(PANIER, ['Article("Lait", 1, 4), ', '']),
    'les deux articles de départ'
  ],
  [
    'total affiché dans la boucle',
    L3,
    change(PANIER, ['\nprint("Total', '\n    print("Total']),
    'plusieurs fois'
  ],
  ['total du panier oublié', L3, change(PANIER, ['print("Total :", total)', '']), 'Total : 20'],
  [
    'sans boucle',
    L3,
    change(PANIER, [BOUCLE, 'print("Lait : 4\\nFromage : 10\\nPain : 6\\nTotal : 20")\n']),
    'avec une boucle'
  ]
]

describeAnswers('réponses au chapitre 16 (les classes)', ANSWERS)
