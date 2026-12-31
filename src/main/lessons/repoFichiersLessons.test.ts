import { describeAnswers, type StudentAnswer } from './lessonAnswers.testkit'

// Chapitre 14 (les fichiers).
const L1 = '14-fichiers/01-lire'
const L2 = '14-fichiers/02-ecrire'
const L3 = '14-fichiers/03-json'
const LIRE = 'with open("courses.txt", encoding="utf-8") as f:\n'
const PHRASE = 'phrase = input("? ")\n'
const AJOUT = 'with open("journal.txt", "a", encoding="utf-8") as f:\n    f.write(phrase + "\\n")\n'
const RELIRE = 'with open("journal.txt", encoding="utf-8") as f:\n    print(f.read())\n'

const CHARGER = `import json
try:
    with open("contacts.json", encoding="utf-8") as f:
        contacts = json.load(f)
except FileNotFoundError:
    contacts = {}
`
const AJOUTER = 'nom = input("? ")\ncontacts[nom] = input("? ")\n'
const GARDER =
  'with open("contacts.json", "w", encoding="utf-8") as f:\n    json.dump(contacts, f)\n'
const FIN = 'print(len(contacts), "contacts")\n'

const ANSWERS: StudentAnswer[] = [
  [
    'read et split, avec des tirets',
    L1,
    `${LIRE}    articles = f.read().split()\nfor a in articles:\n    print("-", a)\nprint(f"Il y a {len(articles)} articles")`,
    null
  ],
  [
    'enumerate et rstrip',
    L1,
    `${LIRE}    for n, l in enumerate(f, 1):\n        print(n, l.rstrip())\nprint("Total", n)`,
    null
  ],
  [
    'sans strip',
    L1,
    `n = 0\n${LIRE}    for l in f:\n        print(l)\n        n += 1\nprint(n)`,
    'strip()'
  ],
  [
    'sans with',
    L1,
    'n = 0\nf = open("courses.txt", encoding="utf-8")\nfor l in f:\n    print(l.strip())\n    n += 1\nf.close()\nprint(n)',
    'with open'
  ],
  [
    'articles recopiés',
    L1,
    `${LIRE}    pass\nprint("pain\\ncrème\\ntomates\\nthé\\nbeurre\\n5")`,
    'sans recopier'
  ],
  [
    'mauvais nom de fichier',
    L1,
    'with open("course.txt") as f:\n    print(f.read())',
    '« courses.txt »'
  ],
  [
    'boucle hors du bloc',
    L1,
    `${LIRE}    n = 0\nfor l in f:\n    print(l.strip())\n    n += 1\nprint(n)`,
    'dans le bloc with'
  ],
  [
    'mauvais encodage',
    L1,
    'n = 0\nwith open("courses.txt", encoding="cp1252", errors="replace") as f:\n    for l in f:\n        print(l.strip())\n        n += 1\nprint(n)',
    'encoding="utf-8"'
  ],
  [
    'compteur oublié',
    L1,
    `${LIRE}    for l in f:\n        print(l.strip())`,
    'la dernière ligne doit afficher 5'
  ],
  [
    'tout sur une ligne',
    L1,
    `${LIRE}    a = [l.strip() for l in f]\nprint(a)\nprint(len(a))`,
    'un article par ligne'
  ],
  [
    'relu ligne par ligne',
    L2,
    `${PHRASE}${AJOUT}for l in open("journal.txt", encoding="utf-8"):\n    print("*", l.strip())`,
    null
  ],
  [
    'print(..., file=f)',
    L2,
    `${PHRASE}${AJOUT.replace('f.write(phrase + "\\n")', 'print(phrase, file=f)')}${RELIRE}`,
    null
  ],
  ['mode w', L2, `${PHRASE}${AJOUT.replace('"a"', '"w"')}${RELIRE}`, 'le mode "w" efface tout'],
  ['\\n oublié', L2, `${PHRASE}${AJOUT.replace(' + "\\n"', '')}${RELIRE}`, 'collées'],
  [
    'mode oublié',
    L2,
    `${PHRASE}open("journal.txt", "a").close()\n${AJOUT.replace('"a", ', '')}${RELIRE}`,
    'ouvert en lecture'
  ],
  ['lu avant d’être écrit', L2, `${PHRASE}${RELIRE}${AJOUT}`, "n'existe pas encore"],
  [
    'relu dans le bloc qui écrit',
    L2,
    `${PHRASE}${AJOUT}    print(f.read())\n`,
    'ouvert en écriture'
  ],
  ['journal pas affiché', L2, PHRASE + AJOUT, 'afficher tout le journal'],
  [
    'mauvais nom',
    L2,
    `${PHRASE}${AJOUT}${RELIRE}`.replaceAll('journal.txt', 'Mon journal.txt'),
    'Mon journal.txt'
  ],
  [
    'accents mal enregistrés',
    L2,
    `${PHRASE}${AJOUT}${RELIRE}`.replaceAll('utf-8', 'cp1252'),
    'encoding="utf-8"'
  ],
  [
    'rien d’écrit',
    L2,
    `${PHRASE}with open("journal.txt", "a") as f:\n    pass\n${RELIRE}`,
    'est vide'
  ],
  [
    'indent et ensure_ascii',
    L3,
    CHARGER +
      AJOUTER +
      GARDER.replace('contacts, f', 'contacts, f, indent=4, ensure_ascii=False') +
      FIN,
    null
  ],
  [
    'os.path.exists',
    L3,
    `import json, os\ncontacts = {}\nif os.path.exists("contacts.json"):\n    with open("contacts.json", encoding="utf-8") as f:\n        contacts = json.load(f)\n${AJOUTER}${GARDER}${FIN}`,
    null
  ],
  ['jamais chargé', L3, `import json\ncontacts = {}\n${AJOUTER}${GARDER}${FIN}`, 'a disparu'],
  ['jamais enregistré', L3, CHARGER + AJOUTER + FIN, 'doit enregistrer dans'],
  [
    'premier lancement non prévu',
    L3,
    `import json\nwith open("contacts.json", encoding="utf-8") as f:\n    contacts = json.load(f)\n${AJOUTER}${GARDER}${FIN}`,
    'except FileNotFoundError'
  ],
  ['mode a', L3, CHARGER + AJOUTER + GARDER.replace('"w"', '"a"') + FIN, 'JSON valable'],
  [
    'str au lieu de json',
    L3,
    CHARGER + AJOUTER + GARDER.replace('json.dump(contacts, f)', 'f.write(str(contacts))') + FIN,
    'json.dump(contacts, fichier)'
  ],
  ['enregistré avant l’ajout', L3, CHARGER + GARDER + AJOUTER + FIN, "rien d'autre"],
  [
    'import oublié',
    L3,
    (CHARGER + AJOUTER + GARDER + FIN).replace('import json\n', ''),
    'import json'
  ],
  ['nombre faux', L3, CHARGER + AJOUTER + GARDER + 'print("Merci")\n', 'doit afficher 1']
]

describeAnswers('chapitre 14 : réponses d’élèves avec un vrai pytest', ANSWERS)
