import { existsSync } from 'fs'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { detectPython } from '../python/detector'
import { createPytestEnv } from '../python/pytestEnv'
import type { PythonOk } from '../python/runner'
import type { PytestEnvOutcome } from '../python/pytestEnv'
import type { RawVerification } from '../../shared/verify'
import { createLessonReader } from './lessonReader'
import { parseResults, startVerification, type VerifyOptions } from './verifier'
import { createLessonVerifier } from './verifyService'

// Ces tests lancent un vrai Python et un vrai pytest (installé sans internet dans un environnement
// jetable) : ils sont ignorés sans Python compatible ou sans les fichiers de `npm run fetch:wheels`.
const wheelsDir = join(process.cwd(), 'wheels')
const detection = await detectPython(process.platform)
const python: PythonOk | null = detection.status === 'ok' ? detection : null
const canRunReal = python !== null && existsSync(wheelsDir)
const lessonsDir = join(process.cwd(), 'lecons')

const T = 90_000

describe('parseResults', () => {
  it('lit un résultat par ligne et ignore les lignes illisibles', () => {
    const text = [
      '{"name": "test_a", "outcome": "passed"}',
      'pas du json',
      '{"name": "test_b", "outcome": "failed", "message": "Pas encore"}',
      '{"name": "test_c", "outcome": "inconnu"}',
      '{"name": 3, "outcome": "passed"}',
      '',
      '{"name": "test_d", "outcome": "skipped"}'
    ].join('\n')
    expect(parseResults(text)).toEqual({
      tests: [
        { name: 'test_a', outcome: 'passed' },
        { name: 'test_b', outcome: 'failed', message: 'Pas encore' },
        { name: 'test_d', outcome: 'skipped' }
      ]
    })
  })

  it('repère une erreur de collecte (tests.py cassé)', () => {
    const parsed = parseResults('{"collect_error": "SyntaxError: invalid syntax"}\n')
    expect(parsed.tests).toEqual([])
    expect(parsed.collectError).toBe('SyntaxError: invalid syntax')
  })

  it('accepte un fichier vide', () => {
    expect(parseResults('')).toEqual({ tests: [] })
  })
})

