import { mkdtemp, realpath, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { detectPython } from '../python/detector'
import type { CompletionSuggestion } from '../../shared/language'
import { createLanguageService, type DocumentQuery, type LanguageService } from './pyrightService'

// Ces tests lancent le vrai serveur Pyright (avec Node) et le vrai Python de la machine.
const detection = await detectPython(process.platform)
const pythonPath = detection.status === 'ok' ? detection.executable : null
const serverScript = join(process.cwd(), 'node_modules', 'pyright', 'langserver.index.js')

let dir: string
const services: LanguageService[] = []

function makeService(
  overrides: { requestTimeoutMs?: number; python?: string | null } = {}
): LanguageService {
  const service = createLanguageService({
    command: process.execPath,
    serverScript,
    rootDir: dir,
    getPythonPath: async () => (overrides.python === undefined ? pythonPath : overrides.python),
    ...(overrides.requestTimeoutMs !== undefined && {
      requestTimeoutMs: overrides.requestTimeoutMs
    })
  })
  services.push(service)
  return service
}

/** Position du curseur à la fin du texte. */
function atEnd(text: string): { line: number; column: number } {
  const lines = text.split('\n')
  return { line: lines.length - 1, column: lines[lines.length - 1].length }
}

function labels(suggestions: { label: string }[]): string[] {
  return suggestions.map((s) => s.label)
}

beforeAll(async () => {
  dir = await realpath(await mkdtemp(join(tmpdir(), 'pyland-lang-test-')))
  await writeFile(
    join(dir, 'outils.py'),
    'def salue(nom):\n    """Dit bonjour."""\n    return "Salut " + nom\n\nCOULEUR = "bleu"\n'
  )
})

afterAll(async () => {
  services.forEach((service) => service.stop())
  await rm(dir, { recursive: true, force: true })
})

describe('service de langage Pyright (avec le vrai Pyright)', () => {
  const shared = (): LanguageService => (shared.instance ??= makeService())
  shared.instance = undefined as LanguageService | undefined
  const file = (): string => join(dir, 'essai.py')

  async function complete(text: string, documentPath = file()): Promise<CompletionSuggestion[]> {
    return shared().complete({ documentPath, text, ...atEnd(text) })
  }

  it('propose les fonctions d’un module après un point', async () => {
    const result = await complete('import math\nmath.')
    expect(labels(result)).toContain('sqrt')
    expect(labels(result)).toContain('pi')
    // Genre « fonction » (3) et « constante » (21) du protocole.
    expect(result.find((s) => s.label === 'sqrt')?.kind).toBe(3)
    expect(result.find((s) => s.label === 'pi')?.kind).toBe(21)
  })

  it('cache les noms techniques (__name__...) tant que l’élève ne tape pas _', async () => {
    const normal = await complete('import math\nmath.')
    expect(labels(normal).some((label) => label.startsWith('_'))).toBe(false)
    const technical = await complete('import math\nmath._')
    expect(labels(technical).some((label) => label.startsWith('__'))).toBe(true)
  })

  it('propose les noms de Python pendant la frappe d’un mot', async () => {
    const result = await complete('pri')
    expect(labels(result)).toContain('print')
  })

  it('devine le type d’une variable : le résultat de input() est un texte', async () => {
    const result = await complete('nom = input("Nom ? ")\nnom.')
    expect(labels(result)).toContain('upper')
    expect(labels(result)).toContain('split')
  })

  it('suit le texte de l’éditeur à chaque requête (il n’y a pas de version périmée)', async () => {
    const first = await complete('x = "texte"\nx.')
    expect(labels(first)).toContain('upper')
    const second = await complete('x = [1, 2]\nx.')
    expect(labels(second)).toContain('append')
    expect(labels(second)).not.toContain('upper')
  })

  it('connaît les fichiers voisins : import entre fichiers du même dossier', async () => {
    const members = await complete('import outils\noutils.')
    expect(labels(members)).toContain('salue')
    expect(labels(members)).toContain('COULEUR')
    const names = await complete('from outils import ')
    expect(labels(names)).toContain('salue')
  })

  it('suit un document d’un autre dossier, sans mélanger les deux', async () => {
    const other = await realpath(await mkdtemp(join(tmpdir(), 'pyland-lang-other-')))
    try {
      await writeFile(join(other, 'autre.py'), 'ANIMAL = "chat"\n')
      const result = await complete('import autre\nautre.', join(other, 'prog.py'))
      expect(labels(result)).toContain('ANIMAL')
      // On revient au premier dossier : le module du second n'est plus visible.
      const back = await complete('import outils\noutils.', file())
      expect(labels(back)).toContain('salue')
    } finally {
      await rm(other, { recursive: true, force: true })
    }
  })

  it('fonctionne sur un document sans nom (chemin fictif, jamais écrit sur le disque)', async () => {
    const result = await complete('import random\nrandom.', join(dir, '__sans_titre__.py'))
    expect(labels(result)).toContain('randint')
  })

  it('renvoie vite une réponse même pour du code incomplet ou invalide', async () => {
    const result = await complete('def f(\nprint(\nimport math\nmath.')
    expect(Array.isArray(result)).toBe(true)
  })

  it('limite le nombre de suggestions', async () => {
    // Dans les parenthèses d'un appel, Pyright propose plus de 200 noms.
    const result = await complete('print(')
    expect(result.length).toBeLessThanOrEqual(200)
    expect(result.length).toBeGreaterThan(10)
  })
})

describe('survol, signature et détail des suggestions (avec le vrai Pyright)', () => {
  let service: LanguageService
  const file = (): string => join(dir, 'essai2.py')

  beforeAll(async () => {
    service = makeService()
    await writeFile(
      join(dir, 'formes.py'),
      'def aire(largeur, hauteur):\n    """Calcule l\u2019aire d\u2019un rectangle."""\n    return largeur * hauteur\n'
    )
  })

  const at = (text: string, line: number, column: number): DocumentQuery => ({
    documentPath: file(),
    text,
    line,
    column
  })

  it('survol : un module', async () => {
    const info = await service.hover(at('import math\nx = math.sqrt(4)', 1, 6))
    expect(info?.markdown).toContain('math')
  })

  it('survol : une fonction de l\u2019élève, avec sa signature et sa description', async () => {
    const text = 'from formes import aire\nr = aire(2, 3)'
    const info = await service.hover(at(text, 1, 5))
    expect(info?.markdown).toContain('aire')
    expect(info?.markdown).toContain('largeur')
    expect(info?.markdown).toContain('aire d\u2019un rectangle')
    // La zone du mot survolé est donnée (numérotation à partir de 0).
    expect(info?.range).toEqual({ startLine: 1, startColumn: 4, endLine: 1, endColumn: 8 })
  })

  it('survol : rien à dire sur un espace vide', async () => {
    expect(await service.hover(at('x = 1\n\n', 1, 0))).toBeNull()
  })

  it('signature : print( montre ses paramètres', async () => {
    const help = await service.signatureHelp(at('print(', 0, 6))
    expect(help?.signatures[0].label).toContain('sep')
    expect(help?.signatures[0].parameters.length).toBeGreaterThan(1)
    expect(help?.activeParameter).toBe(0)
  })

  it('signature : le paramètre actif avance avec les virgules', async () => {
    const first = await service.signatureHelp(at('from formes import aire\naire(', 1, 5))
    expect(first?.signatures[0].label).toContain('largeur')
    expect(first?.signatures[0].parameters).toHaveLength(2)
    expect(first?.activeParameter).toBe(0)
    const second = await service.signatureHelp(at('from formes import aire\naire(3, ', 1, 8))
    expect(second?.activeParameter).toBe(1)
  })

  it('signature : rien en dehors d\u2019un appel de fonction', async () => {
    expect(await service.signatureHelp(at('x = 1\n', 0, 3))).toBeNull()
  })

  it('détail : le type et l\u2019explication d\u2019une suggestion sélectionnée', async () => {
    const text = 'import math\nmath.'
    const list = await service.complete(at(text, 1, 5))
    const sqrt = list.find((s) => s.label === 'sqrt')
    expect(sqrt).toBeDefined()
    const detail = await service.resolve(sqrt!.id)
    expect(detail).not.toBeNull()
    const text2 = JSON.stringify(detail).toLowerCase()
    expect(text2).toContain('sqrt')
  })

  it('détail : null pour un numéro inconnu', async () => {
    expect(await service.resolve(99999)).toBeNull()
  })

  it('les numéros de suggestion sont ceux de la dernière liste', async () => {
    const list = await service.complete(at('import math\nmath.', 1, 5))
    expect(list.map((s) => s.id)).toEqual(list.map((_, index) => index))
  })
})

describe('service de langage : cas limites', () => {
  it('marche aussi sans Python détecté (modules standard seulement)', async () => {
    const service = makeService({ python: null })
    const text = 'import math\nmath.'
    const result = await service.complete({ documentPath: join(dir, 'a.py'), text, ...atEnd(text) })
    expect(labels(result)).toContain('sqrt')
  })

  it('renvoie une liste vide, sans erreur, si la réponse est trop lente', async () => {
    const service = makeService({ requestTimeoutMs: 1 })
    const text = 'import math\nmath.'
    const result = await service.complete({ documentPath: join(dir, 'a.py'), text, ...atEnd(text) })
    expect(Array.isArray(result)).toBe(true)
  })

  it('se relance tout seul si le serveur est arrêté brutalement', async () => {
    const service = makeService()
    const text = 'import math\nmath.'
    const query = { documentPath: join(dir, 'a.py'), text, ...atEnd(text) }
    expect(labels(await service.complete(query))).toContain('sqrt')
    service.stop() // arrêt brutal du processus
    expect(labels(await service.complete(query))).toContain('sqrt')
  })

  it('ne plante pas (liste vide) si le serveur est introuvable', async () => {
    const service = createLanguageService({
      command: process.execPath,
      serverScript: join(dir, 'n-existe-pas.js'),
      rootDir: dir,
      getPythonPath: async () => null
    })
    services.push(service)
    const result = await service.complete({
      documentPath: join(dir, 'a.py'),
      text: 'x',
      line: 0,
      column: 1
    })
    expect(result).toEqual([])
  })

  it('warmUp prépare le serveur : la première vraie requête est ensuite rapide', async () => {
    const service = makeService()
    await service.warmUp(join(dir, 'a.py'))
    const text = 'import math\nmath.'
    const start = Date.now()
    const result = await service.complete({ documentPath: join(dir, 'a.py'), text, ...atEnd(text) })
    expect(labels(result)).toContain('sqrt')
    expect(Date.now() - start).toBeLessThan(1500)
  })
})
