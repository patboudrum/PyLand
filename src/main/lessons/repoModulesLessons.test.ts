import { existsSync } from 'fs'
import { mkdtemp, rm } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { detectPython } from '../python/detector'
import { createPytestEnv } from '../python/pytestEnv'
import type { PythonOk } from '../python/runner'
import { createLessonReader } from './lessonReader'
import { startVerification } from './verifier'

// Chapitre 11 (modules) : bonnes et mauvaises réponses d'élèves, avec un vrai pytest. Le hasard y est
// fixé par `run(avant=...)` : ces réponses contrôlent que le tirage est vraiment jugé.
// Ignoré sans Python compatible ou sans les fichiers de `npm run fetch:wheels`.
const wheelsDir = join(process.cwd(), 'wheels')
const detection = await detectPython(process.platform)
const python: PythonOk | null = detection.status === 'ok' ? detection : null
const canRunReal = python !== null && existsSync(wheelsDir)
const reader = createLessonReader(join(process.cwd(), 'lecons'))

const L1 = '11-modules/01-import-random'
const P = 'prenoms = ["Léa", "Tom", "Zoé"]\n'
const L2 = '11-modules/02-math-datetime'
const S = 'surface = float(input("Surface ? "))\n'
const IMPORTS = 'import math\nfrom datetime import date\n'
const POTS = 'print(math.ceil(surface / 10))\n'
const JOURS = 'print((date(2027, 1, 3) - date(2026, 12, 20)).days)\n'
const L3 = '11-modules/03-nombre-secret-hasard'
const TIRAGE = 'import random\nsecret = random.randint(1, 100)\n'
const JEU = `n = 0
while True:
    p = int(input("? "))
    n += 1
    if p < secret:
        print("trop petit !")
    elif p > secret:
        print("TROP GRAND")
    else:
        break
print(f"Bravo, {n} essai(s), c'était {secret}")
`

