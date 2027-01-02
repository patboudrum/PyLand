import { execFile } from 'child_process'
import { existsSync } from 'fs'
import { mkdir, mkdtemp, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { detectPython } from '../python/detector'
import { startRun, type PythonOk } from '../python/runner'
import type { ErrorExplanation } from '../../shared/errorExplain'
import { parsePythonError } from '../../shared/pythonError'
import { ancestry, explainError } from './errorExplainer'
import { createLessonReader } from './lessonReader'

// Le fichier `lecons/erreurs.yaml` livré avec PyLand, face aux vraies erreurs de vrais Python.
// Les motifs sont écrits pour les messages anglais de Python, qui changent d'une version à l'autre :
// chaque exemple est donc lancé avec toutes les versions installées (3.13, 3.14...).

const reader = createLessonReader(join(__dirname, '..', '..', '..', 'lecons'))

/** Un Python à partir de sa commande (`py -3.14`, `python3.14`...), ou null s'il n'est pas installé. */
function probe(command: string, args: string[]): Promise<PythonOk | null> {
  return new Promise((resolve) => {
    execFile(
      command,
      [
        ...args,
        '-c',
        'import sys; print(sys.executable); print("%d.%d.%d" % sys.version_info[:3])'
      ],
      { timeout: 10_000, windowsHide: true },
      (error, stdout) => {
        if (error) return resolve(null)
        const [executable, version] = String(stdout).trim().split(/\r?\n/)
        if (!executable || !version) return resolve(null)
        resolve({ status: 'ok', command, args, version, executable, tkinter: false })
      }
    )
  })
}

async function findPythons(): Promise<PythonOk[]> {
  const found: PythonOk[] = []
  const detected = await detectPython(process.platform)
  if (detected.status === 'ok') found.push(detected)
  const candidates =
    process.platform === 'win32'
      ? [probe('py', ['-3.13']), probe('py', ['-3.14']), probe('py', ['-3.15'])]
      : [probe('python3.13', []), probe('python3.14', []), probe('python3.15', [])]
  for (const python of await Promise.all(candidates)) {
    if (python && python.version.startsWith('3.')) found.push(python)
  }
  const byExecutable = new Map(found.map((p) => [p.executable.toLowerCase(), p]))
  return [...byExecutable.values()].filter((p) => Number(p.version.split('.')[1]) >= 13)
}

const pythons = await findPythons()
const librariesDir = join(process.cwd(), 'bibliotheques')
let baseDir: string

beforeAll(async () => {
  baseDir = await mkdtemp(join(tmpdir(), 'pyland-guide-'))
})

afterAll(async () => {
  await rm(baseDir, { recursive: true, force: true })
})

function stderrOf(
  python: PythonOk,
  source: { code: string } | { filePath: string }
): Promise<string> {
  return new Promise((resolve, reject) => {
    let stderr = ''
    startRun({
      python,
      librariesDir,
      ...('code' in source ? { code: source.code, baseDir } : { filePath: source.filePath }),
      events: {
        onOutput: (stream, text) => {
          if (stream === 'stderr') stderr += text
        },
        onExit: () => resolve(stderr)
      }
    }).catch(reject)
  })
}

/** Messages réels vus pendant les tests : sert à vérifier que chaque motif du fichier a servi. */
const seen: { type: string; message: string }[] = []

async function explain(
  python: PythonOk,
  source: { code: string } | { filePath: string },
  lessonId: string | null = null
): Promise<ErrorExplanation> {
  const stderr = await stderrOf(python, source)
  const error = parsePythonError(stderr)
  expect(error, stderr).not.toBeNull()
  seen.push({ type: error!.type, message: error!.message })
  const result = explainError(
    error!,
    await reader.getErrorGuide(),
    await reader.getErrorLessons(lessonId)
  )
  if (!result.explained) throw new Error(`Pas d'explication pour : ${stderr}`)
  return result.explanation
}

interface Example {
  nom: string
  code: string
  type: string
  title: string
  /** Fragments qui doivent figurer dans l'explication. */
  contient?: string[]
}

const EXAMPLES: Example[] = [
  // --- Parenthèses oubliées ou en trop
  {
    nom: 'fonction sans parenthèses dans un calcul',
    code: 'def prix():\n    return 3\nprix + 1\n',
    type: 'TypeError',
    title: "Il manque des parenthèses après le nom d'une fonction"
  },
  {
    nom: 'fonction sans parenthèses collée à un texte',
    code: 'def prix():\n    return 3\n"a" + prix\n',
    type: 'TypeError',
    title: "Il manque des parenthèses après le nom d'une fonction"
  },
  {
    nom: 'méthode sans parenthèses comparée',
    code: '"a".upper > "b"\n',
    type: 'TypeError',
    title: "Il manque des parenthèses après le nom d'une fonction"
  },
  {
    nom: 'fonction sans parenthèses avant un point',
    code: 'input.upper()\n',
    type: 'AttributeError',
    title: "Il manque des parenthèses après le nom d'une fonction"
  },
  {
    nom: 'fonction donnée avec des parenthèses en trop',
    code: 'def dire():\n    pass\ndef deux_fois(action):\n    action()\ndeux_fois(dire())\n',
    type: 'TypeError',
    title: 'Des parenthèses en trop, sans doute'
  },
  // --- SyntaxError
  {
    nom: 'parenthèse jamais fermée',
    code: 'print("a"\nx = 2\n',
    type: 'SyntaxError',
    title: "Une parenthèse n'a jamais été fermée",
    contient: ['`(`']
  },
  {
    nom: 'crochet jamais fermé',
    code: 'x = [1, 2\nprint(x)\n',
    type: 'SyntaxError',
    title: "Une parenthèse n'a jamais été fermée",
    contient: ['`[`']
  },
  {
    nom: 'accolade jamais fermée',
    code: 'd = {"a": 1\nprint(d)\n',
    type: 'SyntaxError',
    title: "Une parenthèse n'a jamais été fermée",
    contient: ['`{`']
  },
  {
    nom: 'parenthèse fermante de trop',
    code: 'print("a"))\n',
    type: 'SyntaxError',
    title: "Une parenthèse fermée n'a jamais été ouverte",
    contient: ['`)`']
  },
  {
    nom: 'mauvais signe de fermeture',
    code: 'x = (1, 2]\n',
    type: 'SyntaxError',
    title: "Une parenthèse n'est pas refermée avec le bon signe",
    contient: ['`(`', '`]`']
  },
  {
    nom: 'triples guillemets',
    code: 's = """abc\nprint(s)\n',
    type: 'SyntaxError',
    title: "Un texte entre triples guillemets n'est pas terminé"
  },
  {
    nom: 'guillemet oublié',
    code: 'print("abc)\n',
    type: 'SyntaxError',
    title: "Un texte n'est pas terminé"
  },
  {
    nom: 'deux-points (if)',
    code: 'if True\n    print(1)\n',
    type: 'SyntaxError',
    title: 'Il manque un deux-points'
  },
  {
    nom: 'deux-points (def)',
    code: 'def f()\n    return 1\n',
    type: 'SyntaxError',
    title: 'Il manque un deux-points'
  },
  {
    nom: 'try sans except',
    code: 'try:\n    x = 1\nprint(x)\n',
    type: 'SyntaxError',
    title: 'Un « try » sans « except »',
    contient: ['aligné']
  },
  {
    nom: '= au lieu de ==',
    code: 'x = 1\nif x = 1:\n    pass\n',
    type: 'SyntaxError',
    title: 'Un seul « = » pour comparer'
  },
  {
    nom: 'valeur à gauche du =',
    code: '5 = x\n',
    type: 'SyntaxError',
    title: 'Impossible de ranger une valeur à cet endroit'
  },
  {
    nom: 'virgule oubliée',
    code: 'print("a" "b" x)\n',
    type: 'SyntaxError',
    title: 'Il manque sans doute une virgule'
  },
  {
    nom: 'virgule oubliée dans une liste',
    code: 'x = [1 2 3]\n',
    type: 'SyntaxError',
    title: 'Il manque sans doute une virgule'
  },
  {
    nom: 'print sans parenthèses',
    code: 'print "a"\n',
    type: 'SyntaxError',
    title: "« print » s'écrit avec des parenthèses"
  },
  {
    nom: 'guillemets courbes',
    code: 'print(\u201ca\u201d)\n',
    type: 'SyntaxError',
    title: "Un caractère n'est pas autorisé dans le code",
    contient: ['\u201c', 'U+201C']
  },
  {
    nom: 'caractère invisible',
    code: 'x = 1\u00a0+ 2\n',
    type: 'SyntaxError',
    title: "Un caractère invisible s'est glissé dans le code"
  },
  {
    nom: 'return hors fonction',
    code: 'return 1\n',
    type: 'SyntaxError',
    title: "Cette instruction n'est pas à sa place",
    contient: ['`return`']
  },
  {
    nom: 'break hors boucle',
    code: 'break\n',
    type: 'SyntaxError',
    title: "Cette instruction n'est pas à sa place",
    contient: ['`break`']
  },
  {
    nom: 'continue hors boucle',
    code: 'continue\n',
    type: 'SyntaxError',
    title: "Cette instruction n'est pas à sa place",
    contient: ['`continue`']
  },
  {
    nom: 'nombre collé à des lettres',
    code: 'x = 1abc\n',
    type: 'SyntaxError',
    title: 'Un nombre est collé à des lettres'
  },
  {
    nom: 'zéro devant un nombre',
    code: 'x = 007\n',
    type: 'SyntaxError',
    title: 'Un nombre ne s’écrit pas avec un zéro devant'.replace('’', "'")
  },
  {
    nom: 'paramètres dans le désordre',
    code: 'def f(a, b=1, c):\n    pass\n',
    type: 'SyntaxError',
    title: 'Les paramètres ne sont pas dans le bon ordre'
  },
  {
    nom: 'accolade de f-string',
    code: 'x = 1\nprint(f"{x")\n',
    type: 'SyntaxError',
    title: 'Un texte avec des accolades est mal écrit'
  },
  {
    nom: 'mot réservé (texte général)',
    code: 'class = 1\n',
    type: 'SyntaxError',
    title: 'Python ne comprend pas cette ligne'
  },
  // --- IndentationError
  {
    nom: 'bloc non décalé',
    code: 'if True:\nprint(1)\n',
    type: 'IndentationError',
    title: 'Il manque un décalage après la ligne précédente'
  },
  {
    nom: 'bloc non décalé (def)',
    code: 'def f():\nreturn 1\n',
    type: 'IndentationError',
    title: 'Il manque un décalage après la ligne précédente'
  },
  {
    nom: 'décalage en trop',
    code: 'x = 1\n    y = 2\n',
    type: 'IndentationError',
    title: 'Cette ligne est décalée sans raison'
  },
  {
    nom: 'retour entre deux niveaux',
    code: 'if True:\n        x = 1\n    y = 2\n',
    type: 'IndentationError',
    title: 'Le retour à gauche ne tombe sur aucun niveau'
  },
  {
    nom: 'tabulations mélangées',
    code: 'if True:\n\tx=1\n        y=2\n',
    type: 'TabError',
    title: 'Espaces et tabulations sont mélangés'
  },
  // --- NameError
  {
    nom: 'nom inconnu',
    code: 'x = 1\nprint(prenom)\n',
    type: 'NameError',
    title: 'Python ne connaît pas le nom « prenom »',
    contient: ['`prenom`']
  },
  {
    nom: 'variable locale trop tôt',
    code: 'def f():\n    print(a)\n    a = 1\nf()\n',
    type: 'UnboundLocalError',
    title: "La variable « a » n'a pas encore de valeur"
  },
  // --- TypeError
  {
    nom: 'texte + nombre',
    code: 'print("a" + 1)\n',
    type: 'TypeError',
    title: "Impossible d'additionner un texte et un nombre",
    contient: ['`int`']
  },
  {
    nom: 'liste + nombre',
    code: 'print([1] + 2)\n',
    type: 'TypeError',
    title: "Impossible d'ajouter autre chose qu'une liste à une liste"
  },
  {
    nom: 'calcul avec None',
    code: 'x = None\nprint(x + 1)\n',
    type: 'TypeError',
    title: 'Une des valeurs est « rien » (None)'
  },
  {
    nom: 'nombre + texte',
    code: 'print(1 + "a")\n',
    type: 'TypeError',
    title: 'Ce calcul mélange des types incompatibles',
    contient: ['`int`', '`str`']
  },
  {
    nom: 'texte - nombre',
    code: 'print("a" - 1)\n',
    type: 'TypeError',
    title: 'Ce calcul mélange des types incompatibles'
  },
  {
    nom: 'texte * texte',
    code: 'print("a" * "b")\n',
    type: 'TypeError',
    title: 'On ne multiplie un texte que par un nombre entier'
  },
  {
    nom: 'comparaison texte / nombre',
    code: 'print("a" < 1)\n',
    type: 'TypeError',
    title: 'On ne compare pas un texte et un nombre',
    contient: ['`<`']
  },
  {
    nom: 'appel d’un nombre',
    code: 'x = 5\nx()\n',
    type: 'TypeError',
    title: 'Des parenthèses après quelque chose qui n’est pas une fonction'.replace('’', "'"),
    contient: ['`int`']
  },
  {
    nom: 'fonction écrasée par une variable',
    code: 'sum = 0\nprint(sum([1, 2]))\n',
    type: 'TypeError',
    title: 'Des parenthèses après quelque chose qui n’est pas une fonction'.replace('’', "'")
  },
  {
    nom: 'crochets sur un nombre',
    code: 'x = 5\nprint(x[0])\n',
    type: 'TypeError',
    title: 'Des crochets sur une valeur qui n’en accepte pas'.replace('’', "'")
  },
  {
    nom: 'crochets sur None',
    code: 'x = None\nprint(x[0])\n',
    type: 'TypeError',
    title: 'Des crochets sur une valeur qui n’en accepte pas'.replace('’', "'"),
    contient: ['`NoneType`']
  },
  {
    nom: 'boucle sur un nombre',
    code: 'for i in 5:\n    pass\n',
    type: 'TypeError',
    title: 'Impossible de parcourir cette valeur'
  },
  {
    nom: 'len d’un nombre',
    code: 'len(5)\n',
    type: 'TypeError',
    title: 'Impossible de compter les éléments de cette valeur'
  },
  {
    nom: 'position qui n’est pas un entier (liste)',
    code: 'l = [1]\nprint(l["a"])\n',
    type: 'TypeError',
    title: 'La position doit être un nombre entier'
  },
  {
    nom: 'position qui n’est pas un entier (texte)',
    code: 's = "abc"\nprint(s["a"])\n',
    type: 'TypeError',
    title: 'La position doit être un nombre entier'
  },
  {
    nom: 'modifier un texte',
    code: 's = "abc"\ns[0] = "x"\n',
    type: 'TypeError',
    title: 'Cette valeur ne peut pas être modifiée case par case'
  },
  {
    nom: 'liste comme clé',
    code: 'd = {}\nd[[1]] = 1\n',
    type: 'TypeError',
    title: 'Cette valeur ne peut pas servir de clé'
  },
  {
    nom: 'range avec un décimal',
    code: 'for i in range(2.5):\n    pass\n',
    type: 'TypeError',
    title: 'Un nombre entier est attendu',
    contient: ['`float`']
  },
  {
    nom: 'trop de valeurs données',
    code: 'def f(a):\n    pass\nf(1, 2)\n',
    type: 'TypeError',
    title: 'Trop de valeurs données à la fonction',
    contient: ['1', '2']
  },
  {
    nom: 'valeurs manquantes',
    code: 'def f(a, b):\n    pass\nf()\n',
    type: 'TypeError',
    title: 'Il manque des valeurs à donner à la fonction',
    contient: ['il en manque 2']
  },
  {
    nom: 'paramètre inconnu',
    code: 'def f(a):\n    pass\nf(b=1)\n',
    type: 'TypeError',
    title: 'La fonction ne connaît pas « b »'
  },
  {
    nom: 'join avec des nombres',
    code: 'print(", ".join([1, 2]))\n',
    type: 'TypeError',
    title: '« join » ne colle que des textes'
  },
  {
    nom: 'autre TypeError (texte général du type)',
    code: 'int(None)\n',
    type: 'TypeError',
    title: 'Une opération avec le mauvais type de valeur'
  },
  // --- ZeroDivisionError
  {
    nom: 'division /',
    code: 'print(1 / 0)\n',
    type: 'ZeroDivisionError',
    title: 'Une division par zéro'
  },
  {
    nom: 'division //',
    code: 'print(1 // 0)\n',
    type: 'ZeroDivisionError',
    title: 'Une division par zéro'
  },
  {
    nom: 'reste %',
    code: 'print(1 % 0)\n',
    type: 'ZeroDivisionError',
    title: 'Une division par zéro'
  },
  {
    nom: 'division décimale',
    code: 'print(1.0 / 0)\n',
    type: 'ZeroDivisionError',
    title: 'Une division par zéro'
  },
  // --- IndexError, KeyError
  {
    nom: 'position hors liste',
    code: 'l = [1]\nprint(l[3])\n',
    type: 'IndexError',
    title: "Cette position n'existe pas"
  },
  {
    nom: 'position hors texte',
    code: 's = "ab"\nprint(s[5])\n',
    type: 'IndexError',
    title: 'Ce texte est trop court'
  },
  {
    nom: 'pop d’une liste vide',
    code: 'l = []\nl.pop()\n',
    type: 'IndexError',
    title: "Impossible de retirer un élément d'une liste vide"
  },
  {
    nom: 'case de liste inexistante',
    code: 'l = []\nl[0] = 1\n',
    type: 'IndexError',
    title: "Cette case de la liste n'existe pas encore"
  },
  {
    nom: 'choix dans une liste vide',
    code: 'import random\nrandom.choice([])\n',
    type: 'IndexError',
    title: 'Impossible de choisir dans une liste vide'
  },
  {
    nom: 'clé absente (texte)',
    code: 'd = {}\nd["a"]\n',
    type: 'KeyError',
    title: "La clé « 'a' » n'est pas dans le dictionnaire"
  },
  {
    nom: 'clé absente (nombre)',
    code: 'd = {}\nd[1]\n',
    type: 'KeyError',
    title: "La clé « 1 » n'est pas dans le dictionnaire"
  },
  // --- ValueError
  {
    nom: 'int du texte vide',
    code: 'int("")\n',
    type: 'ValueError',
    title: 'Le texte à transformer en nombre est vide'
  },
  {
    nom: 'int de lettres',
    code: 'int("abc")\n',
    type: 'ValueError',
    title: 'Impossible de transformer « abc » en nombre entier'
  },
  {
    nom: 'int d’un décimal',
    code: 'int("3.5")\n',
    type: 'ValueError',
    title: 'Impossible de transformer « 3.5 » en nombre entier',
    contient: ['float']
  },
  {
    nom: 'float avec une virgule',
    code: 'float("3,5")\n',
    type: 'ValueError',
    title: 'Impossible de transformer « 3,5 » en nombre à virgule',
    contient: ['point']
  },
  {
    nom: 'trop peu de valeurs à répartir',
    code: 'a, b = [1]\n',
    type: 'ValueError',
    title: 'Le nombre de valeurs ne correspond pas'
  },
  {
    nom: 'trop de valeurs à répartir',
    code: 'a, b = [1, 2, 3]\n',
    type: 'ValueError',
    title: 'Le nombre de valeurs ne correspond pas'
  },
  {
    nom: 'remove absent',
    code: 'l = [1]\nl.remove(5)\n',
    type: 'ValueError',
    title: "Cette valeur n'est pas dans la liste"
  },
  {
    nom: 'index absent',
    code: 'l = [1]\nl.index(5)\n',
    type: 'ValueError',
    title: "Cette valeur n'est pas dans la liste"
  },
  {
    nom: 'racine d’un négatif',
    code: 'import math\nmath.sqrt(-1)\n',
    type: 'ValueError',
    title: "Ce calcul n'est pas possible avec ce nombre"
  },
  {
    nom: 'intervalle aléatoire vide',
    code: 'import random\nrandom.randint(5, 1)\n',
    type: 'ValueError',
    title: "L'intervalle de nombres est vide"
  },
  {
    nom: 'jour impossible',
    code: 'from datetime import date\ndate(2027, 2, 30)\n',
    type: 'ValueError',
    title: "Cette date n'existe pas",
    contient: ['année, mois, jour']
  },
  {
    nom: 'mois impossible',
    code: 'from datetime import date\ndate(2027, 13, 1)\n',
    type: 'ValueError',
    title: "Cette date n'existe pas"
  },
  {
    nom: 'autre ValueError (texte général du type)',
    code: 'chr(-1)\n',
    type: 'ValueError',
    title: 'Une valeur du bon type, mais qui ne convient pas'
  },
  {
    nom: 'fichier non texte',
    code: 'open("bin.dat", "wb").write(bytes([0xe9, 0xff]))\nopen("bin.dat", encoding="utf-8").read()\n',
    type: 'UnicodeDecodeError',
    title: "Un fichier n'est pas lisible comme du texte"
  },
  // --- AttributeError
  {
    nom: 'attribut d’un nombre',
    code: 'x = 1\nx.foo()\n',
    type: 'AttributeError',
    title: "Une valeur de type « int » n'a pas de « foo »"
  },
  {
    nom: 'méthode de liste sur un texte',
    code: '"abc".append("d")\n',
    type: 'AttributeError',
    title: "Une valeur de type « str » n'a pas de « append »"
  },
  {
    nom: 'module sans cette fonction',
    code: 'import math\nmath.foo\n',
    type: 'AttributeError',
    title: 'Le module « math » ne contient pas « foo »'
  },
  {
    nom: 'None sans cette méthode',
    code: 'x = None\nx.append(1)\n',
    type: 'AttributeError',
    title: 'La valeur est « rien » (None)'
  },
  // --- Import
  {
    nom: 'import oublié',
    code: 'print(random.randint(1, 6))\n',
    type: 'NameError',
    title: 'Il manque la ligne « import random »',
    contient: ['`import random`']
  },
  {
    nom: 'module absent',
    code: 'import nopemodule\n',
    type: 'ModuleNotFoundError',
    title: 'Python ne trouve pas le module « nopemodule »'
  },
  {
    nom: 'module écrit avec une majuscule',
    code: 'import Random\n',
    type: 'ModuleNotFoundError',
    title: 'Python ne trouve pas le module « Random »'
  },
  {
    nom: 'nom absent d’un module',
    code: 'from math import nope\n',
    type: 'ImportError',
    title: "« nope » n'existe pas dans le module « math »"
  },
  // --- Bases de données
  {
    nom: 'table absente',
    code: 'import sqlite3\nc = sqlite3.connect(":memory:")\nc.execute("CREATE TABLE films (titre TEXT, annee INTEGER)")\nc.execute("SELECT * FROM film")\n',
    type: 'OperationalError',
    title: "La table « film » n'existe pas"
  },
  {
    nom: 'colonne absente',
    code: 'import sqlite3\nc = sqlite3.connect(":memory:")\nc.execute("CREATE TABLE films (titre TEXT, annee INTEGER)")\nc.execute("SELECT * FROM films WHERE titre = Totoro")\n',
    type: 'OperationalError',
    title: "La colonne « Totoro » n'existe pas"
  },
  {
    nom: 'table déjà créée',
    code: 'import sqlite3\nc = sqlite3.connect(":memory:")\nc.execute("CREATE TABLE films (titre TEXT, annee INTEGER)")\nc.execute("CREATE TABLE films (titre TEXT)")\n',
    type: 'OperationalError',
    title: 'La table « films » existe déjà'
  },
  {
    nom: 'pas assez de valeurs pour les colonnes',
    code: 'import sqlite3\nc = sqlite3.connect(":memory:")\nc.execute("CREATE TABLE films (titre TEXT, annee INTEGER)")\nc.execute("INSERT INTO films VALUES (?)", ["a"])\n',
    type: 'OperationalError',
    title: "Il n'y a pas autant de valeurs que de colonnes"
  },
  {
    nom: 'faute de SQL',
    code: 'import sqlite3\nc = sqlite3.connect(":memory:")\nc.execute("CREATE TABLE films (titre TEXT, annee INTEGER)")\nc.execute("SELEC * FROM films")\n',
    type: 'OperationalError',
    title: 'Une faute dans la phrase SQL'
  },
  {
    nom: 'phrase SQL inachevée',
    code: 'import sqlite3\nc = sqlite3.connect(":memory:")\nc.execute("CREATE TABLE films (titre TEXT, annee INTEGER)")\nc.execute("INSERT INTO films VALUES (?, ?")\n',
    type: 'OperationalError',
    title: "La phrase SQL n'est pas finie"
  },
  {
    nom: 'valeur sans crochets',
    code: 'import sqlite3\nc = sqlite3.connect(":memory:")\nc.execute("CREATE TABLE films (titre TEXT, annee INTEGER)")\nc.execute("SELECT * FROM films WHERE titre = ?", "Totoro")\n',
    type: 'ProgrammingError',
    title: "Il n'y a pas autant de valeurs que de « ? »"
  },
  {
    nom: 'nombre sans crochets',
    code: 'import sqlite3\nc = sqlite3.connect(":memory:")\nc.execute("CREATE TABLE films (titre TEXT, annee INTEGER)")\nc.execute("SELECT * FROM films WHERE annee = ?", 1988)\n',
    type: 'ProgrammingError',
    title: 'Les valeurs doivent être dans une liste'
  },
  {
    nom: 'base fermée',
    code: 'import sqlite3\nc = sqlite3.connect(":memory:")\nc.execute("CREATE TABLE films (titre TEXT, annee INTEGER)")\nc.close()\nc.execute("SELECT 1")\n',
    type: 'ProgrammingError',
    title: 'La base est déjà fermée'
  },
  {
    nom: 'pas une base',
    code: 'import sqlite3\nc = sqlite3.connect(":memory:")\nc.execute("CREATE TABLE films (titre TEXT, annee INTEGER)")\nopen("z.db", "w").write("bonjour " * 200)\nsqlite3.connect("z.db").execute("SELECT * FROM a")\n',
    type: 'DatabaseError',
    title: "Ce fichier n'est pas une base de données"
  },
  // --- Fichiers et autres
  {
    nom: 'écrire un nombre',
    code: 'open("z.txt", "w").write(3)\n',
    type: 'TypeError',
    title: 'On ne peut écrire que du texte dans un fichier',
    contient: ['`int`']
  },
  {
    nom: 'arguments de json.dump inversés',
    code: 'import json\njson.dump(open("z.json", "w"), {"a": 1})\n',
    type: 'TypeError',
    title: 'Cette valeur ne peut pas être enregistrée en JSON',
    contient: ['json.dump(contacts, fichier)']
  },
  {
    nom: 'fichier déjà refermé',
    code: 'with open("z.txt", "w") as f:\n    f.write("a")\nf.write("b")\n',
    type: 'ValueError',
    title: 'Le fichier est déjà refermé'
  },
  {
    nom: 'json.load avec un nom',
    code: 'import json\njson.load("z.json")\n',
    type: 'AttributeError',
    title: 'Il faut un fichier ouvert, pas seulement son nom'
  },
  {
    nom: 'json.dump avec un nom',
    code: 'import json\njson.dump({}, "z.json")\n',
    type: 'AttributeError',
    title: 'Il faut un fichier ouvert, pas seulement son nom'
  },
  {
    nom: 'JSON vide',
    code: 'import json\nopen("z.json", "w").close()\njson.load(open("z.json"))\n',
    type: 'JSONDecodeError',
    title: "Le fichier est vide, ou ce n'est pas du JSON"
  },
  {
    nom: 'deux valeurs JSON à la suite',
    code: 'import json\njson.loads("{}{}")\n',
    type: 'JSONDecodeError',
    title: 'Ce fichier ne contient pas du JSON valable',
    contient: ['deux valeurs']
  },
  {
    nom: 'écrire dans un fichier ouvert en lecture',
    code: 'open("z.txt", "w").close()\nopen("z.txt").write("a")\n',
    type: 'UnsupportedOperation',
    title: 'Ce fichier est ouvert pour lire, pas pour écrire'
  },
  {
    nom: 'lire un fichier ouvert en écriture',
    code: 'open("z.txt", "w").read()\n',
    type: 'UnsupportedOperation',
    title: 'Ce fichier est ouvert pour écrire, pas pour lire'
  },
  {
    nom: 'fichier introuvable',
    code: 'open("nope.txt")\n',
    type: 'FileNotFoundError',
    title: 'Le fichier « nope.txt » est introuvable'
  },
  {
    nom: 'entrée terminée',
    code: 'import os, sys\nsys.stdin = open(os.devnull)\ninput()\n',
    type: 'EOFError',
    title: "Le programme attendait une réponse qui n'est pas venue"
  },
  {
    nom: 'récursion infinie',
    code: 'def f():\n    return f()\nf()\n',
    type: 'RecursionError',
    title: "Une fonction s'appelle elle-même sans jamais s'arrêter"
  },
  // --- Classes
  {
    nom: 'self oublié dans une méthode',
    code: 'class Livre:\n    def lire():\n        self.lu = 1\nLivre.lire()\n',
    type: 'NameError',
    title: "« self » n'est pas connu ici"
  },
  {
    nom: 'crochets sur un objet',
    code: 'class Livre:\n    def __init__(self, titre):\n        self.titre = titre\n    def lire(self):\n        pass\nLivre(1)[0]\n',
    type: 'TypeError',
    title: 'Un objet se lit avec un point, pas avec des crochets',
    contient: ['`Livre`']
  },
  {
    nom: '_init_ avec un seul tiret bas',
    code: 'class Livre:\n    def _init_(self, titre):\n        pass\nLivre(1)\n',
    type: 'TypeError',
    title: "La classe « Livre » n'attend aucune valeur",
    contient: ['`__init__`']
  },
  {
    nom: 'valeur oubliée en créant un objet',
    code: 'class Livre:\n    def __init__(self, titre):\n        self.titre = titre\n    def lire(self):\n        pass\nLivre()\n',
    type: 'TypeError',
    title: "« Livre » n'a pas reçu le bon nombre de valeurs",
    contient: ['`Livre(...)`']
  },
  {
    nom: 'valeur en trop en créant un objet',
    code: 'class Livre:\n    def __init__(self, titre):\n        self.titre = titre\n    def lire(self):\n        pass\nLivre(1, 2)\n',
    type: 'TypeError',
    title: "« Livre » n'a pas reçu le bon nombre de valeurs"
  },
  {
    nom: 'méthode appelée sur la classe',
    code: 'class Livre:\n    def __init__(self, titre):\n        self.titre = titre\n    def lire(self):\n        pass\nLivre.lire()\n',
    type: 'TypeError',
    title: 'La méthode ne sait pas sur quel objet agir'
  },
  {
    nom: 'méthode définie sans self',
    code: 'class Livre:\n    def lire():\n        pass\nLivre().lire()\n',
    type: 'TypeError',
    title: '« self » manque peut-être dans la méthode « lire »',
    contient: ['`Livre`']
  },
  {
    nom: 'randint avec trop de valeurs',
    code: 'import random\nrandom.randint(1, 6, 2)\n',
    type: 'TypeError',
    title: 'Trop de valeurs données à la fonction'
  },
  {
    nom: 'attribut demandé à la classe',
    code: 'class Livre:\n    def __init__(self, titre):\n        self.titre = titre\n    def lire(self):\n        pass\nLivre.titre\n',
    type: 'AttributeError',
    title: "C'est l'objet qu'il faut utiliser, pas la classe",
    contient: ['`titre`']
  },
  {
    nom: "attribut absent d'un objet",
    code: 'class Livre:\n    def __init__(self, titre):\n        self.titre = titre\n    def lire(self):\n        pass\nLivre(1).pages\n',
    type: 'AttributeError',
    title: "Cet objet n'a pas de « pages »",
    contient: ['`Livre`']
  }
]

/** [cas, lignes après la création de la fenêtre `f`, type, titre, leçon à revoir] */
type WindowExample = [string, string, string, string, string | undefined]

// Erreurs de Tkinter (chapitre 18). La fenêtre n'est jamais montrée : sans `mainloop()`, rien ne la dessine.
const WINDOW_EXAMPLES: WindowExample[] = [
  [
    'fenêtre oubliée à la création',
    'tk.Label("Bonjour")',
    'AttributeError',
    'Un élément de la fenêtre est mal créé ou mal placé',
    '18-tkinter/01-ouvrir-fenetre'
  ],
  [
    'text= oublié',
    'tk.Label(f, "Bonjour")',
    'AttributeError',
    'Un élément de la fenêtre est mal créé ou mal placé',
    undefined
  ],
  [
    'majuscule oubliée',
    'tk.label(f)',
    'AttributeError',
    'Tkinter ne contient pas « label »',
    '18-tkinter/01-ouvrir-fenetre'
  ],
  [
    'fonction de la fenêtre mal écrite',
    'f.titel("a")',
    'AttributeError',
    "Ta fenêtre n'a pas de « titel »",
    '18-tkinter/01-ouvrir-fenetre'
  ],
  [
    'get sur une étiquette',
    'tk.Label(f).get()',
    'AttributeError',
    "Un élément « Label » n'a pas de « get »",
    '18-tkinter/03-bouton'
  ],
  [
    'élément placé sur la même ligne',
    'e = tk.Label(f).grid(row=0)\ne.config(text="a")',
    'AttributeError',
    "Ta variable ne contient pas l'élément de la fenêtre",
    '18-tkinter/04-champ-saisie'
  ],
  [
    'champ placé sur la même ligne',
    'e = tk.Entry(f).grid(row=0)\ne.get()',
    'AttributeError',
    'La valeur est « rien » (None)',
    undefined
  ],
  [
    'champ utilisé comme un nombre',
    'float(tk.Entry(f))',
    'TypeError',
    "C'est le contenu qu'il faut utiliser, pas l'élément",
    '18-tkinter/04-champ-saisie'
  ],
  [
    'champ converti avec int',
    'int(tk.Entry(f))',
    'TypeError',
    "C'est le contenu qu'il faut utiliser, pas l'élément",
    undefined
  ],
  [
    'champ collé à un texte',
    '"Bonjour " + tk.Entry(f)',
    'TypeError',
    "C'est le contenu qu'il faut utiliser, pas l'élément",
    undefined
  ],
  [
    'calcul avec un champ',
    'tk.Entry(f) * 2',
    'TypeError',
    "C'est le contenu qu'il faut utiliser, pas l'élément",
    undefined
  ],
  [
    'taille en deux nombres',
    'f.geometry(300, 200)',
    'TypeError',
    "La taille de la fenêtre s'écrit dans un seul texte",
    '18-tkinter/01-ouvrir-fenetre'
  ],
  [
    'grid sans row ni column',
    'tk.Label(f).grid(0, 1)',
    'TypeError',
    'La ligne et la colonne doivent être nommées',
    '18-tkinter/02-placer-grid'
  ],
  [
    'fonction de bouton avec un paramètre',
    'def dire(nom):\n    pass\ntk.Button(f, command=dire).invoke()',
    'TypeError',
    'Il manque des valeurs à donner à la fonction',
    '07-fonctions/01-fonctions'
  ],
  [
    'réglage inconnu',
    'tk.Label(f, texte="a")',
    'TclError',
    "Le réglage « texte » n'existe pas",
    '18-tkinter/01-ouvrir-fenetre'
  ],
  [
    'couleur en français',
    'tk.Label(f, bg="rouge")',
    'TclError',
    "La couleur « rouge » n'existe pas",
    '18-tkinter/03-bouton'
  ],
  [
    'code de couleur trop court',
    'tk.Label(f, bg="#12")',
    'TclError',
    "La couleur « #12 » n'existe pas",
    undefined
  ],
  [
    'pack et grid mélangés',
    'tk.Label(f).pack()\ntk.Label(f).grid(row=0, column=0)',
    'TclError',
    '« pack » et « grid » sont mélangés',
    '18-tkinter/02-placer-grid'
  ],
  [
    'réglage de grid inconnu',
    'tk.Label(f).grid(ligne=0)',
    'TclError',
    '« grid » ne connaît pas « ligne »',
    '18-tkinter/02-placer-grid'
  ],
  [
    'réglage de grid incomplet',
    'tk.Label(f).grid(colum=0)',
    'TclError',
    '« grid » ne connaît pas « colum »',
    undefined
  ],
  [
    'ligne négative',
    'tk.Label(f).grid(row=-1)',
    'TclError',
    "La valeur de « row » n'est pas possible",
    '18-tkinter/02-placer-grid'
  ],
  [
    'columnspan nul',
    'tk.Label(f).grid(columnspan=0)',
    'TclError',
    "La valeur de « columnspan » n'est pas possible",
    undefined
  ],
  [
    'sticky en français',
    'tk.Label(f).grid(sticky="gauche")',
    'TclError',
    "« sticky » n'accepte que n, s, e et w",
    '18-tkinter/02-placer-grid'
  ],
  [
    'taille avec une étoile',
    'f.geometry("300*200")',
    'TclError',
    'La taille de la fenêtre est mal écrite',
    '18-tkinter/01-ouvrir-fenetre'
  ],
  [
    'élément utilisé après la fermeture',
    'e = tk.Entry(f)\nf.destroy()\ne.get()',
    'TclError',
    'La fenêtre est déjà fermée',
    '18-tkinter/01-ouvrir-fenetre'
  ],
  [
    'fenêtre utilisée après la fermeture',
    'f.destroy()\nf.title("a")',
    'TclError',
    'La fenêtre est déjà fermée',
    undefined
  ],
  [
    'fonction entre guillemets',
    'tk.Button(f, command="dire").invoke()',
    'TclError',
    'Le bouton ne trouve pas sa fonction',
    '18-tkinter/03-bouton'
  ],
  [
    'largeur en lettres',
    'tk.Label(f, width="large")',
    'TclError',
    'La valeur « large » ne convient pas ici',
    '18-tkinter/01-ouvrir-fenetre'
  ],
  [
    'erreur de Tkinter sans explication précise',
    'tk.Label(f, relief="creux")',
    'TclError',
    "Tkinter n'a pas compris ta demande",
    '18-tkinter/01-ouvrir-fenetre'
  ]
]

// Les mêmes erreurs avec CustomTkinter (chapitre 19), livré dans `bibliotheques/`.
const CTK_EXAMPLES: WindowExample[] = [
  [
    'ancien nom d’élément',
    'ctk.Label(f)',
    'AttributeError',
    "Avec CustomTkinter, « Label » s'écrit « CTkLabel »",
    '19-customtkinter/01-moderniser'
  ],
  [
    'ancien nom de fenêtre',
    'ctk.Tk()',
    'AttributeError',
    'CustomTkinter ne contient pas « Tk »',
    '19-customtkinter/01-moderniser'
  ],
  [
    'majuscules mal placées',
    'ctk.CTKButton(f)',
    'AttributeError',
    'CustomTkinter ne contient pas « CTKButton »',
    '19-customtkinter/01-moderniser'
  ],
  [
    'config au lieu de configure',
    'ctk.CTkLabel(f).config(text="a")',
    'AttributeError',
    'Avec CustomTkinter, on écrit « configure »',
    '19-customtkinter/01-moderniser'
  ],
  [
    'get sur une étiquette',
    'ctk.CTkLabel(f).get()',
    'AttributeError',
    "Un élément « CTkLabel » n'a pas de « get »",
    '19-customtkinter/01-moderniser'
  ],
  [
    'fenêtre oubliée',
    'ctk.CTkLabel("Bonjour")',
    'AttributeError',
    'Un élément de la fenêtre est mal créé ou mal placé',
    undefined
  ],
  [
    'fenêtre oubliée, réglages nommés',
    'ctk.CTkLabel(text="a")',
    'TypeError',
    'Il manque la fenêtre entre les parenthèses',
    '19-customtkinter/01-moderniser'
  ],
  [
    'text= oublié',
    'ctk.CTkButton(f, "OK")',
    'TclError',
    "La valeur « OK » est à la place d'une taille",
    '18-tkinter/01-ouvrir-fenetre'
  ],
  [
    'values= oublié',
    'ctk.CTkOptionMenu(f, ["a", "b"])',
    'TclError',
    "La valeur « a b » est à la place d'une taille",
    undefined
  ],
  [
    'couleur de Tkinter',
    'ctk.CTkLabel(f, bg="red")',
    'ValueError',
    "Avec CustomTkinter, « bg » n'existe pas",
    '19-customtkinter/02-couleurs-polices'
  ],
  [
    'couleurs de Tkinter dans configure',
    'ctk.CTkLabel(f).configure(fg="red", bg="blue")',
    'ValueError',
    "Avec CustomTkinter, « fg » n'existe pas",
    '19-customtkinter/02-couleurs-polices'
  ],
  [
    'réglage inconnu',
    'ctk.CTkLabel(f, texte="a")',
    'ValueError',
    "Le réglage « texte » n'existe pas pour cet élément",
    '19-customtkinter/02-couleurs-polices'
  ],
  [
    'couleur en français',
    'ctk.CTkLabel(f, text_color="rouge")',
    'TclError',
    "La couleur « rouge » n'existe pas",
    undefined
  ],
  [
    'trois couleurs',
    'ctk.CTkLabel(f, text_color=("red", "blue", "green"))',
    'ValueError',
    'La couleur est mal écrite',
    '19-customtkinter/02-couleurs-polices'
  ],
  [
    'police sans taille',
    'ctk.CTkLabel(f, font="Arial")',
    'ValueError',
    'La police est mal écrite',
    '19-customtkinter/02-couleurs-polices'
  ],
  [
    'style en français',
    'ctk.CTkLabel(f, font=("Arial", 24, "gras"))',
    'TclError',
    "Le style « gras » n'existe pas",
    '19-customtkinter/02-couleurs-polices'
  ],
  [
    'taille de police entre guillemets',
    'ctk.CTkLabel(f, font=("Arial", "24"))',
    'TypeError',
    'On ne multiplie un texte que par un nombre entier',
    undefined
  ],
  [
    'poids mal nommé',
    'f.grid_columnconfigure(0, poids=1)',
    'TclError',
    "« poids » n'existe pas pour une ligne ou une colonne",
    '19-customtkinter/03-cadres-etirer'
  ],
  [
    'grid sans row ni column',
    'ctk.CTkLabel(f).grid(0, 1)',
    'TypeError',
    'La ligne et la colonne doivent être nommées',
    undefined
  ],
  [
    'taille en deux nombres',
    'f.geometry(300, 200)',
    'TypeError',
    "La taille de la fenêtre s'écrit dans un seul texte",
    undefined
  ],
  [
    'champ utilisé comme un nombre',
    'float(ctk.CTkEntry(f))',
    'TypeError',
    "C'est le contenu qu'il faut utiliser, pas l'élément",
    undefined
  ],
  [
    'fonction de curseur sans paramètre',
    'def dire():\n    pass\nctk.CTkSlider(f, command=dire).cget("command")(1.0)',
    'TypeError',
    'Trop de valeurs données à la fonction',
    '07-fonctions/01-fonctions'
  ],
  [
    'thème inconnu',
    'ctk.set_default_color_theme("rouge")',
    'FileNotFoundError',
    'Le fichier « rouge » est introuvable',
    undefined
  ]
]

/** Ce Python peut-il ouvrir une fenêtre ? Non sans Tkinter, ou sans écran (Linux sans DISPLAY). */
const canOpenWindow = (python: PythonOk): Promise<boolean> =>
  new Promise((resolve) => {
    execFile(
      python.executable,
      ['-c', 'import tkinter; tkinter.Tk().destroy()'],
      { timeout: 20_000, windowsHide: true },
      (error) => resolve(error === null)
    )
  })
const windowsWork =
  pythons.length > 0 && (await Promise.all(pythons.map(canOpenWindow))).every(Boolean)
const ctkWorks = windowsWork && existsSync(librariesDir)

describe('lecons/erreurs.yaml', () => {
  it('est valide et ne signale aucun problème', async () => {
    expect((await reader.list()).problems).toEqual([])
    expect((await reader.getErrorGuide()).size).toBeGreaterThan(0)
  })
})

describe.skipIf(pythons.length === 0)('lecons/erreurs.yaml face à de vraies erreurs Python', () => {
  describe.each(pythons.map((p) => [`Python ${p.version}`, p] as const))('%s', (_label, python) => {
    it.each(EXAMPLES)(
      '$nom ($type)',
      async ({ code, type, title, contient }) => {
        const e = await explain(python, { code })
        expect(e.type).toBe(type)
        expect(e.title).toBe(title)
        expect(e.known).toBe(true)
        const texte = [e.explanation, ...e.hints].join('\n')
        for (const fragment of contient ?? []) expect(texte).toContain(fragment)
      },
      20_000
    )

    it.skipIf(!windowsWork).each(WINDOW_EXAMPLES)(
      'fenêtre : %s',
      async (_nom, lines, type, title, lesson) => {
        const e = await explain(python, { code: `import tkinter as tk\nf = tk.Tk()\n${lines}\n` })
        expect([e.type, e.title]).toEqual([type, title])
        if (lesson) expect(e.lesson?.id).toBe(lesson)
      },
      20_000
    )

    it.skipIf(!ctkWorks).each(CTK_EXAMPLES)(
      'CustomTkinter : %s',
      async (_nom, lines, type, title, lesson) => {
        const code = `import customtkinter as ctk\nf = ctk.CTk()\nf.withdraw()\n${lines}\n`
        const e = await explain(python, { code })
        expect([e.type, e.title]).toEqual([type, title])
        if (lesson) expect(e.lesson?.id).toBe(lesson)
      },
      20_000
    )

    it('« items » sur une liste ne parle pas de Tkinter', async () => {
      const e = await explain(python, { code: '[1].items()\n' })
      expect(e.title).toBe("Une valeur de type « list » n'a pas de « items »")
    })

    it('NameError avec suggestion de Python : explication trouvée et suggestion transmise', async () => {
      const e = await explain(python, { code: 'prenom = "a"\nprint(prenon)\n' })
      expect(e.title).toContain('prenon')
      expect(e.suggestion).toBe('prenom')
    })

    it('un fichier qui porte le nom d’un module de Python est signalé (AttributeError)', async () => {
      const dir = join(baseDir, `shadow-attr-${python.version}`)
      await mkdir(dir)
      const filePath = join(dir, 'random.py')
      await writeFile(filePath, 'import random\nprint(random.randint(1, 6))\n', 'utf8')
      const e = await explain(python, { filePath })
      expect(e.type).toBe('AttributeError')
      expect(e.title).toBe("Ton fichier porte le nom d'un module de Python")
      expect(e.explanation).toContain('`random`')
    })

    it('un fichier qui porte le nom d’un module de Python est signalé (ImportError)', async () => {
      const dir = join(baseDir, `shadow-import-${python.version}`)
      await mkdir(dir)
      const filePath = join(dir, 'turtle.py')
      await writeFile(filePath, 'from turtle import forward\nforward(10)\n', 'utf8')
      const e = await explain(python, { filePath })
      expect(e.type).toBe('ImportError')
      expect(e.title).toBe("Ton fichier porte le nom d'un module de Python")
    })

    it('deux fichiers qui s’importent l’un l’autre (ImportError) : le conseil est donné', async () => {
      const dir = join(baseDir, `circular-import-${python.version}`)
      await mkdir(dir)
      await writeFile(join(dir, 'a.py'), 'from b import y\nx = 1\n', 'utf8')
      await writeFile(join(dir, 'b.py'), 'from a import x\ny = 2\n', 'utf8')
      const e = await explain(python, { filePath: join(dir, 'a.py') })
      expect(e.type).toBe('ImportError')
      expect(e.title).toBe("« y » n'existe pas dans le module « b »")
      expect(e.hints.join('\n')).toContain("s'importent l'un l'autre")
    })

    it('deux fichiers qui s’importent l’un l’autre (AttributeError) : le conseil est donné', async () => {
      const dir = join(baseDir, `circular-attr-${python.version}`)
      await mkdir(dir)
      await writeFile(join(dir, 'a.py'), 'import b\nprint(b.y)\n', 'utf8')
      await writeFile(join(dir, 'b.py'), 'import a\nprint(a.z)\n', 'utf8')
      const e = await explain(python, { filePath: join(dir, 'a.py') })
      expect(e.type).toBe('AttributeError')
      expect(e.title).toBe('Le module « b » ne contient pas « y »')
      expect(e.hints.join('\n')).toContain("s'importent l'un l'autre")
    })

    it('un fichier voisin auquel il manque une fonction : explication du module', async () => {
      const dir = join(baseDir, `neighbour-${python.version}`)
      await mkdir(dir)
      await writeFile(join(dir, 'outils.py'), 'def diviser(a, b):\n    return a / b\n', 'utf8')
      await writeFile(join(dir, 'main.py'), 'import outils\nprint(outils.divise(1, 2))\n', 'utf8')
      const e = await explain(python, { filePath: join(dir, 'main.py') })
      expect(e.title).toBe('Le module « outils » ne contient pas « divise »')
      expect(e.suggestion).toBe('diviser')
    })

    it.skipIf(process.platform !== 'win32')(
      'ouvrir un dossier comme un fichier (Windows)',
      async () => {
        const e = await explain(python, { code: 'open(".")\n' })
        expect(e.type).toBe('PermissionError')
        expect(e.title).toBe('Accès refusé')
      }
    )

    it('une erreur sans explication écrite reçoit le texte général', async () => {
      const e = await explain(python, { code: 'assert 1 == 2\n' })
      expect(e.type).toBe('AssertionError')
      expect(e.known).toBe(false)
    })

    it('SyntaxError dans la leçon 2 : la leçon 1 est à revoir (lien écrit dans meta.yaml)', async () => {
      const e = await explain(python, { code: 'print("a"\n' }, '01-bases/02-plusieurs-lignes')
      expect(e.lesson).toEqual({ id: '01-bases/01-premier-print', title: 'Afficher un message' })
    })

    it('SyntaxError dans la leçon 1 : pas de lien vers la leçon qu’on fait déjà', async () => {
      const e = await explain(python, { code: 'print("a"\n' }, '01-bases/01-premier-print')
      expect(e.lesson).toBeUndefined()
    })

    it('une erreur sans leçon liée n’en propose pas', async () => {
      expect((await explain(python, { code: 'def f():\n    f()\nf()\n' })).lesson).toBeUndefined()
    })

    // Liens écrits dans `erreurs.yaml` (8C), hors de toute leçon (mode Créer) : seul `erreurs.yaml` compte.
    it.each([
      ['NameError', 'print(prenom)\n', '02-variables/01-variables'],
      ['IndentationError', 'if True:\nprint(1)\n', '04-conditions/01-si-sinon'],
      ['ZeroDivisionError', 'print(1 / 0)\n', '02-variables/02-calculs'],
      [
        'EOFError',
        'import os, sys\nsys.stdin = open(os.devnull)\ninput()\n',
        '03-saisie/01-demander-texte'
      ],
      ['ValueError', 'int("abc")\n', '03-saisie/02-demander-nombre'],
      ['ValueError (float)', 'float("3,5")\n', '03-saisie/03-nombres-virgule'],
      ['ValueError (remove)', '[1].remove(2)\n', '06-listes/02-modifier-liste'],
      ['IndexError', 'print([1][3])\n', '06-listes/01-listes'],
      [
        'UnboundLocalError',
        'def f():\n    print(x)\n    x = 1\nf()\n',
        '07-fonctions/03-variables-locales'
      ],
      ['IndexError (texte)', 'print(""[0])\n', '09-texte/02-decouper'],
      ['AttributeError (texte)', '"abc".append("d")\n', '09-texte/01-transformer'],
      ['AttributeError (None)', 'x = None\nx.append(1)\n', '07-fonctions/01-fonctions'],
      ['TypeError (case d’un texte)', 'x = "abc"\nx[0] = "z"\n', '09-texte/01-transformer'],
      ['KeyError', 'print({}["a"])\n', '10-dictionnaires/01-creer'],
      ['TypeError (clé)', 'x = {}\nx[[1]] = 2\n', '10-dictionnaires/01-creer'],
      [
        'ValueError (items oublié)',
        'for c, v in {"pain": 2}:\n    pass\n',
        '10-dictionnaires/02-parcourir'
      ],
      ['NameError (import oublié)', 'print(math.pi)\n', '11-modules/01-import-random'],
      ['SyntaxError (try seul)', 'try:\n    x = 1\nx = 2\n', '12-exceptions/01-try-except'],
      ['ModuleNotFoundError', 'import Random\n', '11-modules/01-import-random'],
      ['ImportError', 'from random import randit\n', '11-modules/01-import-random'],
      [
        'AttributeError (module)',
        'import random\nrandom.randit(1, 6)\n',
        '11-modules/01-import-random'
      ],
      ['IndexError (choice)', 'import random\nrandom.choice([])\n', '11-modules/01-import-random'],
      [
        'ValueError (bornes)',
        'import random\nrandom.randint(6, 1)\n',
        '11-modules/01-import-random'
      ],
      ['ValueError (racine)', 'import math\nmath.sqrt(-1)\n', '11-modules/02-math-datetime'],
      [
        'ValueError (date)',
        'from datetime import date\ndate(2027, 2, 30)\n',
        '11-modules/02-math-datetime'
      ],
      ['FileNotFoundError', 'open("nope.txt")\n', '14-fichiers/01-lire'],
      ['UnicodeDecodeError', 'bytes([0xe9, 0xff]).decode("utf-8")\n', '14-fichiers/01-lire'],
      [
        'PermissionError',
        'raise PermissionError(13, "Permission denied")\n',
        '14-fichiers/01-lire'
      ],
      [
        'ValueError (fichier refermé)',
        'with open("z.txt", "w") as f:\n    pass\nf.write("b")\n',
        '14-fichiers/01-lire'
      ],
      ['UnsupportedOperation', 'open("z.txt", "w").read()\n', '14-fichiers/02-ecrire'],
      ['TypeError (write)', 'open("z.txt", "w").write(3)\n', '14-fichiers/02-ecrire'],
      ['JSONDecodeError', 'import json\njson.loads("")\n', '14-fichiers/03-json'],
      ['AttributeError (json.load)', 'import json\njson.load("z.json")\n', '14-fichiers/03-json'],
      [
        'OperationalError (table absente)',
        'import sqlite3\nc = sqlite3.connect(":memory:")\nc.execute("CREATE TABLE films (titre TEXT, annee INTEGER)")\nc.execute("SELECT * FROM film")\n',
        '15-sqlite/01-creer-table'
      ],
      [
        'OperationalError (colonne absente)',
        'import sqlite3\nc = sqlite3.connect(":memory:")\nc.execute("CREATE TABLE films (titre TEXT, annee INTEGER)")\nc.execute("SELECT * FROM films WHERE titre = Totoro")\n',
        '15-sqlite/02-chercher'
      ],
      [
        'ProgrammingError (valeur sans crochets)',
        'import sqlite3\nc = sqlite3.connect(":memory:")\nc.execute("CREATE TABLE films (titre TEXT, annee INTEGER)")\nc.execute("SELECT * FROM films WHERE titre = ?", "Totoro")\n',
        '15-sqlite/01-creer-table'
      ],
      [
        'DatabaseError (pas une base)',
        'import sqlite3\nc = sqlite3.connect(":memory:")\nc.execute("CREATE TABLE films (titre TEXT, annee INTEGER)")\nopen("z.db", "w").write("bonjour " * 200)\nsqlite3.connect("z.db").execute("SELECT * FROM a")\n',
        '15-sqlite/01-creer-table'
      ],
      [
        'NameError (self oublié dans une méthode)',
        'class Livre:\n    def lire():\n        self.lu = 1\nLivre.lire()\n',
        '16-classes/02-methodes'
      ],
      [
        'TypeError (crochets sur un objet)',
        'class Livre:\n    def __init__(self, titre):\n        self.titre = titre\n    def lire(self):\n        pass\nLivre(1)[0]\n',
        '16-classes/01-creer-classe'
      ],
      [
        'TypeError (_init_ avec un seul tiret bas)',
        'class Livre:\n    def _init_(self, titre):\n        pass\nLivre(1)\n',
        '16-classes/01-creer-classe'
      ],
      [
        'TypeError (valeur oubliée en créant un objet)',
        'class Livre:\n    def __init__(self, titre):\n        self.titre = titre\n    def lire(self):\n        pass\nLivre()\n',
        '16-classes/01-creer-classe'
      ],
      [
        'TypeError (méthode appelée sur la classe)',
        'class Livre:\n    def __init__(self, titre):\n        self.titre = titre\n    def lire(self):\n        pass\nLivre.lire()\n',
        '16-classes/02-methodes'
      ],
      [
        'TypeError (méthode définie sans self)',
        'class Livre:\n    def lire():\n        pass\nLivre().lire()\n',
        '16-classes/02-methodes'
      ],
      [
        'AttributeError (attribut demandé à la classe)',
        'class Livre:\n    def __init__(self, titre):\n        self.titre = titre\n    def lire(self):\n        pass\nLivre.titre\n',
        '16-classes/01-creer-classe'
      ],
      [
        "AttributeError (attribut absent d'un objet)",
        'class Livre:\n    def __init__(self, titre):\n        self.titre = titre\n    def lire(self):\n        pass\nLivre(1).pages\n',
        '16-classes/01-creer-classe'
      ],
      [
        'TypeError (parenthèses oubliées)',
        'print + 1\n',
        '07-fonctions/04-avec-ou-sans-parentheses'
      ],
      [
        'TypeError (parenthèses en trop)',
        'print()()\n',
        '07-fonctions/04-avec-ou-sans-parentheses'
      ],
      [
        'AttributeError (parenthèses oubliées)',
        'input.upper()\n',
        '07-fonctions/04-avec-ou-sans-parentheses'
      ],
      ['TypeError (texte + nombre)', 'print("a" + 1)\n', '02-variables/03-texte'],
      ['TypeError (texte comparé)', 'print("5" > 3)\n', '03-saisie/02-demander-nombre'],
      ['TypeError (arguments)', 'def f(x):\n    pass\nf(1, 2)\n', '07-fonctions/01-fonctions']
    ])('%s : la leçon à revoir est %s', async (_nom, code, attendue) => {
      const e = await explain(python, { code })
      expect(e.lesson?.id).toBe(attendue)
    })

    it('IndentationError dans la leçon « for et range » : la leçon « Si… sinon » (le lien de meta.yaml passe avant SyntaxError)', async () => {
      const e = await explain(
        python,
        { code: 'for i in range(2):\nprint(i)\n' },
        '05-boucles/01-for-range'
      )
      expect(e.type).toBe('IndentationError')
      expect(e.lesson?.id).toBe('04-conditions/01-si-sinon')
    })

    it('IndentationError dans la leçon « Si… sinon » : pas de lien vers cette même leçon', async () => {
      const e = await explain(python, { code: 'if True:\nprint(1)\n' }, '04-conditions/01-si-sinon')
      expect(e.lesson).toBeUndefined()
    })

    it('un programme arrêté par sys.exit ne donne rien à expliquer', async () => {
      expect(
        parsePythonError(await stderrOf(python, { code: 'import sys\nsys.exit("fini")\n' }))
      ).toBeNull()
    })
  })

  // Doit rester le dernier test : il s'appuie sur les messages vus pendant les précédents.
  it('chaque cas du fichier est confirmé par un vrai message de Python', async () => {
    const unconfirmed: string[] = []
    for (const [name, entry] of await reader.getErrorGuide()) {
      for (const c of entry.cases) {
        const confirmed = seen.some(
          (s) => ancestry(s.type).includes(name) && c.pattern.test(s.message.slice(0, 2000))
        )
        const needsWindow = name === 'TclError' || c.lesson?.startsWith('18-tkinter/')
        const needsCtk = c.lesson?.startsWith('19-customtkinter/')
        if (!confirmed && (windowsWork || !needsWindow) && (ctkWorks || !needsCtk))
          unconfirmed.push(`${name} : ${c.source}`)
      }
    }
    expect(unconfirmed).toEqual([])
  })
})
