import { describeAnswers, type StudentAnswer } from './lessonAnswers.testkit'

// Chapitre 12 (prévoir les erreurs).
const L1 = '12-exceptions/01-try-except'
const partage = (blocs: string, fin = 'print("À bientôt !")'): string =>
  `try:\n    amis = int(input("? "))\n    print(20 // amis)\n${blocs}${fin}\n`
const VALEUR = 'except ValueError:\n    print("ce n\'est pas un nombre.")\n'
const ZERO = 'except ZeroDivisionError:\n    print("Il faut au moins un ami !")\n'

const L2 = '12-exceptions/02-redemander'
const BOUCLE = `while True:
    try:
        note = int(input("? "))
    except ValueError:
        print("Ce n'est pas un nombre !")
    else:
        if 0 <= note <= 20:
            break
        print("la note va de 0 a 20")
print(f"Note enregistrée : {note}/vingt")
`
const FONCTION = `def demander():
    while True:
        try:
            n = int(input("? "))
            if n < 0 or n > 20:
                print("La note va de 0 à 20")
            else:
                return n
        except ValueError:
            print("Ce n'est pas un nombre")

print("Note enregistrée :", demander())
`
const DRAPEAU = `note = -1
while note < 0 or note > 20:
    try:
        note = int(input("? "))
        if note < 0 or note > 20:
            print("La note va de 0 à 20")
    except ValueError:
        print("Ce n'est pas un nombre")
print("Note enregistrée :", note)
`

const ANSWERS: StudentAnswer[] = [
  ['ponctuation libre', L1, partage(VALEUR + ZERO), null],
  ['except dans l’autre ordre', L1, partage(ZERO + VALEUR), null],
  [
    'deux try séparés',
    L1,
    'try:\n    amis = int(input("? "))\n    try:\n        print("Chacun :", 20 / amis)\n    except ZeroDivisionError:\n        print("Il faut au moins un ami")\nexcept ValueError as e:\n    print("Ce n\'est pas un nombre")\nprint("À bientôt")\n',
    null
  ],
  ['zéro non prévu', L1, partage(VALEUR), 'sur une ZeroDivisionError'],
  ['texte non prévu', L1, partage(ZERO), 'sur une ValueError'],
  [
    'except tout seul',
    L1,
    partage('except:\n    print("Ce n\'est pas un nombre")\n'),
    "Donne le nom de l'erreur"
  ],
  [
    'même message pour les deux',
    L1,
    partage('except (ValueError, ZeroDivisionError):\n    print("Ce n\'est pas un nombre")\n'),
    'doit afficher « Il faut au moins un ami »'
  ],
  [
    'messages échangés',
    L1,
    partage(
      VALEUR.replace('ValueError', 'ZeroDivisionError') +
        ZERO.replace('ZeroDivisionError', 'ValueError')
    ),
    "doit afficher « Ce n'est pas un nombre »"
  ],
  [
    'question hors du try',
    L1,
    `amis = int(input("? "))\ntry:\n    print(20 // amis)\n${VALEUR}${ZERO}print("À bientôt !")\n`,
    'dans le bloc try'
  ],
  [
    'fin dans le dernier except',
    L1,
    partage(VALEUR + ZERO, '    print("À bientôt !")'),
    'doit terminer par'
  ],
  ['try sans except', L1, 'try:\n    x = 1\nprint(x)\n', 'contient une erreur'],
  ['try, except, else', L2, BOUCLE, null],
  ['dans une fonction, avec return', L2, FONCTION, null],
  ['condition dans le while', L2, DRAPEAU, null],
  [
    'break oublié',
    L2,
    BOUCLE.replace('            break\n', '            print("Note enregistrée :", note)\n'),
    'Sors de la boucle avec break'
  ],
  ['20 refusé', L2, BOUCLE.replace('<= 20', '< 20'), 'break'],
  ['0 refusé', L2, BOUCLE.replace('0 <= note', '0 < note'), 'break'],
  [
    'limites non vérifiées',
    L2,
    'while True:\n    try:\n        note = int(input("? "))\n        break\n    except ValueError:\n        print("Ce n\'est pas un nombre")\nprint("Note enregistrée :", note)\n',
    '« La note va de 0 à 20 »'
  ],
  [
    'ne redemande qu’une fois',
    L2,
    'try:\n    note = int(input("? "))\nexcept ValueError:\n    print("Ce n\'est pas un nombre")\n    note = int(input("? "))\nprint("Note enregistrée :", note)\n',
    'boucle while'
  ],
  [
    'question hors du try',
    L2,
    BOUCLE.replace(
      '    try:\n        note = int(input("? "))',
      '    note = int(input("? "))\n    try:\n        pass'
    ),
    'Mets la question dans le bloc try'
  ],
  [
    'except tout seul',
    L2,
    BOUCLE.replace('except ValueError', 'except'),
    "Donne le nom de l'erreur"
  ],
  [
    'mauvaise valeur affichée',
    L2,
    BOUCLE.replace('{note}/vingt', '20'),
    'la note enregistrée doit être'
  ]
]

describeAnswers('chapitre 12 : réponses d’élèves avec un vrai pytest', ANSWERS)