describe.skipIf(!canRunReal)('vérification avec un vrai pytest', () => {
  let base: string
  let pythonPath: string
  let env: PytestEnvOutcome

  beforeAll(async () => {
    base = await mkdtemp(join(tmpdir(), 'pyland-verify-test-'))
    env = await createPytestEnv({
      venvDir: join(base, 'pytest-env'),
      wheelsDir
    }).ensure(python as PythonOk)
    if (!env.ok) throw new Error(`Environnement de pytest impossible : ${env.message}`)
    pythonPath = env.python
  }, 180_000)

  afterAll(async () => {
    await rm(base, { recursive: true, force: true })
  })

  const workDir = (): string => join(base, 'verifs')

  function verify(
    studentCode: string,
    testsSource: string,
    extra: Partial<VerifyOptions> = {}
  ): Promise<RawVerification> {
    return startVerification({
      pythonPath,
      testsSource,
      studentCode,
      baseDir: workDir(),
      ...extra
    }).result
  }

  const names = (result: RawVerification, outcome: string): string[] =>
    'tests' in result ? result.tests.filter((t) => t.outcome === outcome).map((t) => t.name) : []

  const isAlive = (pid: number): boolean => {
    try {
      process.kill(pid, 0)
      return true
    } catch {
      return false
    }
  }

  describe('résultats', () => {
    it(
      'sépare les tests réussis et échoués, avec le message de l’auteur de la leçon',
      async () => {
        const tests = [
          'def test_un(output):',
          '    assert output.strip() == "1"',
          'def test_deux(output):',
          '    assert output.strip() == "2", "Il faut afficher 2."',
          ''
        ].join('\n')
        const result = await verify('print(1)', tests)
        expect(result.status).toBe('termine')
        if (result.status !== 'termine') return
        expect(result.tests).toEqual([
          { name: 'test_un', outcome: 'passed' },
          {
            name: 'test_deux',
            outcome: 'failed',
            message: expect.stringContaining('Il faut afficher 2.')
          }
        ])
      },
      T
    )

    it(
      'fournit `code` et gère accents et fins de ligne',
      async () => {
        const tests = [
          'def test_code(code):',
          '    assert "for " in code',
          'def test_sortie(output):',
          '    assert output == "é à ñ\\n1\\n2\\n"',
          ''
        ].join('\n')
        const result = await verify('print("é à ñ")\nfor i in (1, 2):\n    print(i)\n', tests)
        expect(names(result, 'passed')).toEqual(['test_code', 'test_sortie'])
      },
      T
    )

    it(
      'alimente input() avec les réponses données à run()',
      async () => {
        const tests = [
          'def test_prenom(run):',
          '    assert run(["Zoé"]).strip() == "Salut Zoé"',
          'def test_autre(run):',
          '    assert run(["Léa"]).strip() == "Salut Léa"',
          ''
        ].join('\n')
        const result = await verify('nom = input()\nprint("Salut", nom)\n', tests)
        expect(names(result, 'passed')).toEqual(['test_prenom', 'test_autre'])
      },
      T
    )

    it(
      'rend visibles l’erreur du programme (`erreurs`, `ok`) et une saisie de trop (EOFError)',
      async () => {
        const tests = [
          'def test_plantage(output):',
          '    assert not output.ok',
          '    assert "EOFError" in output.erreurs',
          'def test_syntaxe(run):',
          '    assert run(["x"]).code_retour != 0',
          ''
        ].join('\n')
        const result = await verify('x = input()\n', tests)
        // Sans réponse, input() lève EOFError ; avec une réponse, ce programme réussit : le 2e test échoue.
        expect(names(result, 'passed')).toEqual(['test_plantage'])
        expect(names(result, 'failed')).toEqual(['test_syntaxe'])
      },
      T
    )

    it(
      'une erreur de syntaxe de l’élève fait échouer les tests, sans casser la vérification',
      async () => {
        const tests = 'def test_x(output):\n    assert output.ok, output.erreurs\n'
        const result = await verify('print("Bonjour\n', tests)
        expect(result.status).toBe('termine')
        if (result.status !== 'termine') return
        expect(result.tests[0]).toMatchObject({ name: 'test_x', outcome: 'failed' })
        expect(result.tests[0].message).toContain('SyntaxError')
      },
      T
    )

    it(
      'un tests.py cassé est signalé comme problème de leçon',
      async () => {
        const result = await verify('print(1)', 'def test_x(:\n    pass\n')
        expect(result.status).toBe('erreur-de-lecon')
      },
      T
    )

    it(
      'un tests.py sans aucun test est un problème technique, pas une réussite',
      async () => {
        const result = await verify('print(1)', '# rien\n')
        expect(result.status).toBe('erreur')
      },
      T
    )
  })

  describe('run(ajout=...) : essayer une fonction de l’élève', () => {
    it(
      'exécute l’ajout à la fin du programme, dans le même processus, après son affichage',
      async () => {
        // Le programme se termine par un bloc ouvert, sans retour à la ligne final.
        const student = 'nom = input("Nom ? ")\nprint("debut")\ndef carre(n):\n    return n * n'
        const tests = [
          'def test_ajout(run):',
          '    sortie = run(["Léa"], ajout="print(carre(5))")',
          '    assert sortie.ok, sortie.erreurs',
          '    assert sortie.strip().splitlines()[-1] == "25"',
          '    assert "debut" in sortie',
          'def test_ajout_plusieurs_lignes(run):',
          '    assert run(["Léa"], ajout="x = carre(3)\\nprint(x + 1)").strip().endswith("10")',
          'def test_code_sans_ajout(code, run):',
          '    run(["Léa"], ajout="print(carre(5))")',
          '    assert "carre(5)" not in code',
          ''
        ].join('\n')
        const result = await verify(student, tests)
        expect(names(result, 'passed')).toEqual([
          'test_ajout',
          'test_ajout_plusieurs_lignes',
          'test_code_sans_ajout'
        ])
      },
      T
    )

    it(
      'signale une fonction absente (NameError) sans planter pytest, et le programme seul reste possible',
      async () => {
        const tests = [
          'def test_absente(run):',
          '    sortie = run(ajout="print(carre(5))")',
          '    assert not sortie.ok',
          '    assert "NameError" in sortie.erreurs',
          'def test_seul(run):',
          '    assert run().strip() == "bonjour"',
          ''
        ].join('\n')
        const result = await verify('print("bonjour")\n', tests)
        expect(names(result, 'passed')).toEqual(['test_absente', 'test_seul'])
      },
      T
    )

    it(
      'ne lance une même exécution qu’une fois, mais relance quand l’ajout change',
      async () => {
        const countFile = join(base, 'count-ajout.txt')
        const student = `open(r"${countFile}", "a").write("x")\ndef f():\n    return 1\n`
        const tests = [
          'def test_a(run):',
          '    assert run(ajout="print(f())").strip() == "1"',
          'def test_b(run):',
          '    assert run(ajout="print(f())").strip() == "1"',
          'def test_c(run):',
          '    assert run(ajout="print(f() + 1)").strip() == "2"',
          ''
        ].join('\n')
        const result = await verify(student, tests)
        expect(names(result, 'passed')).toHaveLength(3)
        expect(await readFile(countFile, 'utf8')).toBe('xx')
      },
      T
    )

    it(
      'une boucle infinie dans la fonction essayée échoue avec le message habituel',
      async () => {
        const tests = 'def test_a(run):\n    run(ajout="boucle()", delai=1)\n'
        const student = 'def boucle():\n    while True:\n        pass\n'
        const result = await verify(student, tests)
        expect(result.status).toBe('termine')
        if (result.status !== 'termine') return
        expect(result.tests[0].outcome).toBe('failed')
        expect(result.tests[0].message).toContain("ne s'est pas arrêté")
      },
      T
    )
  })

  describe('run(avant=...) : préparer le terrain avant le programme de l’élève', () => {
    const AVANT = [
      'AVANT = "import random\\nsecret_du_test = 1\\nrandom.randint = lambda a, b: 42"',
      ''
    ].join('\n')

    it.each([
      ['import random', 'import random\nprint(random.randint(1, 100))\n'],
      ['from random import randint', 'from random import randint\nprint(randint(1, 100))\n'],
      ['BOM en tête de fichier', '\ufeffimport random\nprint(random.randint(1, 100))\n']
    ])(
      'fixe le hasard : %s',
      async (_nom, student) => {
        const tests = `${AVANT}def test_a(run):\n    assert run(avant=AVANT).strip() == "42"\n`
        expect(names(await verify(student, tests), 'passed')).toEqual(['test_a'])
      },
      T
    )

    it(
      'ne donne à l’élève ni son import ni ses variables, et ne change pas son code',
      async () => {
        const student = 'print("secret_du_test" in globals())\nprint(random.randint(1, 100))\n'
        const tests = [
          `${AVANT}def test_import_oublie(run):`,
          '    sortie = run(avant=AVANT)',
          '    assert not sortie.ok',
          '    assert "forget to import" in sortie.erreurs',
          '    assert sortie.strip() == "False"',
          'def test_code(code, run):',
          '    run(avant=AVANT)',
          '    assert "42" not in code',
          ''
        ].join('\n')
        const result = await verify(student, tests)
        expect(names(result, 'passed')).toEqual(['test_import_oublie', 'test_code'])
      },
      T
    )

    it(
      'se combine avec les réponses et l’ajout, et relance quand il change',
      async () => {
        const student = 'import random\nn = input()\nx = random.randint(1, 6)'
        const tests = [
          `${AVANT}def test_combine(run):`,
          '    assert run(["Léa"], ajout="print(n, x)", avant=AVANT).strip() == "Léa 42"',
          'def test_autre(run):',
          '    autre = AVANT.replace("42", "7")',
          '    assert run(["Léa"], ajout="print(n, x)", avant=autre).strip() == "Léa 7"',
          'def test_sans(run):',
          '    assert run(["Léa"], ajout="print(n, x <= 6)").strip() == "Léa True"',
          ''
        ].join('\n')
        const result = await verify(student, tests)
        expect(names(result, 'passed')).toHaveLength(3)
      },
      T
    )
  })

  describe('fichiers : un dossier neuf par exécution', () => {
    it(
      'copie les fichiers de la leçon, les remplace ou les retire, et rend ceux du programme',
      async () => {
        const provided = join(base, 'courses.txt')
        await writeFile(provided, 'pain\n', 'utf8')
        const student = [
          'import os',
          'print(sorted(os.listdir()))',
          'if os.path.exists("courses.txt"):',
          '    print(open("courses.txt", encoding="utf-8").read().strip())',
          'open("journal.txt", "a", encoding="utf-8").write("été\\n")'
        ].join('\n')
        const tests = [
          'def test_fournis(run):',
          '    sortie = run()',
          '    assert sortie.splitlines() == ["[\'courses.txt\']", "pain"]',
          '    assert sortie.fichiers == {"courses.txt": "pain\\n", "journal.txt": "été\\n"}',
          'def test_remplace(run):',
          '    assert run(fichiers={"courses.txt": "lait"}).splitlines()[1] == "lait"',
          'def test_retire(run):',
          '    assert run(fichiers={"courses.txt": None}).strip() == "[]"',
          'def test_relance(run):',
          '    suite = run(fichiers=run().fichiers)',
          '    assert suite.fichiers["journal.txt"] == "été\\nété\\n"',
          'def test_binaire(run):',
          '    octets = bytes(range(256)) + b"\\r\\n"',
          '    sortie = run(fichiers={"base.db": octets})',
          '    with open(sortie.dossier + "/base.db", "rb") as f:',
          '        assert f.read() == octets',
          ''
        ].join('\n')
        const files = [{ name: 'courses.txt', path: provided }]
        const result = await verify(student, tests, { files })
        expect(names(result, 'failed')).toEqual([])
        expect(names(result, 'passed')).toHaveLength(5)
        expect(await readFile(provided, 'utf8')).toBe('pain\n')
      },
      T
    )
  })

  describe('robustesse face au code de l’élève', () => {
    it(
      'une boucle infinie échoue proprement, ne s’exécute qu’une fois et ne laisse aucun processus',
      async () => {
        const pidFile = join(base, 'pid.txt')
        const countFile = join(base, 'count.txt')
        const student = [
          'import os',
          `open(r"${pidFile}", "w").write(str(os.getpid()))`,
          `open(r"${countFile}", "a").write("x")`,
          'while True:',
          '    pass',
          ''
        ].join('\n')
        const tests = [
          'def test_a(output):',
          '    assert output',
          'def test_b(output):',
          '    assert output',
          'def test_c(output):',
          '    assert output',
          ''
        ].join('\n')
        const started = Date.now()
        const result = await verify(student, tests, { runTimeoutSeconds: 1 })
        const elapsed = Date.now() - started

        expect(result.status).toBe('termine')
        if (result.status !== 'termine') return
        expect(result.tests).toHaveLength(3)
        for (const t of result.tests) {
          expect(['failed', 'error']).toContain(t.outcome)
          expect(t.message).toContain("ne s'est pas arrêté")
        }
        // Le programme n'a été lancé qu'une fois (une seule attente d'une seconde pour les 3 tests).
        expect(await readFile(countFile, 'utf8')).toBe('x')
        expect(elapsed).toBeLessThan(15_000)
        // Et il n'en reste rien.
        const pid = parseInt(await readFile(pidFile, 'utf8'), 10)
        await new Promise((r) => setTimeout(r, 500))
        expect(isAlive(pid)).toBe(false)
      },
      T
    )

    it(
      'un affichage sans fin est coupé et ne fait pas exploser la mémoire',
      async () => {
        const result = await verify(
          'while True:\n    print("x" * 200)\n',
          'def test_a(output):\n    assert output\n',
          { runTimeoutSeconds: 2 }
        )
        expect(result.status).toBe('termine')
        expect(names(result, 'passed')).toEqual([])
      },
      T
    )

    it(
      'la limite globale arrête tout et garde les résultats déjà obtenus',
      async () => {
        const pidFile = join(base, 'pid-global.txt')
        const tests = [
          'import os, time',
          'def test_rapide():',
          '    assert True',
          'def test_lent():',
          `    open(r"${pidFile}", "w").write(str(os.getpid()))`,
          '    time.sleep(120)',
          ''
        ].join('\n')
        const started = Date.now()
        const result = await verify('print(1)', tests, { timeoutMs: 4000 })
        expect(Date.now() - started).toBeLessThan(15_000)
        expect(result.status).toBe('delai')
        if (result.status !== 'delai') return
        expect(result.tests).toEqual([{ name: 'test_rapide', outcome: 'passed' }])
        const pid = parseInt(await readFile(pidFile, 'utf8'), 10)
        await new Promise((r) => setTimeout(r, 500))
        expect(isAlive(pid)).toBe(false)
      },
      T
    )

    it(
      'peut être annulée en cours de route',
      async () => {
        const tests = 'import time\ndef test_lent():\n    time.sleep(120)\n'
        const handle = startVerification({
          pythonPath,
          testsSource: tests,
          studentCode: 'print(1)',
          baseDir: workDir()
        })
        setTimeout(() => handle.cancel(), 1500)
        const started = Date.now()
        const result = await handle.result
        expect(result.status).toBe('annule')
        expect(Date.now() - started).toBeLessThan(15_000)
      },
      T
    )

    it(
      'peut être annulée avant même le démarrage',
      async () => {
        const handle = startVerification({
          pythonPath,
          testsSource: 'def test_a():\n    pass\n',
          studentCode: 'print(1)',
          baseDir: workDir()
        })
        handle.cancel()
        expect((await handle.result).status).toBe('annule')
      },
      T
    )

    it(
      'supprime son dossier temporaire dans tous les cas',
      async () => {
        await verify('print(1)', 'def test_a():\n    pass\n')
        await verify('print(1)', 'def test_x(:\n')
        await verify('while True: pass', 'def test_a(output):\n    assert output\n', {
          runTimeoutSeconds: 1
        })
        expect(await readdir(workDir())).toEqual([])
      },
      T
    )

    it(
      'ne touche pas aux fichiers de l’élève : le code tourne dans un dossier jetable',
      async () => {
        const result = await verify(
          'import os\nprint(os.path.basename(os.getcwd()))\n',
          'def test_a(output):\n    assert output.strip() == "0"  # essais/0, dans le dossier jetable\n'
        )
        expect(names(result, 'passed')).toEqual(['test_a'])
      },
      T
    )
  })

  describe('createLessonVerifier (enchaînement complet)', () => {
    const reader = createLessonReader(lessonsDir)
    const okEnv = (): Promise<PytestEnvOutcome> => Promise.resolve(env)

    it(
      'vérifie une vraie leçon par son identifiant',
      async () => {
        const verifier = createLessonVerifier({
          reader,
          ensurePytestEnv: okEnv,
          baseDir: workDir()
        })
        const good = await verifier.verify('01-bases/01-premier-print', 'print("Bonjour")\n')
        expect(good).toEqual({
          ok: true,
          result: {
            status: 'reussie',
            criteria: [
              { text: 'Le programme affiche un message', state: 'reussi' },
              { text: 'Le message est « Bonjour »', state: 'reussi' }
            ]
          }
        })
        const bad = await verifier.verify('01-bases/01-premier-print', 'print("Salut")\n')
        expect(bad).toEqual({
          ok: true,
          result: {
            status: 'echec',
            criteria: [
              { text: 'Le programme affiche un message', state: 'reussi' },
              {
                text: 'Le message est « Bonjour »',
                state: 'echoue',
                // Le message écrit par l'auteur de la leçon, sans le détail technique de pytest.
                message: 'Ton programme affiche « Salut » au lieu de « Bonjour ».'
              }
            ]
          }
        })
        // Programme qui ne s'arrête pas : les deux critères échouent, avec le message de PyLand.
        const loop = await verifier.verify('01-bases/01-premier-print', 'while True:\n    pass\n')
        expect(loop.ok && loop.result.status).toBe('echec')
        expect(loop.ok && 'criteria' in loop.result && loop.result.criteria).toEqual([
          {
            text: 'Le programme affiche un message',
            state: 'echoue',
            message: expect.stringContaining('pas arrêté après 5 secondes')
          },
          {
            text: 'Le message est « Bonjour »',
            state: 'echoue',
            message: expect.stringContaining('pas arrêté après 5 secondes')
          }
        ])
      },
      T
    )

    it(
      'ne montre à l’élève aucun charabia de pytest : assert sans message, exception du test, pytest.fail',
      async () => {
        const testsSource = [
          'def test_nu(output):',
          '    assert len(output.splitlines()) == 2',
          'def test_exception(output):',
          '    assert output.splitlines()[5] == "x"',
          'def test_fail(output):',
          '    import pytest',
          '    pytest.fail("Il manque quelque chose.")',
          'def test_message(output):',
          '    assert False, "Mon message."',
          ''
        ].join('\n')
        const criteria = ['test_nu', 'test_exception', 'test_fail', 'test_message'].map((t) => ({
          text: t,
          test: t
        }))
        const verifier = createLessonVerifier({
          reader: {
            getVerification: async () => ({
              ok: true,
              testsSource,
              criteria,
              files: [],
              stageSizes: null
            })
          },
          ensurePytestEnv: okEnv,
          baseDir: workDir()
        })
        const result = await verifier.verify('01-bases/x', 'print(1)')
        expect(result).toEqual({
          ok: true,
          result: {
            status: 'echec',
            criteria: [
              { text: 'test_nu', state: 'echoue' },
              { text: 'test_exception', state: 'echoue' },
              { text: 'test_fail', state: 'echoue', message: 'Il manque quelque chose.' },
              { text: 'test_message', state: 'echoue', message: 'Mon message.' }
            ]
          }
        })
      },
      T
    )

    it(
      'note la réussite (une fois par vérification réussie) ou l’essai raté, et donne les badges gagnés',
      async () => {
        const validated: string[] = []
        const failed: string[] = []
        const verifier = createLessonVerifier({
          reader,
          ensurePytestEnv: okEnv,
          baseDir: workDir(),
          onValidated: (id) => validated.push(id),
          onFailed: (id) => failed.push(id),
          awardBadges: async () => (validated.length > 0 ? ['premier-pas'] : [])
        })
        const bad = await verifier.verify('01-bases/01-premier-print', 'print("Salut")')
        expect(bad).not.toHaveProperty('newBadges')
        expect(validated).toEqual([])
        expect(failed).toEqual(['01-bases/01-premier-print'])
        const good = await verifier.verify('01-bases/01-premier-print', 'print("Bonjour")')
        expect(good).toMatchObject({
          ok: true,
          result: { status: 'reussie' },
          newBadges: ['premier-pas']
        })
        expect(validated).toEqual(['01-bases/01-premier-print'])
        expect(failed).toHaveLength(1)
      },
      T
    )

    it(
      'ne note rien quand la vérification est annulée, ou quand l’environnement est impossible',
      async () => {
        const validated: string[] = []
        const slow = createLessonVerifier({
          reader,
          ensurePytestEnv: async () => {
            await new Promise((r) => setTimeout(r, 100))
            return env
          },
          baseDir: workDir(),
          onValidated: (id) => validated.push(id)
        })
        const pending = slow.verify('01-bases/01-premier-print', 'print("Bonjour")')
        slow.cancel()
        expect(await pending).toMatchObject({ ok: true, result: { status: 'annule' } })

        const noEnv = createLessonVerifier({
          reader,
          ensurePytestEnv: async () => ({
            ok: false,
            reason: 'python-absent',
            message: 'Pas de Python.'
          }),
          baseDir: workDir(),
          onValidated: (id) => validated.push(id)
        })
        expect((await noEnv.verify('01-bases/01-premier-print', 'print("Bonjour")')).ok).toBe(false)
        expect(validated).toEqual([])
      },
      T
    )

    it(
      'une erreur levée en notant la réussite ne change pas le résultat montré à l’élève',
      async () => {
        const verifier = createLessonVerifier({
          reader,
          ensurePytestEnv: okEnv,
          baseDir: workDir(),
          onValidated: () => {
            throw new Error('base indisponible')
          },
          awardBadges: async () => {
            throw new Error('leçons illisibles')
          }
        })
        const result = await verifier.verify('01-bases/01-premier-print', 'print("Bonjour")')
        expect(result).toMatchObject({ ok: true, result: { status: 'reussie' } })
      },
      T
    )

    it(
      'refuse un second Vérifier pendant le premier, puis accepte à nouveau',
      async () => {
        const verifier = createLessonVerifier({
          reader,
          ensurePytestEnv: okEnv,
          baseDir: workDir()
        })
        const first = verifier.verify('01-bases/01-premier-print', 'print("Bonjour")')
        const second = await verifier.verify('01-bases/01-premier-print', 'print("Bonjour")')
        expect(second).toMatchObject({ ok: false, reason: 'deja-en-cours' })
        expect((await first).ok).toBe(true)
        expect((await verifier.verify('01-bases/01-premier-print', 'print(1)')).ok).toBe(true)
      },
      T
    )

    it(
      'annuler pendant la préparation de l’environnement donne « annulé »',
      async () => {
        let release: () => void = () => undefined
        let started: () => void = () => undefined
        const preparing = new Promise<void>((resolve) => (started = resolve))
        const slowEnv = (): Promise<PytestEnvOutcome> =>
          new Promise((resolve) => {
            release = () => resolve(env)
            started()
          })
        const verifier = createLessonVerifier({
          reader,
          ensurePytestEnv: slowEnv,
          baseDir: workDir()
        })
        const pending = verifier.verify('01-bases/01-premier-print', 'print("Bonjour")')
        await preparing // pas un délai fixe : la lecture de la leçon dure plus ou moins longtemps
        verifier.cancel()
        release()
        expect(await pending).toEqual({
          ok: true,
          result: {
            status: 'annule',
            criteria: [
              { text: 'Le programme affiche un message', state: 'non-execute' },
              { text: 'Le message est « Bonjour »', state: 'non-execute' }
            ]
          }
        })
      },
      T
    )
  })
})

