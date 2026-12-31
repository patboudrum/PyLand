import { cp, mkdtemp, rm, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { detectPython } from '../python/detector'
import { createPytestEnv, type PytestEnvOutcome } from '../python/pytestEnv'
import { parseLessonMeta } from './lessonParsing'
import { createLessonReader } from './lessonReader'
import { createLessonVerifier } from './verifyService'

// Projets guidés, avec le petit projet de `fixtures/lecons` (non livré aux élèves).
const fixtures = join(__dirname, 'fixtures', 'lecons')
const ID = '01-projet-exemple/01-mini-projet'
const reader = createLessonReader(fixtures)
let base: string

beforeAll(async () => {
  base = await mkdtemp(join(tmpdir(), 'pyland-stages-test-'))
})
afterAll(async () => {
  await rm(base, { recursive: true, force: true })
})

describe('meta.yaml d’un projet', () => {
  const stage = (test: string): object => ({ titre: 'T', criteres: [{ texte: 'C', test }] })
  const messages = (meta: object): string => {
    const result = parseLessonMeta({ titre: 'P', ...meta })
    return result.ok ? '' : result.messages.join('\n')
  }

  it('met les critères à la suite et retient leur nombre par étape', () => {
    const result = parseLessonMeta({ titre: 'P', etapes: [stage('test_a'), stage('test_b')] })
    expect(result.ok && result.value.stages).toEqual([
      { title: 'T', criteriaCount: 1 },
      { title: 'T', criteriaCount: 1 }
    ])
    expect(result.ok && result.value.criteria.map((c) => c.test)).toEqual(['test_a', 'test_b'])
  })

  it('explique ce qui ne va pas', () => {
    expect(messages({ etapes: [stage('test_a')] })).toContain('au moins deux étapes')
    expect(messages({ etapes: 'x' })).toContain('au moins deux étapes')
    expect(messages({ etapes: [stage('test_a'), stage('test_a')] })).toContain(
      'Étape n° 2 : Critère n° 1 : le test « test_a » est déjà utilisé'
    )
    expect(messages({ etapes: [stage('test_a'), { titre: 'T' }] })).toContain('Étape n° 2 : ')
    expect(messages({ etapes: [stage('test_a'), {}] })).toContain('« titre » est manquant')
    expect(messages({ etapes: [stage('test_a'), stage('test_b')], criteres: [] })).toContain(
      'retire le champ'
    )
  })
})

describe('lecture d’un projet', () => {
  it('donne les étapes et leurs consignes, sans indices ni solution', async () => {
    const catalog = await reader.list()
    expect(catalog.problems).toEqual([])
    expect(catalog.chapters[0].lessons[0].stageCount).toBe(3)
    const result = await reader.get(ID)
    if (!result.ok) throw new Error(result.message)
    expect(result.lesson.stages?.map((s) => [s.title, s.criteriaCount])).toEqual([
      ['Dire bonjour', 1],
      ["Demander l'âge", 2],
      ['Majeur ou mineur', 1]
    ])
    expect(result.lesson.stages?.[0].text).toContain('Demande le prénom')
    expect(JSON.stringify(result.lesson)).not.toContain('Piste')
    expect(JSON.stringify(result.lesson)).not.toContain('input(')
  })

  it('donne l’aide de l’étape demandée', async () => {
    expect(await reader.getHint(ID, 1, 2)).toMatchObject({ ok: true, text: "Piste de l'étape 2." })
    const solution = await reader.getSolution(ID, 1)
    expect(solution.ok && solution.code).not.toContain('int(input')
  })

  it('refuse une étape absente, ou oubliée', async () => {
    for (const stage of [null, 0, 4, 1.5]) {
      expect((await reader.getHint(ID, 1, stage)).ok, String(stage)).toBe(false)
      expect((await reader.getSolution(ID, stage)).ok, String(stage)).toBe(false)
    }
  })

  it('écarte un projet auquel il manque un fichier d’étape', async () => {
    const copy = join(base, 'incomplet')
    await cp(fixtures, copy, { recursive: true })
    await rm(join(copy, ID, 'etape-2', 'consigne.md'))
    await writeFile(join(copy, ID, 'etape-3', 'indices.md'), '# Indice 1\n\nSeul.\n')
    const { chapters, problems } = await createLessonReader(copy).list()
    expect(chapters).toEqual([])
    expect(problems.map((p) => p.where)).toEqual([
      `${ID}/etape-2/consigne.md`,
      `${ID}/etape-3/indices.md`
    ])
  })
})

const detection = await detectPython(process.platform)
const wheelsDir = join(process.cwd(), 'wheels')

describe.skipIf(detection.status !== 'ok' || !existsSync(wheelsDir))(
  'vérification d’un projet avec un vrai pytest',
  () => {
    let env: PytestEnvOutcome
    beforeAll(async () => {
      if (detection.status !== 'ok') return
      env = await createPytestEnv({ venvDir: join(base, 'env'), wheelsDir }).ensure(detection)
    }, 180_000)

    it('avance étape par étape, une seule fois chacune, puis termine', async () => {
      let passed = 0
      const validated: string[] = []
      let failed = 0
      const verifier = createLessonVerifier({
        reader,
        ensurePytestEnv: async () => env,
        baseDir: join(base, 'verifs'),
        onValidated: (id) => validated.push(id),
        onStagePassed: (_id, stage) => {
          const isNew = stage > passed
          passed = Math.max(passed, stage)
          return isNew
        },
        onFailed: () => failed++
      })
      const check = async (code: string): Promise<unknown> => {
        const response = await verifier.verify(ID, code)
        if (!response.ok) throw new Error(response.message)
        const { result } = response
        return result.status === 'echec' ? (result.stagePassed ?? 'rien') : result.status
      }
      const solution = async (stage: number): Promise<string> => {
        const result = await reader.getSolution(ID, stage)
        if (!result.ok) throw new Error(result.message)
        return result.code
      }
      expect(await check('print("Salut")')).toBe('rien')
      expect(await check(await solution(1))).toBe(1)
      expect(await check(await solution(1))).toBe('rien')
      expect(await check(await solution(2))).toBe(2)
      expect(await check('print("Salut")')).toBe('rien')
      expect(validated).toEqual([])
      expect(await check(await solution(3))).toBe('reussie')
      expect(validated).toEqual([ID])
      expect(failed).toBe(3) // les trois « rien » : une étape nouvelle n'est pas un essai raté
    }, 90_000)
  }
)
