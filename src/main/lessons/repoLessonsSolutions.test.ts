import { execFile } from 'child_process'
import { existsSync } from 'fs'
import { mkdtemp, readFile, rm } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { promisify } from 'util'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { detectPython } from '../python/detector'
import { createPytestEnv, type PytestEnvOutcome } from '../python/pytestEnv'
import type { PythonOk } from '../python/runner'
import { countPassedStages } from '../../shared/stages'
import type { CriterionResult, RawVerification } from '../../shared/verify'
import { createLessonReader, type LessonFile } from './lessonReader'
import { startVerification } from './verifier'
import { buildVerification } from './verifyResults'

// Contrôle de chaque leçon du dépôt (`lecons/`) avec un vrai Python et un vrai pytest :
//  1. `solution.py` réussit tous les critères ;
//  2. `depart.py` n'en réussit pas au moins un (sinon l'exercice serait déjà fait) ;
//  3. chaque `assert` de `tests.py` porte un message pour l'élève (règle d'écriture des leçons).
// Ignoré sans Python compatible ou sans les fichiers de `npm run fetch:wheels`.
const execFileAsync = promisify(execFile)
const wheelsDir = join(process.cwd(), 'wheels')
const librariesDir = join(process.cwd(), 'bibliotheques')
const lessonsDir = join(process.cwd(), 'lecons')
const detection = await detectPython(process.platform)
const python: PythonOk | null = detection.status === 'ok' ? detection : null
const canRunReal = python !== null && existsSync(wheelsDir) && existsSync(librariesDir)

const catalog = await createLessonReader(lessonsDir).list()
const lessons = catalog.chapters.flatMap((chapter) => chapter.lessons)
const reader = createLessonReader(lessonsDir)
const lessonFile = (id: string, name: string): string => join(lessonsDir, ...id.split('/'), name)

// Liste les lignes des `assert` sans message (analyse de `tests.py` par Python lui-même).
const ASSERTS_WITHOUT_MESSAGE = [
  'import ast, sys',
  'tree = ast.parse(open(sys.argv[1], encoding="utf-8").read())',
  'print(",".join(str(n.lineno) for n in ast.walk(tree) if isinstance(n, ast.Assert) and n.msg is None))'
].join('\n')

const T = 60_000

describe('dossier lecons/ du dépôt : contenu', () => {
  it('contient des leçons', () => {
    expect(lessons.length).toBeGreaterThan(0)
  })
})

