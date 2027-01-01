import { describeAnswers, type StudentAnswer } from './lessonAnswers.testkit'

// Chapitre 7, leçon 4 (avec ou sans parenthèses). Les autres leçons du chapitre ont leurs propres
// contrôles dans `repoLessonsSolutions.test.ts`.
const L4 = '07-fonctions/04-avec-ou-sans-parentheses'

const FONCTIONS = `def accueillir():
    print("Bienvenue au spectacle !")
def prix_total():
    return 4 * 5
def applaudir():
    print("Clap clap !")
def deux_fois(action):
    action()
    action()
`
const program = (...lines: string[]): string => `${FONCTIONS}${lines.join('\n')}\n`
const A = 'accueillir()'
const B = 'print("Prix des places :", prix_total())'
const C = 'deux_fois(applaudir)'

const ANSWERS: StudentAnswer[] = [
  ['réponse simple', L4, program(A, B, C), null],
  [
    'résultat rangé, f-string, paramètre nommé',
    L4,
    program(
      A,
      'p = prix_total()',
      'print(f"Prix des places : {p}")',
      'deux_fois(action=applaudir)'
    ),
    null
  ],
  ['accueillir sans parenthèses', L4, program('accueillir', B, C), 'mais ne la lance pas'],
  ['print autour de accueillir', L4, program('print(accueillir())', B, C), 'sans print autour'],
  ['accueillir lancée deux fois', L4, program(A, A, B, C), 'une seule fois'],
  [
    'prix sans parenthèses',
    L4,
    program(A, 'print("Prix des places :", prix_total)', C),
    'affiche la fonction prix_total elle-même'
  ],
  [
    'prix écrit à la main',
    L4,
    program(A, 'print("Prix des places : 20")', C),
    "d'écrire 20 toi-même"
  ],
  ['parenthèses en trop', L4, program(A, B, 'deux_fois(applaudir())'), 'sans parenthèses'],
  ['rien donné à deux_fois', L4, program(A, B, 'deux_fois()'), "besoin d'une fonction à lancer"],
  ['deux_fois contournée', L4, program(A, B, 'applaudir()', 'applaudir()'), 'Garde la ligne'],
  ['deux_fois jamais lancée', L4, program(A, B, 'deux_fois'), 'Garde la ligne'],
  ['une autre fonction donnée', L4, program(A, B, 'deux_fois(prix_total)'), "il s'affiche 0 fois"],
  [
    'deux_fois modifiée',
    L4,
    program(A, B, 'deux_fois(applaudir())').replace('    action()\n    action()', '    pass'),
    'sans parenthèses'
  ]
]

describeAnswers('chapitre 7 : avec ou sans parenthèses', ANSWERS)
