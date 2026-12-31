import { describeAnswers, type StudentAnswer } from './lessonAnswers.testkit'

// Chapitre 15 (bases de données SQLite).
const L1 = '15-sqlite/01-creer-table'
const L2 = '15-sqlite/02-chercher'
const L3 = '15-sqlite/03-modifier-supprimer'
const L4 = '15-sqlite/04-fonctions'

/** Remplace un morceau d'une réponse juste ; échoue s'il n'y est pas (réponse mal écrite). */
function change(source: string, from: string, to: string): string {
  if (!source.includes(from)) throw new Error(`Absent de la réponse : ${from}`)
  return source.replace(from, () => to)
}

const FILM = `import sqlite3
titre = input("? ")
annee = int(input("? "))
c = sqlite3.connect("films.db")
c.execute("create table if not exists films (titre text, annee integer)")
c.execute("insert into films values (?, ?)", (titre, annee))
c.commit()
c.close()
`
const CURSEUR = `import sqlite3
titre = input("? ")
annee = int(input("? "))
with sqlite3.connect("films.db") as c:
    curseur = c.cursor()
    curseur.execute("CREATE TABLE IF NOT EXISTS films (annee INTEGER, titre TEXT)")
    curseur.execute("INSERT INTO films (titre, annee) VALUES (:t, :a)", {"t": titre, "a": annee})
`
const CHERCHER = `import sqlite3
a = int(input("? "))
c = sqlite3.connect("films.db")
trouve = False
for titre, annee in c.execute("SELECT titre, annee FROM films WHERE annee >= ? ORDER BY annee ASC", [a]):
    print(f"- {titre} ({annee})")
    trouve = True
if not trouve:
    print("aucun film.")
`
const VENDRE = `import sqlite3
a = input("? ")
c = sqlite3.connect("stock.db")
c.execute("UPDATE stock SET quantite = quantite - 1 WHERE nom = ?", [a])
c.execute("DELETE FROM stock WHERE quantite <= 0")
c.commit()
for ligne in c.execute("SELECT * FROM stock ORDER BY nom"):
    print(ligne[1], ligne[0])
c.close()
`
const SCORES = `import sqlite3
def ajouter(connexion, nom, points):
    connexion.execute("INSERT INTO scores VALUES (?, ?)", [nom, points])
    connexion.commit()
def classement(connexion):
    return connexion.execute("SELECT * FROM scores ORDER BY points DESC").fetchall()
def record(connexion):
    lignes = classement(connexion)
    if len(lignes) == 0:
        return 0
    return lignes[0][1]
connexion = sqlite3.connect("scores.db")
connexion.execute("CREATE TABLE IF NOT EXISTS scores (nom TEXT, points INTEGER)")
ajouter(connexion, input("? "), int(input("? ")))
for n, p in classement(connexion):
    print(n, p)
print(record(connexion))
connexion.close()
`