describe.skipIf(!canRunReal)('leçons du dépôt avec un vrai pytest', () => {
  let base: string
  let pythonPath: string

  beforeAll(async () => {
    base = await mkdtemp(join(tmpdir(), 'pyland-lessons-test-'))
    const env: PytestEnvOutcome = await createPytestEnv({
      venvDir: join(base, 'pytest-env'),
      wheelsDir
    }).ensure(python as PythonOk)
    if (!env.ok) throw new Error(`Environnement de pytest impossible : ${env.message}`)
    pythonPath = env.python
  }, 180_000)

  afterAll(async () => {
    await rm(base, { recursive: true, force: true })
  })

  const verify = (
    studentCode: string,
    lesson: { testsSource: string; files: LessonFile[] }
  ): Promise<RawVerification> =>
    startVerification({
      pythonPath,
      testsSource: lesson.testsSource,
      files: lesson.files,
      studentCode,
      librariesDir,
      baseDir: join(base, 'verifs')
    }).result

  /** Tests réussis, ou une description lisible de l'échec de la vérification. */
  function passedTests(result: RawVerification): Set<string> {
    if (result.status !== 'termine') {
      throw new Error(`La vérification n'a pas abouti : ${JSON.stringify(result)}`)
    }
    return new Set(result.tests.filter((t) => t.outcome === 'passed').map((t) => t.name))
  }

  function describeFailures(result: RawVerification): string {
    if (result.status !== 'termine') return JSON.stringify(result)
    return result.tests
      .filter((t) => t.outcome !== 'passed')
      .map((t) => `${t.name} : ${t.message ?? t.outcome}`)
      .join(' | ')
  }

  // Un message juste n'est pas refusé pour un point, un accent ou une majuscule (`simplifie`) ;
  // un message réellement faux l'est toujours.
  const AGE = 'age = int(input("Âge ?"))\n'
  const NOTE = 'n = int(input("Note ?"))\n'
  const mentions = (bien: string): string =>
    `${NOTE}if n < 0 or n > 20:\n    print("note invalide.")\nelif n >= 16:\n    print("Tres Bien !")\n` +
    `elif n >= 12:\n    print("${bien}")\nelif n >= 10:\n    print("passable")\nelse:\n    print("Insuffisant.")\n`
  const VILLE = 'prenom = "Léa"\nville = "Lyon"\n'
  it.each([
    ['01-bases/01-premier-print', 'print("bonjour !")', true],
    ['01-bases/01-premier-print', 'print("Bonsoir")', false],
    ['01-bases/02-plusieurs-lignes', 'print("Bonjour.")\nprint("Pyland")', true],
    ['01-bases/02-plusieurs-lignes', 'print("Bonjour PyLand")', false],
    [
      '01-bases/03-commentaires',
      '# Salue\nprint("Bonjour!")\n# print("Message secret")\nprint("au revoir.")',
      true
    ],
    ['01-bases/04-premiere-erreur', 'print("Bonjour")\nprint("Au revoir !")', true],
    ['01-bases/04-premiere-erreur', 'print("Au revoir")\nprint("Bonjour")', false],
    [
      '02-variables/01-variables',
      'ville = "paris"\nprint(ville)\nville = "Lyon."\nprint(ville)',
      true
    ],
    [
      '02-variables/03-texte',
      `${VILLE}print(f"{prenom} habite a {ville}.")\nprint(len(prenom))`,
      true
    ],
    [
      '02-variables/03-texte',
      `${VILLE}print(prenom + "habite à" + ville)\nprint(len(prenom))`,
      false
    ],
    ['03-saisie/01-demander-texte', 'p = input("Nom ?")\nprint(f"Bonjour {p}!")', true],
    ['03-saisie/01-demander-texte', 'p = input("Nom ?")\nprint("Bonjour" + p)', false],
    [
      '04-conditions/01-si-sinon',
      `${AGE}if age >= 18:\n    print("Tu es majeur")\nelse:\n    print("tu es mineur !")`,
      true
    ],
    [
      '04-conditions/01-si-sinon',
      `${AGE}if age >= 18:\n    print("Tu es mineur")\nelse:\n    print("Tu es majeur")`,
      false
    ],
    ['04-conditions/02-plusieurs-cas', mentions('bien'), true],
    ['04-conditions/02-plusieurs-cas', mentions('Très bien'), false],
    [
      '04-conditions/02-plusieurs-cas',
      mentions('bien').replace(
        '    print("Tres Bien !")',
        '    print("bien")\n    print("Tres Bien !")'
      ),
      false
    ],
    [
      '05-boucles/03-break',
      'while True:\n    m = input("Mot ?")\n    if m == "python":\n        break\n    print("mauvais mot de passe !")\nprint("Accès autorisé.")',
      true
    ],
    [
      '06-listes/01-listes',
      'fruits = ["pomme", "banane", "cerise"]\nfruits.append("Kiwi")\nprint(fruits[1])\nfor f in fruits:\n    print(f)\nprint(len(fruits))',
      true
    ],
    [
      '07-fonctions/02-plusieurs-parametres',
      'def saluer(p, s="Bonjour"):\n    print(f"{s} {p}!")\nsaluer("Léa")\nsaluer("Tom", "Coucou")',
      true
    ]
  ])(
    'ponctuation, accents et majuscules : %s, %j → %s',
    async (id, answer, accepted) => {
      const data = await reader.getVerification(id)
      if (!data.ok) throw new Error(data.message)
      const result = await verify(answer, data)
      const passed = passedTests(result)
      const ok = data.criteria.every((c) => passed.has(c.test))
      expect(ok, describeFailures(result)).toBe(accepted)
    },
    T
  )

  for (const lesson of lessons) {
    describe(lesson.id, () => {
      it(
        'la solution réussit tous les critères',
        async () => {
          const data = await reader.getVerification(lesson.id)
          if (!data.ok) throw new Error(data.message)
          // Projet guidé : la solution d'une étape réussit cette étape et les précédentes, pas la suite.
          const sizes = data.stageSizes ?? [data.criteria.length]
          for (const [index] of sizes.entries()) {
            const stage = data.stageSizes ? index + 1 : null
            const solution = await reader.getSolution(lesson.id, stage)
            if (!solution.ok) throw new Error(solution.message)
            const result = await verify(solution.code, data)
            const { criteria } = buildVerification(result, data.criteria) as {
              criteria: CriterionResult[]
            }
            expect(
              countPassedStages(sizes, criteria),
              `étape ${stage} : ${describeFailures(result)}`
            ).toBe(index + 1)
          }
        },
        T
      )

      it(
        'le code de départ ne réussit pas tous les critères',
        async () => {
          const data = await reader.getVerification(lesson.id)
          if (!data.ok) throw new Error(data.message)
          const start = await readFile(lessonFile(lesson.id, 'depart.py'), 'utf8')
          const result = await verify(start, data)
          const passed = passedTests(result)
          const first = data.criteria.slice(0, data.stageSizes?.[0]) // projet : la première étape
          const failing = first.filter((c) => !passed.has(c.test))
          expect(failing.length, "l'exercice est déjà réussi au départ").toBeGreaterThan(0)
        },
        T
      )

      it('chaque assert de tests.py a un message pour l’élève', async () => {
        const testsPath = lessonFile(lesson.id, 'tests.py')
        const { stdout } = await execFileAsync(
          (python as PythonOk).executable,
          ['-I', '-c', ASSERTS_WITHOUT_MESSAGE, testsPath],
          { timeout: 15_000 }
        )
        expect(stdout.trim(), 'lignes des assert sans message').toBe('')
      })
    })
  }
})
