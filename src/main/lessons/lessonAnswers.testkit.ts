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

// Banc d'essai commun aux chapitres : bonnes et mauvaises réponses d'élèves, avec un vrai pytest.
// Ignoré sans Python compatible ou sans les fichiers de `npm run fetch:wheels`.
const wheelsDir = join(process.cwd(), 'wheels')
const librariesDir = join(process.cwd(), 'bibliotheques')
const detection = await detectPython(process.platform)
const python: PythonOk | null = detection.status === 'ok' ? detection : null
const canRunReal = python !== null && existsSync(wheelsDir) && existsSync(librariesDir)
const reader = createLessonReader(join(process.cwd(), 'lecons'))

/** [cas, leçon, réponse, null si elle est acceptée, sinon un morceau du message attendu] */
export type StudentAnswer = [string, string, string, string | null]

/** Déclare un test par réponse : elle doit être acceptée, ou refusée avec le message attendu. */
export function describeAnswers(title: string, answers: StudentAnswer[]): void {
  describe.skipIf(!canRunReal)(title, () => {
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

    it.each(answers)(
      '%s (%s)',
      async (_cas, id, answer, expected) => {
        const data = await reader.getVerification(id)
        if (!data.ok) throw new Error(data.message)
        const result = await startVerification({
          pythonPath,
          testsSource: data.testsSource,
          studentCode: answer,
          files: data.files,
          librariesDir,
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
}