// Ces cas n'ont besoin ni de Python ni de pytest.
describe('createLessonVerifier (cas d’erreur simulés)', () => {
  const reader = createLessonReader(lessonsDir)
  const neverCalled = (): Promise<PytestEnvOutcome> => {
    throw new Error('ne devrait pas être appelé')
  }

  it('signale une leçon inconnue sans préparer l’environnement', async () => {
    const verifier = createLessonVerifier({
      reader,
      ensurePytestEnv: neverCalled,
      baseDir: tmpdir()
    })
    expect(await verifier.verify('01-bases/nexiste-pas', 'print(1)')).toMatchObject({
      ok: false,
      reason: 'lecon'
    })
    // Un identifiant qui ressemble à un chemin n'est jamais suivi.
    expect(await verifier.verify('../../etc/passwd', 'print(1)')).toMatchObject({
      ok: false,
      reason: 'lecon'
    })
  })

  it('refuse un code invalide ou trop long', async () => {
    const verifier = createLessonVerifier({
      reader,
      ensurePytestEnv: neverCalled,
      baseDir: tmpdir()
    })
    expect(
      await verifier.verify('01-bases/01-premier-print', 42 as unknown as string)
    ).toMatchObject({ ok: false, reason: 'erreur' })
    expect(await verifier.verify('01-bases/01-premier-print', 'x'.repeat(1_000_001))).toMatchObject(
      { ok: false, reason: 'erreur' }
    )
  })

  it('transmet l’échec de l’environnement avec son détail', async () => {
    const verifier = createLessonVerifier({
      reader,
      ensurePytestEnv: async () => ({
        ok: false,
        reason: 'venv-indisponible',
        message: 'Il manque python3-venv.',
        detail: 'ensurepip is not available'
      }),
      baseDir: tmpdir()
    })
    expect(await verifier.verify('01-bases/01-premier-print', 'print(1)')).toEqual({
      ok: false,
      reason: 'environnement',
      message: 'Il manque python3-venv.',
      detail: 'ensurepip is not available'
    })
  })

  it('distingue l’absence de Python', async () => {
    const verifier = createLessonVerifier({
      reader,
      ensurePytestEnv: async () => ({
        ok: false,
        reason: 'python-absent',
        message: 'Pas de Python.'
      }),
      baseDir: tmpdir()
    })
    expect(await verifier.verify('01-bases/01-premier-print', 'print(1)')).toMatchObject({
      ok: false,
      reason: 'python-absent'
    })
  })

  it('libère le verrou après un échec (on peut réessayer)', async () => {
    let fail = true
    const verifier = createLessonVerifier({
      reader,
      ensurePytestEnv: async () =>
        fail
          ? { ok: false, reason: 'echec', message: 'Raté.' }
          : { ok: false, reason: 'echec', message: 'Raté encore.' },
      baseDir: tmpdir()
    })
    expect((await verifier.verify('01-bases/01-premier-print', 'print(1)')).ok).toBe(false)
    fail = false
    expect(await verifier.verify('01-bases/01-premier-print', 'print(1)')).toMatchObject({
      reason: 'environnement',
      message: 'Raté encore.'
    })
  })
})
