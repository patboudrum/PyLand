import { readFileSync } from 'fs'
import { join } from 'path'
import { describeAnswers, type StudentAnswer } from './lessonAnswers.testkit'

// Chapitre 17 (projet final : le carnet d'adresses dans SQLite).
const L = '17-projet-final/01-carnet-sqlite'

/** Un carnet écrit d'un seul bloc, comme le ferait un élève. */
const CARNET = `import sqlite3
c = sqlite3.connect("carnet.db")
c.execute("create table if not exists contacts (nom text, telephone text)")
choix = ""
while choix != "5":
    print("1 ajouter, 2 chercher, 3 tout voir, 4 supprimer, 5 quitter")
    choix = input("? ")
    if choix == "1":
        nom = input("Nom : ")
        tel = input("Tel : ")
        if c.execute("SELECT * FROM contacts WHERE nom = ?", (nom,)).fetchone():
            c.execute("UPDATE contacts SET telephone = ? WHERE nom = ?", [tel, nom])
        else:
            c.execute("INSERT INTO contacts VALUES (?, ?)", [nom, tel])
        c.commit()
        print("Contact ajouté :", nom)
    elif choix == "2":
        nom = input("Qui : ")
        ligne = c.execute("SELECT telephone FROM contacts WHERE nom = ?", [nom]).fetchone()
        if ligne is None:
            print("contact introuvable !")
        else:
            print(f"Le numéro de {nom} est {ligne[0]}")
    elif choix == "3":
        lignes = c.execute("SELECT nom, telephone FROM contacts ORDER BY nom").fetchall()
        if lignes == []:
            print("Le carnet est vide.")
        for nom, tel in lignes:
            print(f"- {nom} ({tel})")
    elif choix == "4":
        nom = input("Qui : ")
        ligne = c.execute("SELECT * FROM contacts WHERE nom = ?", [nom]).fetchone()
        if ligne is None:
            print("Contact introuvable")
        else:
            c.execute("DELETE FROM contacts WHERE nom = ?", [nom])
            c.commit()
            print(nom, ": contact supprimé !")
    elif choix == "5":
        print("Au revoir !")
    else:
        print("choix inconnu...")
`

/** Une classe, une colonne `id`, et le tri fait en Python. */
const CLASSE = `import sqlite3
class Carnet:
    def __init__(self, fichier):
        self.base = sqlite3.connect(fichier)
        self.base.execute("CREATE TABLE IF NOT EXISTS contacts (id INTEGER PRIMARY KEY, nom TEXT UNIQUE, telephone TEXT)")
    def ajouter(self, nom, telephone):
        self.base.execute("INSERT OR REPLACE INTO contacts (nom, telephone) VALUES (?, ?)", [nom, telephone])
        self.base.commit()
    def tous(self):
        return sorted(self.base.execute("SELECT nom, telephone FROM contacts").fetchall())
    def chercher(self, nom):
        for n, t in self.tous():
            if n == nom:
                return t
        return ""
    def supprimer(self, nom):
        nombre = self.base.execute("DELETE FROM contacts WHERE nom = ?", [nom]).rowcount
        self.base.commit()
        return nombre > 0
carnet = Carnet("carnet.db")
while True:
    choix = input("? ").strip()
    if choix == "1":
        carnet.ajouter(input("Nom "), input("Tel "))
    elif choix == "2":
        print(carnet.chercher(input("Nom ")) or "Contact introuvable")
    elif choix == "3":
        if not carnet.tous():
            print("Le carnet est vide")
        for nom, tel in carnet.tous():
            print(nom, tel)
    elif choix == "4":
        if carnet.supprimer(input("Nom ")):
            print("Contact supprimé")
        else:
            print("Contact introuvable")
    elif choix == "5":
        print("Au revoir")
        break
    else:
        print("Choix inconnu")
`

/** Le premier carnet (chapitre 13), qui ne garde rien : la solution, avec 5 pour quitter. */
const ANCIEN = readFileSync(
  join(process.cwd(), 'lecons', '13-projet-carnet', '01-carnet-adresses', 'etape-3', 'solution.py'),
  'utf8'
).replace('choix == "4"', 'choix == "5"')

/** Remplace un morceau du carnet ; échoue si le morceau n'y est pas (réponse mal écrite). */
function change(from: string, to: string): string {
  if (!CARNET.includes(from)) throw new Error(`Absent du carnet : ${from}`)
  return CARNET.replace(from, () => to)
}

