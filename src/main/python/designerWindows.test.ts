import { execFile } from 'child_process'
import { existsSync } from 'fs'
import { mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { promisify } from 'util'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { LIBRARIES } from '../../shared/designer/catalog'
import { COLOR_NAMES, transparentAllowed } from '../../shared/designer/colors'
import {
  allElements,
  type Design,
  type DesignLibrary,
  type ElementKind,
  type Settings
} from '../../shared/designer/design'
import { design, element, randomDesign } from '../../shared/designer/designer.testkit'
import { newProgram, updateProgram } from '../../shared/designer/program'
import { addFunction, commandProblem } from '../../shared/designer/studentFunctions'
import { librariesEnv } from './libraries'
import { pythonsWithTkinter } from './pythons.testkit'

// Le code écrit par le concepteur, exécuté par chaque version de Python installée : la vraie fenêtre
// doit contenir les éléments du dessin. Ignoré sans Tkinter, sans écran, ou sans `bibliotheques/`.
const librariesDir = join(process.cwd(), 'bibliotheques')
const pythons = existsSync(librariesDir) ? await pythonsWithTkinter() : []
const DESIGNS = 25

/** Lance chaque programme dans le même Python, et décrit sa fenêtre au moment de `mainloop()`. */
const DRIVER = `import json, sys, tkinter

def decrire(variables):
    fenetre = variables["fenetre"]
    fenetre.update()
    noms = {id(v): n for n, v in variables.items()}
    elements = {}
    for nom, v in variables.items():
        if nom == "fenetre" or not isinstance(v, tkinter.Misc) or not v.winfo_exists():
            continue
        place = v.grid_info()
        valeur = None
        if hasattr(v, "get") and type(v).__name__ in ("CTkSwitch", "CTkCheckBox", "CTkSlider"):
            valeur = v.get()
        elements[nom] = {
            "classe": type(v).__name__,
            "parent": noms.get(id(v.master)),
            "case": [place["row"], place["column"], place["columnspan"]],
            "texte": str(v.cget("text")) if nom.split("_")[0] in ("label", "button", "check", "radio", "switch") else None,
            "valeur": valeur,
        }
    departs = {n: v.get() for n, v in variables.items() if isinstance(v, tkinter.Variable)}
    return {"titre": fenetre.title(), "elements": elements, "departs": departs}

resultats = []
for programme in json.load(open(sys.argv[1], encoding="utf-8")):
    variables = {"agir": lambda *a: None, "éteindre": lambda *a: None}
    tkinter.Misc.mainloop = lambda self, n=0: resultats.append(decrire(variables))
    if "customtkinter" in programme:
        import customtkinter
        customtkinter.CTk.mainloop = tkinter.Misc.mainloop
    exec(compile(programme, "programme.py", "exec"), variables)
    variables["fenetre"].destroy()
print(json.dumps(resultats))
`

interface Described {
  titre: string
  elements: Record<
    string,
    { classe: string; parent: string; case: number[]; texte: string | null; valeur: number | null }
  >
  departs: Record<string, string | boolean>
}

/** Ce que la vraie fenêtre doit contenir. */
function expected(design: Design): Described {
  const result: Described = { titre: design.window.title, elements: {}, departs: {} }
  const spec = LIBRARIES[design.library]
  const visit = (children: Design['window']['grid']['children'], parent: string): void => {
    for (const { kind, name, settings, place, grid } of children) {
      const { from, to, start, checked, variable, value } = settings
      let amount: number | null = null
      if (kind === 'slider')
        amount = typeof start === 'number' ? start : (Number(from) + Number(to)) / 2
      else if (design.library === 'customtkinter' && (kind === 'check' || kind === 'switch'))
        amount = checked ? 1 : 0
      result.elements[name] = {
        classe: spec.elements[kind]!.pythonClass,
        parent,
        case: [place.row, place.column, place.columnSpan],
        texte: settings.text === undefined ? null : String(settings.text),
        valeur: amount
      }
      if (typeof variable === 'string' && (checked || kind === 'check'))
        result.departs[variable] = kind === 'radio' ? String(value) : checked === true
      if (grid) visit(grid.children, name)
    }
  }
  visit(design.window.grid.children, 'fenetre')
  return result
}

describe.skipIf(pythons.length === 0).each(pythons.map((p) => [p.version, p] as const))(
  'fenêtres dessinées, avec Python %s',
  (_version, python) => {
    let dir: string
    beforeAll(async () => {
      dir = await mkdtemp(join(tmpdir(), 'pyland-designer-test-'))
      await writeFile(join(dir, 'driver.py'), DRIVER, 'utf8')
    })
    afterAll(() => rm(dir, { recursive: true, force: true }))

    it.each<DesignLibrary>(['tkinter', 'customtkinter'])(
      '%s : la vraie fenêtre est celle du dessin',
      async (library) => {
        const designs = Array.from({ length: DESIGNS }, (_, seed) => randomDesign(library, seed))
        // Tous les éléments du catalogue doivent être essayés.
        const kinds = new Set(designs.flatMap((d) => allElements(d.window.grid).map((e) => e.kind)))
        expect([...kinds].sort()).toEqual(Object.keys(LIBRARIES[library].elements).sort())

        const programs = designs.map((d) => {
          const result = newProgram(d)
          if (result.status !== 'ok') throw new Error(JSON.stringify(result.problems))
          return result.code
        })
        const file = join(dir, `${library}.json`)
        await writeFile(file, JSON.stringify(programs), 'utf8')
        const { stdout } = await promisify(execFile)(
          python.executable,
          ['-X', 'utf8', join(dir, 'driver.py'), file],
          { env: { ...process.env, ...librariesEnv(librariesDir) }, maxBuffer: 10_000_000 }
        )
        const real = JSON.parse(stdout.trim().split('\n').pop()!) as Described[]
        expect(real).toHaveLength(DESIGNS)
        real.forEach((window, i) => expect(window, programs[i]).toEqual(expected(designs[i])))
      },
      120_000
    )

    it.each<DesignLibrary>(['tkinter', 'customtkinter'])(
      '%s : chaque élément lance la fonction créée pour lui',
      async (library) => {
        const settings: Partial<Record<ElementKind, Settings>> = {
          button: { text: 'B' },
          check: { text: 'C', checked: false, ...(library === 'tkinter' && { variable: 'v' }) },
          radio: { text: 'R', variable: 'choix', value: 'r', checked: true },
          switch: { text: 'I', checked: false },
          slider: { from: 0, to: 10 },
          menu: { values: ['un', 'deux'] }
        }
        const kinds = (Object.keys(LIBRARIES[library].elements) as ElementKind[]).filter((kind) =>
          LIBRARIES[library].elements[kind]!.settings.some((s) => s.id === 'command')
        )
        const all = kinds.map((kind, row) => element(kind, `e_${kind}`, { row }, settings[kind]))
        const first = newProgram(design(library, all))
        if (first.status !== 'ok') throw new Error(JSON.stringify(first.problems))
        let { code } = first
        for (const e of all) {
          code = addFunction(code, `agir_${e.name}`, e)!.code
          expect(commandProblem(code, e.kind, `agir_${e.name}`)).toBeNull()
          e.settings = { ...e.settings, command: `agir_${e.name}` }
        }
        const linked = updateProgram(code, design(library, all))
        if (linked.status !== 'ok') throw new Error(JSON.stringify(linked.problems))

        // À la place de `mainloop()` : on se sert de chaque élément, comme l'élève.
        const use = `fenetre.update()
from types import SimpleNamespace
for nom, e in list(globals().items()):
    if nom.startswith("e_"):
        if nom == "e_slider":
            e._clicked(SimpleNamespace(x=0, y=5))
        elif nom == "e_menu":
            e._dropdown_callback("deux")
        elif hasattr(e, "invoke"):
            e.invoke()
        else:
            e.toggle()
fenetre.destroy()
`
        const file = join(dir, `commands-${library}.py`)
        await writeFile(file, linked.code.replace('fenetre.mainloop()\n', use), 'utf8')
        const { stdout } = await promisify(execFile)(python.executable, ['-X', 'utf8', file], {
          env: { ...process.env, ...librariesEnv(librariesDir) }
        })
        const expectedLine: Partial<Record<ElementKind, string>> = {
          slider: 'Nouvelle valeur de e_slider : 0',
          menu: 'Nouvelle valeur de e_menu : deux'
        }
        const lines = stdout.trim().split(/\r?\n/)
        expect(lines.map((line) => line.replace(/\.0$/, ''))).toEqual(
          kinds.map((kind) => expectedLine[kind] ?? `Clic sur e_${kind}`)
        )
      },
      60_000
    )

    it('les couleurs proposées sont connues de Tkinter, et « transparent » de CustomTkinter', async () => {
      const kinds = Object.entries(LIBRARIES.customtkinter.elements).filter(([, spec]) =>
        spec.settings.some((setting) => setting.id === 'background')
      )
      const script = `import json, sys, tkinter, customtkinter
noms, classes = json.loads(sys.argv[1])
fenetre = tkinter.Tk()
fenetre.withdraw()
for nom in noms:
    fenetre.winfo_rgb(nom)
acceptent = []
for classe in classes:
    try:
        getattr(customtkinter, classe)(fenetre, fg_color="transparent")
        acceptent.append(classe)
    except ValueError:
        pass
print(json.dumps(acceptent))
`
      await writeFile(join(dir, 'colors.py'), script, 'utf8')
      const { stdout } = await promisify(execFile)(
        python.executable,
        [
          '-X',
          'utf8',
          join(dir, 'colors.py'),
          JSON.stringify([[...COLOR_NAMES], kinds.map(([, spec]) => spec.pythonClass)])
        ],
        { env: { ...process.env, ...librariesEnv(librariesDir) } }
      )
      const allowed = kinds
        .filter(([kind]) => transparentAllowed('customtkinter', kind as ElementKind, 'background'))
        .map(([, spec]) => spec.pythonClass)
      expect(JSON.parse(stdout.trim().split('\n').pop()!)).toEqual(allowed)
    }, 60_000)
  }
)
