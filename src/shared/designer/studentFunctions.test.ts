import { describe, expect, it } from 'vitest'
import { design, element } from './designer.testkit'
import type { ElementKind } from './design'
import { newProgram, readDesign, ZONE_END, ZONE_START } from './program'
import {
  addFunction,
  commandProblem,
  newFunctionProblem,
  suggestFunctionName,
  usableFunctions
} from './studentFunctions'

const program = (above: string, below = ''): string =>
  `${above}${ZONE_START}\nfenetre = tk.Tk()\n${ZONE_END}\n${below}`
const button = { kind: 'button' as ElementKind, name: 'bouton1' }

describe('fonctions utilisables', () => {
  it('donne celles écrites au-dessus de la zone, hors des classes et des textes', () => {
    const above = [
      'def agir():',
      '    def interne():',
      '        pass',
      'class Chat:',
      '    def miauler(self):',
      '        pass',
      '# def commentaire():',
      '"""',
      'def texte():',
      '"""',
      'def été (',
      '    x,',
      '):',
      '    pass',
      ''
    ].join('\n')
    expect(usableFunctions(program(above, 'def bas():\n    pass\n'))).toEqual(['agir', 'été'])
    expect(usableFunctions(program(above).replaceAll('\n', '\r\n'))).toEqual(['agir', 'été'])
    expect(usableFunctions('def agir():\n    pass')).toEqual([])
  })
})

describe('fonction qui ne marcherait pas', () => {
  const problem = (def: string, kind: ElementKind): string | null =>
    commandProblem(program(`${def}\n    pass\n`), kind, 'f')

  it('accepte une fonction qui reçoit ce que l’élément envoie', () => {
    for (const def of ['def f():', 'def f(x=1):', 'def f(a="(,", b=(1, 2)):', 'def f(*args):'])
      expect(problem(def, 'button'), def).toBeNull()
    for (const def of ['def f(x):', 'def f(x: int, y=2):', 'def f(*args):', 'def f(x, /):'])
      expect(problem(def, 'slider'), def).toBeNull()
  })
  it('dit d’ajouter ou de retirer un paramètre', () => {
    expect(problem('def f():', 'slider')).toContain('« def f(valeur): »')
    expect(problem('def f():', 'menu')).toContain('« def f(choix): »')
    expect(problem('def f(*, x=1):', 'menu')).toContain('« def f(choix): »')
    expect(problem('def f(x):', 'button')).toContain('« def f(): »')
    expect(problem('def f(a, b):', 'slider')).toContain('« def f(valeur): »')
  })
  it('signale une fonction absente ou écrite trop bas, pas une fonction importée', () => {
    const find = (code: string): string | null => commandProblem(code, 'button', 'f')
    expect(find(program(''))).toContain('n’existe pas')
    expect(find(program('', 'def f():\n    pass\n'))).toContain('sous la zone')
    expect(find(program('from outils import f\n'))).toBeNull()
    expect(find(program('f = print\n'))).toBeNull()
  })
})

describe('nouvelle fonction', () => {
  const d = design('customtkinter', [element('button', 'bouton1', {}, { text: '' })])

  it('propose un nom libre, ou celui que l’élément attend', () => {
    expect(suggestFunctionName(program(''), d, button)).toBe('clic_bouton1')
    expect(suggestFunctionName(program('clic_bouton1 = 1\n'), d, button)).toBe('clic_bouton1_2')
    expect(suggestFunctionName(program(''), d, { kind: 'slider', name: 'son' })).toBe('changer_son')
    expect(suggestFunctionName(program(''), d, { ...button, command: 'agir' })).toBe('agir')
    const exists = program('def agir():\n    pass\n')
    expect(suggestFunctionName(exists, d, { ...button, command: 'agir' })).toBe('clic_bouton1')
  })
  it('refuse un nom impossible ou déjà pris', () => {
    for (const name of ['', '1a', 'print', 'bouton1', 'fenetre', 'ctk', 'pris', 'bas'])
      expect(newFunctionProblem(program('pris = 1\n', 'bas = 2\n'), d, name), name).not.toBeNull()
    expect(newFunctionProblem(program(''), d, 'agir')).toBeNull()
  })

  it('s’écrit au-dessus de la zone, avec deux lignes vides autour', () => {
    const added = addFunction(program('import tkinter as tk\n\n'), 'agir', button)!
    expect(added.code).toBe(
      program('import tkinter as tk\n\n\ndef agir():\n    print("Clic sur bouton1")\n\n\n')
    )
    expect(added.code.split('\n')[added.line - 1]).toContain('print(')
    // La suivante se place à la suite, sans ajouter de ligne vide.
    const second = addFunction(added.code, 'son', { kind: 'slider', name: 'curseur1' })!
    expect(second.code).toContain(
      'bouton1")\n\n\ndef son(valeur):\n    print("Nouvelle valeur de curseur1 :", valeur)\n\n\n#'
    )
    expect(second.code.split('\n')[second.line - 1]).toContain('valeur)')
    expect(commandProblem(second.code, 'slider', 'son')).toBeNull()
  })
  it('garde les retours à la ligne de Windows et le reste du programme', () => {
    for (const above of ['', 'x = 1\r\n', 'x = 1\r\n\r\n\r\n\r\n']) {
      const code = program(above, 'y = 2\n').replace(/\r?\n/g, '\r\n')
      const added = addFunction(code, 'agir', button)!
      expect(added.code.replaceAll('\r\n', '')).not.toMatch(/[\r\n]/)
      expect(added.code.startsWith(above)).toBe(true)
      expect(added.code.endsWith(code.slice(above.length))).toBe(true)
      expect(added.code.split('\r\n')[added.line - 1]).toContain('print(')
    }
  })
  it('laisse le dessin identique', () => {
    const written = newProgram(d)
    if (written.status !== 'ok') throw new Error()
    expect(readDesign(addFunction(written.code, 'agir', button)!.code)).toEqual({
      status: 'ok',
      design: d
    })
    expect(addFunction('x = 1', 'agir', button)).toBeNull()
  })
})
