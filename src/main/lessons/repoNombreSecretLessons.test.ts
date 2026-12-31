import { describeAnswers, type StudentAnswer } from './lessonAnswers.testkit'

// Chapitre 8, projet guidé : le nombre secret. Les réponses acceptées réussissent les trois étapes.
const L = '08-projet/01-nombre-secret'

const JEU = `secret = 7
essais = 0
while True:
    n = int(input("Nombre ? "))
    essais += 1
    if n < secret:
        print("trop petit !")
    elif n > secret:
        print("trop grand !")
    else:
        print(f"BRAVO, {essais} essai(s)")
        break
`

/** La question avant la boucle, et la réponse écrite dans la question suivante. */
const AVANT = `secret = 7
essais = 1
n = int(input("Nombre entre 1 et 10 ? "))
while n != secret:
    if n < secret:
        n = int(input("Trop petit, recommence : "))
    else:
        n = int(input("Trop grand, recommence : "))
    essais = essais + 1
print("Bravo ! Essais :", essais)
`

/** Remplace un morceau du jeu ; échoue si le morceau n'y est pas (réponse mal écrite). */
function change(from: string, to: string): string {
  if (!JEU.includes(from)) throw new Error(`Absent du jeu : ${from}`)
  return JEU.replace(from, () => to)
}

const ANSWERS: StudentAnswer[] = [
  ['while True et break', L, JEU, null],
  ['question avant la boucle', L, AVANT, null],
  ['départ', L, 'secret = 7\n', 'ne demande rien'],
  ['deux-points oublié', L, change('while True:', 'while True'), 'contient une erreur'],
  ['int oublié', L, change('int(input("Nombre ? "))', 'input("Nombre ? ")'), 'avec int(...)'],
  ['comparaison à l’envers', L, change('n < secret', 'n > secret'), 'répondre « Trop petit »'],
  [
    'des if à la place des elif',
    L,
    change('elif n > secret', 'if n > secret'),
    'sans autre réponse'
  ],
  ['Bravo oublié', L, change('BRAVO', 'Gagné'), 'répondre « Bravo »'],
  [
    'une seule question',
    L,
    change('while True:', 'for i in range(1):'),
    'Utilise une boucle while'
  ],
  ['ne s’arrête pas', L, change('        break\n', ''), 'redemande un nombre'],
  [
    's’arrête trop tôt',
    L,
    change('        print("trop grand !")', '        print("trop grand !")\n        break'),
    "s'arrête trop tôt"
  ],
  ['score oublié', L, change(', {essais} essai(s)', ''), "aucun nombre d'essais"],
  ['compteur en retard', L, change('essais += 1', 'essais += 0'), 'il faut annoncer 1 essai'],
  [
    'compteur remis à zéro',
    L,
    change('while True:\n', 'while True:\n    essais = 0\n'),
    'il faut annoncer 3 essais'
  ]
]

describeAnswers('projet guidé, le nombre secret : réponses d’élèves', ANSWERS)
