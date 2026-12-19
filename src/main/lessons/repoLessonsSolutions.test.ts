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
import type { RawVerification } from '../../shared/verify'
import { createLessonReader } from './lessonReader'
import { startVerification } from './verifier'

// Contrôle de chaque leçon du dépôt (`lecons/`) avec un vrai Python et un vrai pytest :
//  1. `solution.py` réussit tous les critères ;
//  2. `depart.py` n'en réussit pas au moins un (sinon l'exercice serait déjà fait) ;
//  3. chaque `assert` de `tests.py` porte un message pour l'élève (règle d'écriture des leçons).
// Ignoré sans Python compatible ou sans les fichiers de `npm run fetch:wheels`.
const execFileAsync = promisify(execFile)
const wheelsDir = join(process.cwd(), 'wheels')
const lessonsDir = join(process.cwd(), 'lecons')
const detection = await detectPython(process.platform)
const python: PythonOk | null = detection.status === 'ok' ? detection : null
const canRunReal = python !== null && existsSync(wheelsDir)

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

  const verify = (studentCode: string, testsSource: string): Promise<RawVerification> =>
    startVerification({
      pythonPath,
      testsSource,
      studentCode,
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

  for (const lesson of lessons) {
    describe(lesson.id, () => {
      it(
        'la solution réussit tous les critères',
        async () => {
          const data = await reader.getVerification(lesson.id)
          if (!data.ok) throw new Error(data.message)
          const solution = await readFile(lessonFile(lesson.id, 'solution.py'), 'utf8')
          const result = await verify(solution, data.testsSource)
          const passed = passedTests(result)
          const missing = data.criteria.filter((c) => !passed.has(c.test)).map((c) => c.test)
          expect(missing, describeFailures(result)).toEqual([])
        },
        T
      )

      it(
        'le code de départ ne réussit pas tous les critères',
        async () => {
          const data = await reader.getVerification(lesson.id)
          if (!data.ok) throw new Error(data.message)
          const start = await readFile(lessonFile(lesson.id, 'depart.py'), 'utf8')
          const result = await verify(start, data.testsSource)
          const passed = passedTests(result)
          const failing = data.criteria.filter((c) => !passed.has(c.test))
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