/** [cas, leçon, réponse, null si elle est acceptée, sinon un morceau du message attendu] */
const ANSWERS: [string, string, string, string | null][] = [
  [
    'phrases autour',
    L1,
    `import random\n${P}print("Dé :", random.randint(1, 6))\nprint(f"Bravo {random.choice(prenoms)} !")`,
    null
  ],
  [
    'from import',
    L1,
    `from random import randint, choice\n${P}print(randint(1, 6))\nprint(choice(prenoms))`,
    null
  ],
  ['import as', L1, `import random as r\n${P}print(r.randint(1, 6), r.choice(prenoms))`, null],
  [
    'import oublié',
    L1,
    `${P}print(random.randint(1, 6))\nprint(random.choice(prenoms))`,
    'import random'
  ],
  [
    'mauvaises bornes',
    L1,
    `import random\n${P}print(random.randint(0, 6))\nprint(random.choice(prenoms))`,
    'de 0 à 6'
  ],
  [
    'bornes inversées',
    L1,
    `import random\n${P}print(random.randint(6, 1))\nprint(random.choice(prenoms))`,
    'erreur'
  ],
  ['tout écrit en dur', L1, `import random\n${P}print(4)\nprint("Tom")`, 'random.randint(1, 6)'],
  [
    'tiré mais pas affiché',
    L1,
    `import random\n${P}random.randint(1, 6)\nrandom.choice(prenoms)`,
    'doit afficher'
  ],
  [
    'liste entière affichée',
    L1,
    `import random\n${P}print(random.randint(1, 6))\nprint(prenoms)\nprint(random.choice(prenoms))`,
    'seulement le prénom'
  ],
  [
    'choix dans un texte',
    L1,
    `import random\n${P}print(random.randint(1, 6))\nprint(random.choice("prenoms"))`,
    'dans la liste prenoms'
  ],
  [
    'phrases autour',
    L2,
    `${IMPORTS}${S}print("Il faut", math.ceil(surface / 10), "pots")\nd = date(2027, 1, 3) - date(2026, 12, 20)\nprint(f"{d.days} jours")`,
    null
  ],
  [
    'import datetime entier',
    L2,
    `import math, datetime\n${S}${POTS}print((datetime.date(2027, 1, 3) - datetime.date(2026, 12, 20)).days)`,
    null
  ],
  [
    'from math import ceil',
    L2,
    `from math import ceil\nfrom datetime import date\n${S}print(ceil(surface / 10))\n${JOURS}`,
    null
  ],
  ['import math oublié', L2, `from datetime import date\n${S}${POTS}${JOURS}`, 'import math'],
  ['import date oublié', L2, `import math\n${S}${POTS}${JOURS}`, 'from datetime import date'],
  ['round au lieu de ceil', L2, `${IMPORTS}${S}print(round(surface / 10))\n${JOURS}`, 'math.ceil'],
  [
    'un pot de trop pour un compte rond',
    L2,
    `${IMPORTS}${S}print(math.ceil(surface // 10 + 1))\n${JOURS}`,
    'Pour 40 m²'
  ],
  [
    'dates à l’envers',
    L2,
    `${IMPORTS}${S}${POTS}print((date(2026, 12, 20) - date(2027, 1, 3)).days)`,
    'négatif'
  ],
  ['sans .days', L2, `${IMPORTS}${S}${POTS}print(date(2027, 1, 3) - date(2026, 12, 20))`, '.days'],
  [
    'mauvaise année',
    L2,
    `${IMPORTS}${S}${POTS}print((date(2027, 1, 3) - date(2025, 12, 20)).days)`,
    '14 jours'
  ],
  ['jours écrits en dur', L2, `${IMPORTS}${S}${POTS}noel = date(2026, 12, 25)\nprint(14)`, '.days'],
  ['while True et break', L3, TIRAGE + JEU, null],
  ['from import', L3, `from random import randint\nsecret = randint(1, 100)\n${JEU}`, null],
  ['randrange', L3, `import random\nsecret = random.randrange(1, 101)\n${JEU}`, null],
  ['secret en dur', L3, `secret = 42\n${JEU}`, 'tiré au hasard'],
  ['import oublié', L3, `secret = random.randint(1, 100)\n${JEU}`, 'import random'],
  ['mauvaises bornes', L3, `import random\nsecret = random.randint(1, 10)\n${JEU}`, 'de 1 à 10.'],
  [
    'tirage dans la boucle',
    L3,
    `import random\n${JEU.replace('    n += 1\n', '    n += 1\n    secret = random.randint(1, 100)\n')}`,
    '3 fois'
  ],
  [
    'réponses inversées',
    L3,
    TIRAGE + JEU.replace('p < secret', 'p > secret').replace('elif p > secret', 'elif p < secret'),
    'dans cet ordre'
  ],
  ['compteur faux', L3, TIRAGE + JEU.replace('n = 0', 'n = 1'), 'il faut annoncer 3 essais'],
  [
    'ne s’arrête pas',
    L3,
    TIRAGE + JEU.replace('        break', '        print("Bravo")'),
    "s'arrêter"
  ]
]

describe.skipIf(!canRunReal)('chapitre 11 : réponses d’élèves avec un vrai pytest', () => {
  let base: string
  let pythonPath: string

  beforeAll(async () => {
    base = await mkdtemp(join(tmpdir(), 'pyland-modules-test-'))
    const env = await createPytestEnv({
      venvDir: join(base, 'pytest-env'),
      wheelsDir
    }).ensure(python as PythonOk)
    if (!env.ok) throw new Error(`Environnement de pytest impossible : ${env.message}`)
    pythonPath = env.python
  }, 180_000)

  afterAll(async () => {
    await rm(base, { recursive: true, force: true })
  })

  it.each(ANSWERS)(
    '%s (%s)',
    async (_cas, id, answer, expected) => {
      const data = await reader.getVerification(id)
      if (!data.ok) throw new Error(data.message)
      const result = await startVerification({
        pythonPath,
        testsSource: data.testsSource,
        studentCode: answer,
        baseDir: join(base, 'verifs')
      }).result
      if (result.status !== 'termine') throw new Error(JSON.stringify(result))
      const messages = result.tests
        .filter((t) => t.outcome !== 'passed')
        .map((t) => t.message ?? t.outcome)
      if (expected === null) expect(messages).toEqual([])
      else expect(messages.join('\n')).toContain(expected)
    },
    60_000
  )
})