const INSERT = '"INSERT INTO contacts VALUES (?, ?)", [nom, tel]'
const CHERCHE = '"SELECT telephone FROM contacts WHERE nom = ?", [nom]'
const DELETE = '"DELETE FROM contacts WHERE nom = ?", [nom]'

const ANSWERS: StudentAnswer[] = [
  ['un seul bloc, messages libres', L, CARNET, null],
  ['classe, colonne id, tri en Python', L, CLASSE, null],
  ['programme vide', L, 'import sqlite3\n', 'ne demande rien'],
  ['ancien carnet en mémoire', L, ANCIEN, "Le fichier carnet.db n'existe pas"],
  ['ne s’arrête jamais', L, change('while choix != "5":', 'while True:'), 'fait-il un break'],
  ['sans boucle', L, change('while choix != "5":', 'if True:'), "s'arrête trop tôt"],
  ['if au lieu de elif', L, change('elif choix == "5"', 'if choix == "5"'), 'puis elif'],
  ['sans message de fin', L, change('print("Au revoir !")', 'pass'), '« Au revoir »'],
  ['choix en nombre', L, change('input("? ")', 'int(input("? "))'), 'en texte'],
  [
    'téléphone en nombre',
    L,
    change('nom text, telephone text', 'nom text, telephone integer'),
    '0 du début'
  ],
  ['table jamais créée', L, change('c.execute("create', '#("create'), 'crée-la avant la boucle'],
  ['IF NOT EXISTS oublié', L, change(' if not exists', ''), 'Au deuxième lancement'],
  [
    'autre nom de colonne',
    L,
    CARNET.replaceAll('telephone', 'tel'),
    'les colonnes nom et telephone'
  ],
  ['autre nom de fichier', L, change('carnet.db', 'contacts.db'), "carnet.db n'existe pas"],
  [
    'commit oublié (ajout)',
    L,
    change('        c.commit()\n        print', '        print'),
    "après l'INSERT"
  ],
  [
    'commit oublié (suppression)',
    L,
    change('            c.commit()\n            print', '            print'),
    'après le DELETE'
  ],
  [
    'f-string dans la phrase SQL',
    L,
    change(CHERCHE, `f"SELECT telephone FROM contacts WHERE nom = '{nom}'"`),
    "l'apostrophe casse ta phrase SQL"
  ],
  [
    'valeur sans crochets',
    L,
    change(DELETE, DELETE.replace('[nom]', 'nom')),
    'dans une liste : [nom]'
  ],
  ['ORDER BY oublié', L, change(' ORDER BY nom', ''), 'par ordre alphabétique'],
  [
    'doublon',
    L,
    change('if c.execute("SELECT * FROM contacts WHERE nom = ?", (nom,)).fetchone():', 'if False:'),
    "remplacer l'ancien"
  ],
  ['insertion oubliée', L, change(`c.execute(${INSERT})`, 'pass'), 'le choix 3 doit montrer Zoé'],
  [
    'recherche sans WHERE',
    L,
    change(CHERCHE, '"SELECT telephone FROM contacts"'),
    'le programme doit afficher son numéro'
  ],
  [
    'recherche sans vérifier None',
    L,
    change(
      '        if ligne is None:\n            print("contact introuvable !")\n        else:\n',
      '        if True:\n'
    ),
    'fetchone() donne None'
  ],
  ['suppression sans WHERE', L, change(DELETE, '"DELETE FROM contacts"'), 'vide tout le carnet'],
  ['suppression oubliée', L, change(`c.execute(${DELETE})`, 'pass'), 'toujours dans la liste'],
  [
    'suppression muette',
    L,
    change('print(nom, ": contact supprimé !")', 'pass'),
    '« Contact supprimé »'
  ],
  [
    'absent non signalé',
    L,
    change('print("Contact introuvable")', 'pass'),
    'Quand on supprime Max'
  ],
  ['carnet vide non signalé', L, change('Le carnet est vide.', 'Rien'), '« Le carnet est vide »'],
  [
    'base fermée dans la boucle',
    L,
    change('        print("Contact ajouté :", nom)', '        c.close()'),
    'La base est fermée trop tôt'
  ],
  [
    'nom et numéro sur deux lignes',
    L,
    change('print(f"- {nom} ({tel})")', 'print(nom)\n            print(tel)'),
    'sur la même ligne'
  ],
  [
    'liste affichée telle quelle',
    L,
    change(
      '        for nom, tel in lignes:\n            print(f"- {nom} ({tel})")',
      '        print(lignes)'
    ),
    'un seul contact par ligne'
  ]
]

describeAnswers('chapitre 17 : réponses d’élèves avec un vrai pytest', ANSWERS)
