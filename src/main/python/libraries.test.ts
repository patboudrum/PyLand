import { existsSync } from 'fs'
import { mkdtemp, readdir, readFile, rm } from 'fs/promises'
import { tmpdir } from 'os'
import { delimiter, join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { RawVerification } from '../../shared/verify'
import { createLanguageService } from '../language/pyrightService'
import { startVerification } from '../lessons/verifier'
import { librariesEnv } from './libraries'
import { createPytestEnv } from './pytestEnv'
import { pythonsWithTkinter } from './pythons.testkit'
import { startRun, type PythonOk } from './runner'
import { startStepping, type StepHandle } from './stepper/stepper'

// CustomTkinter livré avec PyLand, avec un vrai Python (chaque version installée), sans internet.
// Ignoré sans Tkinter, sans écran, ou sans les dossiers de `npm run fetch:wheels`.
const wheelsDir = join(process.cwd(), 'wheels')
const librariesDir = join(process.cwd(), 'bibliotheques')
const ready = existsSync(wheelsDir) && existsSync(librariesDir)
const pythons = ready ? await pythonsWithTkinter() : []
const T = 90_000

describe('librariesEnv', () => {
  it('place les bibliothèques de PyLand avant le PYTHONPATH de l’élève, sans le perdre', () => {
    expect(librariesEnv('/libs', {})).toEqual({ PYTHONPATH: '/libs' })
    expect(librariesEnv('/libs', { PYTHONPATH: '/perso' })).toEqual({
      PYTHONPATH: `/libs${delimiter}/perso`
    })
  })

  it('ne change rien sans dossier', () => {
    expect(librariesEnv(undefined, { PYTHONPATH: '/perso' })).toEqual({})
  })
})

it.skipIf(!existsSync(librariesDir))('livre la licence de chaque bibliothèque', async () => {
  const infos = (await readdir(librariesDir)).filter((name) => name.endsWith('.dist-info'))
  expect(infos).toHaveLength(3)
  for (const info of infos) {
    const files = await readdir(join(librariesDir, info), { recursive: true })
    const license = files.find((name) => /(^|[\\/])LICENSE$/.test(name))
    expect(license, info).toBeDefined()
    expect((await readFile(join(librariesDir, info, license!), 'utf8')).length).toBeGreaterThan(100)
  }
})

/** Fenêtre cachée ; le clic est fait par le programme, qui se termine tout seul. */
const CLICK_PROGRAM = `import customtkinter as ctk

def dire():
    print("clic")

fenetre = ctk.CTk()
fenetre.withdraw()
bouton = ctk.CTkButton(fenetre, text="OK", command=dire)
bouton.grid(row=0, column=0)
bouton.invoke()
fenetre.destroy()
`

const WINDOW_PROGRAM = `import customtkinter as ctk

def envoyer():
    reponse.configure(text=f"{champ.get()} {sucre.get()} {nuit.get()} {choix.get()} {taille.get()}")

ctk.set_appearance_mode("dark")
fenetre = ctk.CTk()
fenetre.title("Commande")
cadre = ctk.CTkFrame(fenetre)
cadre.grid(row=0, column=0)
champ = ctk.CTkEntry(cadre)
champ.grid(row=0, column=0)
sucre = ctk.CTkCheckBox(cadre, text="Sucre")
sucre.grid(row=1, column=0)
nuit = ctk.CTkSwitch(cadre, text="Mode nuit")
nuit.grid(row=2, column=0)
choix = ctk.StringVar(value="rien")
ctk.CTkRadioButton(cadre, text="Thé", variable=choix, value="the").grid(row=3, column=0)
taille = ctk.CTkOptionMenu(cadre, values=["petit", "grand"])
taille.grid(row=4, column=0)
ctk.CTkSlider(cadre, from_=0, to=10).grid(row=5, column=0)
ctk.CTkComboBox(cadre, values=["a"]).grid(row=6, column=0)
ctk.CTkButton(fenetre, text="Envoyer", command=envoyer).grid(row=1, column=0)
reponse = ctk.CTkLabel(fenetre, text="")
reponse.grid(row=2, column=0)
fenetre.mainloop()
`

describe.skipIf(pythons.length === 0).each(pythons.map((p) => [p.version, p] as const))(
  'CustomTkinter livré avec PyLand, avec Python %s',
  (_version, python: PythonOk) => {
    let base: string
    let venvPython: string
    let libraryDir: string

    beforeAll(async () => {
      base = await mkdtemp(join(tmpdir(), 'pyland-ctk-test-'))
      const env = await createPytestEnv({ venvDir: join(base, 'env'), wheelsDir }).ensure(python)
      if (!env.ok) throw new Error(env.message)
      venvPython = env.python
      libraryDir = env.libraryDir
    }, 180_000)
    afterAll(async () => {
      await rm(base, { recursive: true, force: true })
    })

    const run = (code: string, libraries: string): Promise<{ stdout: string; stderr: string }> =>
      new Promise((resolve, reject) => {
        const output = { stdout: '', stderr: '' }
        startRun({
          python,
          code,
          baseDir: join(base, 'runs'),
          librariesDir: libraries,
          events: {
            onOutput: (stream, text) => (output[stream as 'stdout' | 'stderr'] += text),
            onExit: () => resolve(output)
          }
        }).catch(reject)
      })

    const verify = (studentCode: string, testsSource: string): Promise<RawVerification> =>
      startVerification({
        pythonPath: venvPython,
        testsSource,
        studentCode,
        librariesDir,
        baseDir: join(base, 'verifs')
      }).result

    it.concurrent(
      'Exécuter : la fenêtre s’ouvre et le bouton réagit',
      async () => {
        expect(await run(CLICK_PROGRAM, librariesDir)).toEqual({ stdout: 'clic\n', stderr: '' })
      },
      T
    )

    it.concurrent(
      'dossier absent : les autres programmes marchent toujours',
      async () => {
        const missing = join(base, 'absent')
        expect(await run('import tkinter\nprint("ok")', missing)).toEqual({
          stdout: 'ok\n',
          stderr: ''
        })
      },
      T
    )

    it.concurrent(
      'pas à pas : s’arrête dans le programme, jamais dans la bibliothèque',
      async () => {
        const lines: number[] = []
        const output = { stdout: '', stderr: '' }
        let handle: StepHandle | undefined
        const exit = await new Promise<{ exitCode: number | null }>((resolve, reject) => {
          startStepping({
            python,
            code: CLICK_PROGRAM,
            baseDir: join(base, 'steps'),
            libraryDir,
            librariesDir,
            events: {
              onOutput: (stream, text) => (output[stream as 'stdout' | 'stderr'] += text),
              onPause: (pause) => {
                lines.push(pause.line)
                handle!.step()
              },
              onExit: resolve
            }
          }).then((h) => (handle = h), reject)
        })
        expect(exit.exitCode).toBe(0)
        expect(output).toEqual({ stdout: 'clic\n', stderr: '' })
        // Chaque ligne dans l'ordre, et la fonction `dire` (ligne 4) pendant le clic.
        expect([...new Set(lines)]).toEqual([1, 3, 6, 7, 8, 9, 10, 4, 11])
      },
      T
    )

    it.concurrent(
      'Vérifier : écrit, coche, choisit et clique dans une fenêtre CustomTkinter',
      async () => {
        const tests = `from pyland_plugin import cliquer, ecrire
def test_fenetre(fenetre):
    f = fenetre([ecrire("Léa"), cliquer("Sucre"), cliquer("Mode nuit"), cliquer("Thé"), cliquer("Envoyer")])
    assert f.titre == "Commande"
    assert "Léa 1 1 the petit" in f.textes, f.textes
    assert f.trouver("champ")[0].valeur == "Léa"
    assert len(f.trouver("bouton")) == len(f.trouver("option")) == 1 and len(f.trouver("liste")) == 2

def test_bibliotheque_de_pyland(run):
    sortie = run(ajout="print(ctk.__version__, ctk.__file__)", avant="import tkinter; tkinter.Misc.mainloop = lambda *a: None")
    assert sortie.startswith("6.0.0 ") and "bibliotheques" in sortie, sortie + sortie.erreurs

def test_pytest_n_y_a_pas_acces():
    import importlib.util
    assert importlib.util.find_spec("customtkinter") is None
`
        const result = await verify(WINDOW_PROGRAM, tests)
        expect(result).toMatchObject({ status: 'termine' })
        expect(
          result.status === 'termine' && result.tests.map((t) => [t.outcome, t.message])
        ).toEqual([
          ['passed', undefined],
          ['passed', undefined],
          ['passed', undefined]
        ])
      },
      T
    )
  }
)

describe.skipIf(pythons.length === 0)('autocomplétion de CustomTkinter', () => {
  it(
    'propose ses éléments, leurs méthodes et leurs paramètres',
    async () => {
      const dir = await mkdtemp(join(tmpdir(), 'pyland-ctk-lang-'))
      const service = createLanguageService({
        command: process.execPath,
        serverScript: join(process.cwd(), 'node_modules', 'pyright', 'langserver.index.js'),
        rootDir: dir,
        librariesDir,
        requestTimeoutMs: 20_000,
        getPythonPath: async () => pythons[0].executable
      })
      const ask = (
        last: string
      ): { documentPath: string; text: string; line: number; column: number } => ({
        documentPath: join(dir, 'essai.py'),
        text: `import customtkinter as ctk\n${last}`,
        line: last.split('\n').length,
        column: last.split('\n').at(-1)!.length
      })
      try {
        const names = (await service.complete(ask('ctk.'))).map((s) => s.label)
        expect(names).toEqual(expect.arrayContaining(['CTk', 'CTkButton', 'set_appearance_mode']))
        const methods = await service.complete(ask('b = ctk.CTkButton(ctk.CTk())\nb.'))
        expect(methods.map((s) => s.label)).toEqual(expect.arrayContaining(['configure', 'grid']))
        const help = await service.signatureHelp(ask('ctk.CTkButton('))
        expect(help?.signatures[0].label).toContain('text')
      } finally {
        service.stop()
        await rm(dir, { recursive: true, force: true, maxRetries: 5 })
      }
    },
    T
  )
})