const ANSWERS: StudentAnswer[] = [
  ['minuscules et parenthèses', L1, FILM, null],
  ['with, curseur, colonnes nommées', L1, CURSEUR, null],
  ['commit oublié', L1, change(FILM, 'c.commit()\n', ''), 'connexion.commit()'],
  ['commit sans parenthèses', L1, change(FILM, 'c.commit()', 'c.commit'), 'avec les parenthèses'],
  ['IF NOT EXISTS oublié', L1, change(FILM, ' if not exists', ''), 'IF NOT EXISTS'],
  ['table jamais créée', L1, change(FILM, 'c.execute("create', '#'), "crée-la d'abord"],
  [
    'f-string dans la phrase SQL',
    L1,
    change(
      FILM,
      '"insert into films values (?, ?)", (titre, annee)',
      `f"insert into films values ('{titre}', {annee})"`
    ),
    'à cause de son apostrophe'
  ],
  ['une seule valeur', L1, change(FILM, '(titre, annee))', '[titre])'), 'autant de valeurs'],
  ['mauvaises colonnes', L1, change(FILM, 'titre text', 'nom text'), 'Elle a : nom, annee'],
  ['mauvaise base', L1, change(FILM, 'films.db', 'film.db'), 'film.db'],
  [
    'fermée trop tôt',
    L1,
    change(FILM, 'c.commit()\nc.close()', 'c.close()\nc.commit()'),
    'fermée trop tôt'
  ],
  [
    'valeurs écrites en dur',
    L1,
    change(FILM, '(titre, annee))', '("Totoro", 1988))'),
    'Elle contient : Totoro (1988)'
  ],
  ['boucle directe, sans fetchall', L2, CHERCHER, null],
  ['> au lieu de >=', L2, change(CHERCHER, '>= ?', '> ?'), '« Toy Story » (1995)'],
  ['sans ORDER BY', L2, change(CHERCHER, ' ORDER BY annee ASC', ''), 'ORDER BY annee'],
  ['ordre inverse', L2, change(CHERCHER, 'ASC', 'DESC'), 'du plus ancien au plus récent'],
  [
    'tri en Python, sans WHERE',
    L2,
    change(CHERCHER, ' WHERE annee >= ?', '')
      .replace(', [a])', ')')
      .replace('    print(f"-', '    if annee >= a: print(f"-'),
    'WHERE annee >= ?'
  ],
  ['Aucun film oublié', L2, change(CHERCHER, 'print("aucun film.")', 'pass'), '« Aucun film »'],
  [
    'ORDER BY avant WHERE',
    L2,
    change(CHERCHER, 'WHERE annee >= ? ORDER BY annee ASC', 'ORDER BY annee WHERE annee >= ?'),
    "l'ordre des morceaux"
  ],
  ['valeur sans crochets', L2, change(CHERCHER, '[a]', 'a'), 'dans une liste'],
  ['année non affichée', L2, change(CHERCHER, ' ({annee})', ''), "Affiche l'année"],
  [
    'liste recopiée',
    L2,
    'input()\nprint("Le Voyage de Chihiro : 2001\\nVice-versa : 2015")\n# SELECT WHERE ORDER BY',
    'SELECT'
  ],
  ['quantité avant le nom, <= 0', L3, VENDRE, null],
  ['UPDATE sans WHERE', L3, change(VENDRE, ' WHERE nom = ?", [a]', '"'), 'WHERE nom = ?'],
  ['DELETE sans WHERE', L3, change(VENDRE, ' WHERE quantite <= 0', ''), 'efface toutes les lignes'],
  ['commit oublié', L3, change(VENDRE, 'c.commit()\n', ''), 'connexion.commit()'],
  [
    'DELETE oublié',
    L3,
    change(VENDRE, 'c.execute("DELETE', '#'),
    'DELETE FROM stock WHERE quantite = 0'
  ],
  [
    'commit avant DELETE',
    L3,
    change(
      VENDRE,
      'c.execute("DELETE FROM stock WHERE quantite <= 0")\nc.commit()',
      'c.commit()\nc.execute("DELETE FROM stock WHERE quantite <= 0")'
    ),
    'avant connexion.commit()'
  ],
  [
    'supprime l’article vendu',
    L3,
    change(VENDRE, 'WHERE quantite <= 0")', 'WHERE nom = ?", [a])'),
    'doit contenir : pommes 4'
  ],
  [
    'stock pas affiché',
    L3,
    change(VENDRE, 'print(ligne[1], ligne[0])', 'pass'),
    'afficher tout le stock'
  ],
  ['record à partir du classement', L4, SCORES, null],
  [
    'MAX et curseur renvoyé',
    L4,
    change(
      change(SCORES, '.fetchall()', ''),
      'lignes = classement(connexion)\n    if len(lignes) == 0:\n        return 0\n    return lignes[0][1]',
      'return connexion.execute("SELECT MAX(points) FROM scores").fetchone()[0] or 0'
    ),
    null
  ],
  ['commit oublié', L4, change(SCORES, '    connexion.commit()\n', ''), 'connexion.commit()'],
  [
    'classement sans return',
    L4,
    change(SCORES, 'return connexion.execute', 'connexion.execute'),
    'termine-la par return'
  ],
  ['classement à l’envers', L4, change(SCORES, ' DESC', ''), 'ORDER BY points DESC'],
  [
    'classement affiché au lieu d’être renvoyé',
    L4,
    change(
      SCORES,
      'return connexion.execute("SELECT * FROM scores ORDER BY points DESC").fetchall()',
      'print(connexion.execute("SELECT * FROM scores").fetchall())\n    return []'
    ),
    'liste vide'
  ],
  [
    'table vide non prévue',
    L4,
    change(
      SCORES,
      'lignes = classement(connexion)\n    if len(lignes) == 0:\n        return 0\n    return lignes[0][1]',
      'return connexion.execute("SELECT points FROM scores ORDER BY points DESC").fetchone()[0]'
    ),
    'if ligne is None'
  ],
  [
    'record renvoie la ligne',
    L4,
    change(
      SCORES,
      'lignes = classement(connexion)\n    if len(lignes) == 0:\n        return 0\n    return lignes[0][1]',
      'return connexion.execute("SELECT points FROM scores ORDER BY points DESC").fetchone()'
    ),
    'ligne[0]'
  ],
  [
    'fermeture dans la fonction',
    L4,
    change(SCORES, '    connexion.commit()\n', '    connexion.commit()\n    connexion.close()\n'),
    'à la fin du programme'
  ],
  [
    'autre base dans la fonction',
    L4,
    change(
      SCORES,
      '    connexion.execute("INSERT',
      '    connexion = sqlite3.connect("scores.db")\n    connexion.execute("INSERT'
    ),
    "celle qu'elle reçoit"
  ]
]

describeAnswers('chapitre 15 : réponses d’élèves avec un vrai pytest', ANSWERS)
