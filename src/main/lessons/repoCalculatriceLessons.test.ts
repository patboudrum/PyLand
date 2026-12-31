import { describeAnswers, type StudentAnswer } from './lessonAnswers.testkit'

// Chapitre 8, projet guidé : la calculatrice. Les réponses acceptées réussissent les quatre étapes ;
// les réponses refusées sont des programmes d'élèves arrêtés à une étape, ou avec une erreur.
const L = '08-projet/02-calculatrice'
const ASK2 = 'a = float(input("Nombre 1 ? "))\nb = float(input("Nombre 2 ? "))\n'
const ASK3 = `${ASK2}op = input("Signe ? ")\n`
const CALC =
  'if op == "+":\n    print(a + b)\nelif op == "-":\n    print(a - b)\n' +
  'elif op == "*":\n    print(a * b)\nelif op == "/" and b == 0:\n    print("division par zero impossible !")\n' +
  'elif op == "/":\n    print(a / b)\nelse:\n    print("Operation inconnue.")\n'
const AGAIN = 'if input("Encore ? ") == "fin":\n    break\n'
const indent = (code: string): string => code.replace(/^(?=.)/gm, '    ')
const loop = (body: string): string => `while True:\n${indent(body)}print("Au revoir")\n`
const DONE = loop(ASK3 + CALC + AGAIN)

const FUNCTIONS = `def calculer(a, b, op):
    if op == "+":
        return a + b
    if op == "-":
        return a - b
    if op == "*":
        return a * b
    if op == "/":
        if b == 0:
            return "Division par zéro impossible"
        return round(a / b, 2)
    return "Opération inconnue"

suite = ""
while suite != "fin":
    print("Nombre 1 ?")
    a = float(input())
    print("Nombre 2 ?")
    b = float(input())
    op = input("Opération ? ")
    print(f"{a} {op} {b} = {calculer(a, b, op)}")
    suite = input("Suite ? ")
print("Au revoir !")
`

const ANSWERS: StudentAnswer[] = [
  ['phrases libres, and, sans accents', L, DONE, null],
  ['fonction, calcul répété, while avec condition', L, FUNCTIONS, null],
  ['départ', L, '# rien\n', 'demander deux nombres'],
  ['deux-points oublié', L, DONE.replace('True:', 'True'), 'contient une erreur'],
  // Étape 1
  ['textes collés', L, 'a = input()\nb = input()\nprint(a + b)', 'il colle deux textes'],
  ['int au lieu de float', L, DONE.replaceAll('float', 'int'), 'avec float(...)'],
  ['somme jamais affichée', L, ASK2, "l'addition doit donner 42"],
  // Étape 2
  ['opération pas demandée', L, `${ASK2}print(a + b)`, 'un troisième input'],
  ['opération demandée en premier', L, `op = input()\n${ASK2}`, 'dans cet ordre'],
  ['soustraction à l’envers', L, DONE.replace('a - b', 'b - a'), 'calcule 4 - 12'],
  ['division entière', L, DONE.replace('a / b', 'a // b'), 'Utilise / et non //'],
  [
    'somme toujours affichée',
    L,
    loop(`${ASK2}print(a + b)\nop = input()\n${CALC}${AGAIN}`),
    "affiche aussi le résultat de l'addition"
  ],
  [
    'tous les résultats',
    L,
    loop(`${ASK3}print(a + b, a - b, a * b)\n${AGAIN}`),
    'Affiche seulement celui'
  ],
  // Étape 3
  ['zéro non prévu', L, DONE.replace('b == 0', 'b == -1'), 'ZeroDivisionError'],
  ['zéro refusé partout', L, DONE.replace('op == "+"', 'b == 0'), '5 / 0'],
  [
    'zéro refusé pour l’addition',
    L,
    loop(`${ASK3}if b == 0:\n    print("Division par zéro impossible")\nel${CALC}${AGAIN}`),
    'Le calcul 5 + 0 est possible'
  ],
  ['else oublié', L, DONE.replace('Operation inconnue.', ''), '« Opération inconnue »'],
  [
    'des if à la place des elif',
    L,
    DONE.replaceAll('elif', 'if'),
    'mais le programme affiche aussi « Opération inconnue »'
  ],
  // Étape 4
  ['pas de boucle', L, ASK3 + CALC, 'demande s'],
  ['ne s’arrête pas à fin', L, DONE.replace('"fin"', '"stop"'), 'après « fin »'],
  ['un seul calcul', L, `${ASK3}${CALC}input()\nprint("Au revoir")`, "s'arrête trop tôt"],
  [
    'une erreur arrête la boucle',
    L,
    DONE.replace('print("Operation inconnue.")', 'print("Operation inconnue.")\n        break'),
    "s'arrête trop tôt"
  ],
  ['Au revoir oublié', L, DONE.replace('Au revoir', ''), 'doit afficher « Au revoir »'],
  ['Au revoir dans la boucle', L, loop(`${ASK3}${CALC}print("Au revoir")\n${AGAIN}`), 'ne doit s']
]

describeAnswers('projet guidé, la calculatrice : réponses d’élèves', ANSWERS)
