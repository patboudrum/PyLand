// Noms de variables Python : ce qui est permis, et ce que l'élève utilise déjà dans son programme.

const KEYWORDS = new Set(
  `
  False None True and as assert async await break class continue def del elif else except
  finally for from global if import in is lambda nonlocal not or pass raise return try while
  with yield
  `
    .trim()
    .split(/\s+/)
)

/** Fonctions et types de Python 3.14 : les réutiliser comme nom les rendrait inutilisables. */
const BUILTINS = new Set(
  `
  ArithmeticError AssertionError AttributeError BaseException BaseExceptionGroup
  BlockingIOError BrokenPipeError BufferError BytesWarning ChildProcessError
  ConnectionAbortedError ConnectionError ConnectionRefusedError ConnectionResetError
  DeprecationWarning EOFError Ellipsis EncodingWarning EnvironmentError Exception
  ExceptionGroup FileExistsError FileNotFoundError FloatingPointError FutureWarning
  GeneratorExit IOError ImportError ImportWarning IndentationError IndexError
  InterruptedError IsADirectoryError KeyError KeyboardInterrupt LookupError MemoryError
  ModuleNotFoundError NameError NotADirectoryError NotImplemented NotImplementedError
  OSError OverflowError PendingDeprecationWarning PermissionError ProcessLookupError
  PythonFinalizationError RecursionError ReferenceError ResourceWarning RuntimeError
  RuntimeWarning StopAsyncIteration StopIteration SyntaxError SyntaxWarning SystemError
  SystemExit TabError TimeoutError TypeError UnboundLocalError UnicodeDecodeError
  UnicodeEncodeError UnicodeError UnicodeTranslateError UnicodeWarning UserWarning
  ValueError Warning WindowsError ZeroDivisionError abs aiter all anext any ascii bin bool
  breakpoint bytearray bytes callable chr classmethod compile complex delattr dict dir
  divmod enumerate eval exec filter float format frozenset getattr globals hasattr hash help
  hex id input int isinstance issubclass iter len list locals map max memoryview min next
  object oct open ord pow print property range repr reversed round set setattr slice sorted
  staticmethod str sum super tuple type vars zip
  `
    .trim()
    .split(/\s+/)
)

const NAME = '[\\p{L}_][\\p{L}\\p{Nd}_]*'
const WHOLE_NAME = new RegExp(`^${NAME}$`, 'u')

/** Un nom que Python accepte pour une variable ou une fonction. */
export function isPythonName(name: string): boolean {
  return WHOLE_NAME.test(name) && !KEYWORDS.has(name)
}

const MAX_LENGTH = 60

/** Ce qui ne va pas dans un nom choisi par l'élève, ou null s'il convient. */
export function nameProblem(name: string): string | null {
  if (name === '') return 'Il manque un nom.'
  if (name.length > MAX_LENGTH) return `Ce nom est trop long (${MAX_LENGTH} caractères au plus).`
  if (KEYWORDS.has(name)) return `« ${name} » est un mot réservé de Python. Choisis un autre nom.`
  if (!WHOLE_NAME.test(name))
    return `« ${name} » ne convient pas : un nom contient des lettres, des chiffres et des « _ », sans espace, et ne commence pas par un chiffre.`
  if (BUILTINS.has(name)) return `« ${name} » est déjà utilisé par Python. Choisis un autre nom.`
  return null
}

const DEFINITION = new RegExp(`^(?:async\\s+)?(?:def|class)\\s+(${NAME})`, 'u')
const ASSIGNMENT = new RegExp(`^(${NAME}(?:\\s*,\\s*${NAME})*)\\s*(?::[^=]*)?=(?!=)`, 'u')
const IMPORT = /^(?:from\s+\S+\s+)?import\s+([^#]*)/

/**
 * Noms créés par du code Python, hors des fonctions : fonctions, classes, variables et modules
 * importés. Lecture ligne par ligne, sans exécuter le code ; les lignes décalées sont ignorées.
 */
export function definedNames(code: string): string[] {
  const names = new Set<string>()
  for (const line of code.split(/\r\n|\r|\n/)) {
    const definition = DEFINITION.exec(line)
    const assignment = ASSIGNMENT.exec(line)
    const imported = IMPORT.exec(line)
    if (definition) names.add(definition[1])
    else if (imported)
      for (const part of imported[1].replace(/[()]/g, '').split(',')) {
        // `a.b as c` crée `c` ; `a.b` crée `a`.
        const name = part
          .split(/\sas\s/)
          .pop()!
          .trim()
          .split('.')[0]
        if (isPythonName(name)) names.add(name)
      }
    else if (assignment) for (const name of assignment[1].split(',')) names.add(name.trim())
  }
  return [...names]
}

/** Commentaires et textes ; un texte `f"..."` peut contenir des noms, on le garde. */
const COMMENT_OR_STRING =
  /#[^\r\n]*|([a-z]{0,2})("{3}[\s\S]*?"{3}|'{3}[\s\S]*?'{3}|"(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*')/gi

/** Le code, avec des espaces à la place des commentaires et des textes ordinaires. */
export function withoutTexts(code: string): string {
  return code.replace(COMMENT_OR_STRING, (text: string, prefix: string | undefined) =>
    prefix && /f/i.test(prefix) ? text : text.replace(/[^\r\n]/g, ' ')
  )
}

/**
 * Lignes (à partir de 1) qui utilisent l'un de ces noms. Les commentaires, les textes ordinaires et
 * les attributs (`autre.nom`) ne comptent pas. Sert à prévenir l'élève : en cas de doute, une ligne
 * de trop vaut mieux qu'une ligne oubliée.
 */
export function linesWithNames(code: string, names: readonly string[]): number[] {
  const wanted = new Set(names.map((name) => name.normalize('NFKC')))
  return withoutTexts(code)
    .split(/\r\n|\r|\n/)
    .flatMap((line, i) => {
      const words = line.matchAll(new RegExp(`(?<![\\p{L}\\p{Nd}_.])${NAME}`, 'gu'))
      return [...words].some(([word]) => wanted.has(word.normalize('NFKC'))) ? [i + 1] : []
    })
}
