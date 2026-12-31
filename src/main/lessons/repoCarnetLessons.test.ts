import { describeAnswers, type StudentAnswer } from './lessonAnswers.testkit'

// Chapitre 13 (projet : le carnet d'adresses).
const L = '13-projet-carnet/01-carnet-adresses'

/** Un carnet écrit d'un seul bloc, comme le ferait un élève. */
const CARNET = `contacts = {}
choix = ""
while choix != "4":
    print("1 ajouter, 2 chercher, 3 tout voir, 4 quitter")
    choix = input("? ")
    if choix == "1":
        nom = input("Nom : ")
        contacts[nom] = input("Tel : ")
        print("Contact ajouté :", nom)
    elif choix == "2":
        nom = input("Qui : ")
        if nom in contacts:
            print(f"Le numéro de {nom} est {contacts[nom]}")
        else:
            print("contact introuvable !")
    elif choix == "3":
        if contacts == {}:
            print("Le carnet est vide.")
        for nom in contacts:
            print(f"- {nom} ({contacts[nom]})")
    elif choix == "4":
        print("Au revoir !")
    else:
        print("choix inconnu...")
`

const LISTE = `contacts = []
while True:
    choix = input("? ")
    if choix == "1":
        nom = input("Nom : ")
        tel = input("Tel : ")
        trouve = False
        for c in contacts:
            if c["nom"] == nom:
                c["tel"] = tel
                trouve = True
        if not trouve:
            contacts.append({"nom": nom, "tel": tel})
    elif choix == "2":
        nom = input("Nom : ")
        reponse = "Contact introuvable"
        for c in contacts:
            if c["nom"] == nom:
                reponse = c["tel"]
        print(reponse)
    elif choix == "3":
        if not contacts:
            print("Le carnet est vide")
        for c in contacts:
            print(c["nom"], c["tel"])
    elif choix == "4":
        print("Au revoir")
        break
    else:
        print("Choix inconnu")
`

/** Remplace un morceau du carnet ; échoue si le morceau n'y est pas (réponse mal écrite). */
function change(from: string, to: string): string {
  if (!CARNET.includes(from)) throw new Error(`Absent du carnet : ${from}`)
  return CARNET.replace(from, () => to)
}

const ANSWERS: StudentAnswer[] = [
  ['un seul bloc, messages libres', L, CARNET, null],
  ['liste de dictionnaires', L, LISTE, null],
  ['get au lieu de in', L, change('if nom in contacts:', 'if contacts.get(nom):'), null],
  ['if au lieu de elif', L, change('elif choix == "4"', 'if choix == "4"'), 'puis elif'],
  ['ne s’arrête jamais', L, change('while choix != "4":', 'while True:'), 'fait-il un break'],
  ['sans boucle', L, change('while choix != "4":', 'if True:'), "s'arrête trop tôt"],
  ['téléphone en nombre', L, change('input("Tel : ")', 'int(input("Tel : "))'), 'en texte'],
  ['choix en nombre', L, change('input("? ")', 'int(input("? "))'), 'en texte'],
  [
    'recherche sans vérifier',
    L,
    change('if nom in contacts:', 'if contacts[nom]:'),
    'if nom in contacts:'
  ],
  [
    'téléphone demandé avant le nom',
    L,
    change(
      'nom = input("Nom : ")\n        contacts[nom] = input("Tel : ")',
      'tel = input("Tel : ")\n        nom = input("Nom : ")\n        contacts[nom] = tel'
    ),
    'doit afficher'
  ],
  [
    'dictionnaire affiché tel quel',
    L,
    change(
      '        for nom in contacts:\n            print(f"- {nom} ({contacts[nom]})")',
      '        print(contacts)'
    ),
    'un par ligne'
  ],
  [
    'nom et numéro sur deux lignes',
    L,
    change('print(f"- {nom} ({contacts[nom]})")', 'print(nom)\n            print(contacts[nom])'),
    'sur la même ligne'
  ],
  [
    'noms seulement',
    L,
    change('print(f"- {nom} ({contacts[nom]})")', 'print(nom)'),
    'doit afficher ce numéro'
  ],
  [
    'premier numéro gardé',
    L,
    change('contacts[nom] = input("Tel : ")', 'contacts.setdefault(nom, input("Tel : "))'),
    "remplacer l'ancien"
  ],
  ['carnet vide non signalé', L, change('Le carnet est vide.', 'Rien'), '« Le carnet est vide »'],
  [
    'carnet vidé à chaque tour',
    L,
    change('    print("1 ajouter', '    contacts = {}\n    print("1 ajouter'),
    'doit afficher ce numéro'
  ],
  ['sans message de fin', L, change('print("Au revoir !")', 'pass'), '« Au revoir »'],
  ['choix inconnu muet', L, change('print("choix inconnu...")', 'pass'), '« Choix inconnu »'],
  ['programme vide', L, 'contacts = {}\n', 'ne demande rien']
]

describeAnswers('chapitre 13 : réponses d’élèves avec un vrai pytest', ANSWERS)
