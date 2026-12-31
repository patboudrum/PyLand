import { describeAnswers, type StudentAnswer } from './lessonAnswers.testkit'

// Chapitre 5, leçon du pas à pas : un programme sans erreur, mais dont le total est faux.
const L4 = '05-boucles/04-pas-a-pas'
const Q = 'duree = int(input("Combien de semaines ? "))\n'
const FOR = 'for semaine in range(1, duree + 1):\n'
const ADD = '    total = total + semaine\n'
const SHOW = 'print("Dans la tirelire :", total, "€")\n'

const ANSWERS: StudentAnswer[] = [
  ['total créé avant la question', L4, `total = 0\n${Q}${FOR}${ADD}${SHOW}`, null],
  ['+= et phrase libre', L4, `${Q}total = 0\n${FOR}    total += semaine\nprint(total)`, null],
  [
    'boucle while',
    L4,
    `${Q}total = 0\ns = 1\nwhile s <= duree:\n    total = total + s\n    s = s + 1\n${SHOW}`,
    null
  ],
  ['départ inchangé', L4, `${Q}${FOR}    total = 0\n${ADD}${SHOW}`, 'la dernière semaine'],
  ['total = 0 effacé', L4, `${Q}${FOR}${ADD}${SHOW}`, 'avant d'],
  ['total = 0 après l’ajout', L4, `${Q}total = 0\n${FOR}${ADD}    total = 0\n${SHOW}`, 'est 0'],
  ['total écrit en dur', L4, `${Q}print(10)`, 'est 10 au lieu de 21'],
  [
    'dernière semaine oubliée',
    L4,
    `${Q}total = 0\nfor semaine in range(1, duree):\n${ADD}${SHOW}`,
    'est 6 au lieu de 10'
  ],
  ['print effacé', L4, `${Q}total = 0\n${FOR}${ADD}`, 'aucun nombre'],
  ['deux-points oublié', L4, `${Q}total = 0\nfor semaine in range(3)\n${ADD}${SHOW}`, 'une erreur']
]

describeAnswers('leçon du pas à pas : réponses d’élèves', ANSWERS)
