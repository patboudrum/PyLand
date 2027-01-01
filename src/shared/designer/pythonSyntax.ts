// Petite partie de la syntaxe de Python : juste ce que le concepteur écrit dans sa zone.
//
// La relecture n'exécute jamais le code. Ce qui n'est pas prévu ici (boucle, calcul, commentaire...)
// arrête la lecture avec le numéro de la ligne : mieux vaut refuser que mal comprendre, puisque la
// zone est ensuite réécrite.

/** Une partie de la zone que le concepteur ne sait pas relire. */
export class ZoneError extends Error {
  constructor(
    readonly line: number,
    message: string
  ) {
    super(message)
  }
}

const NOT_RECOGNIZED =
  'Le concepteur ne reconnaît pas cette ligne. Place ton propre code en dehors de la zone de l’interface.'

export function notRecognized(line: number): ZoneError {
  return new ZoneError(line, NOT_RECOGNIZED)
}

// --- Écriture ---

const ESCAPES: Record<string, string> = {
  '\\': '\\\\',
  '"': '\\"',
  '\n': '\\n',
  '\r': '\\r',
  '\t': '\\t'
}

/** Un texte entre guillemets, sur une seule ligne. */
export function pythonString(text: string): string {
  // Avec `u`, seule une moitié d'emoji isolée correspond à \p{Cs} : les vrais emojis restent lisibles.
  const body = text.replace(/[\\"\p{Cc}\p{Cs}\u2028\u2029\ufeff]/gu, (char) => {
    const code = char.charCodeAt(0)
    return ESCAPES[char] ?? `\\u${code.toString(16).padStart(4, '0')}`
  })
  return `"${body}"`
}

// --- Lecture ---

type Token = { line: number } & (
  | { type: 'name'; text: string }
  | { type: 'string'; value: string }
  | { type: 'number'; value: number }
  | { type: 'op'; text: string }
  | { type: 'newline' }
)

export type Expression =
  | { type: 'string'; value: string }
  | { type: 'number'; value: number }
  | { type: 'flag'; value: boolean }
  | { type: 'tuple' | 'list'; items: Expression[] }
  /** Un nom, avec ses points : `saluer`, `tk.Label`. */
  | { type: 'name'; path: string[] }

export interface Call {
  path: string[]
  args: Expression[]
  options: Map<string, Expression>
}

/** `cible = appel(...)`, ou `appel(...)` seul (`target` null). */
export interface Statement {
  line: number
  /** Dernière ligne : une création peut s'écrire avec un réglage par ligne. */
  endLine: number
  target: string | null
  call: Call
}

const SIMPLE_ESCAPES: Record<string, string> = {
  '\\': '\\',
  '"': '"',
  "'": "'",
  n: '\n',
  r: '\r',
  t: '\t'
}

function readString(source: string, start: number, line: number): { value: string; end: number } {
  const quote = source[start]
  if (source.startsWith(quote.repeat(3), start)) throw notRecognized(line)
  let value = ''
  let i = start + 1
  for (;;) {
    const char = source[i]
    if (char === undefined || char === '\n' || char === '\r')
      throw new ZoneError(line, 'Il manque le guillemet à la fin du texte.')
    if (char === quote) return { value, end: i + 1 }
    if (char !== '\\') {
      value += char
      i += 1
      continue
    }
    const simple = SIMPLE_ESCAPES[source[i + 1]]
    const code = /^\\(?:x([0-9a-f]{2})|u([0-9a-f]{4})|U([0-9a-f]{8}))/i.exec(
      source.slice(i, i + 10)
    )
    // La casse compte : \X n'existe pas en Python, et \u n'a pas la même longueur que \U.
    if (simple !== undefined) {
      value += simple
      i += 2
    } else if (code && 'xuU'.includes(source[i + 1])) {
      const point = parseInt(code[1] ?? code[2] ?? code[3], 16)
      if (point > 0x10ffff) throw notRecognized(line)
      value += String.fromCodePoint(point)
      i += code[0].length
    } else throw notRecognized(line)
  }
}

function tokenize(source: string, firstLine: number): Token[] {
  const tokens: Token[] = []
  let line = firstLine
  let depth = 0
  let i = 0
  let lineStart = true
  while (i < source.length) {
    const rest = source.slice(i, i + 200)
    const newline = /^(?:\r\n|\r|\n)/.exec(rest)
    if (newline) {
      if (depth === 0) tokens.push({ type: 'newline', line })
      line += 1
      i += newline[0].length
      lineStart = true
      continue
    }
    const space = /^[ \t]+/.exec(rest)
    if (space) {
      i += space[0].length
      // Une ligne décalée appartient à un bloc ; une ligne vide peut contenir des espaces.
      if (lineStart && depth === 0 && !/^[ \t]*(?:[\r\n]|$)/.test(source.slice(i - 1)))
        throw notRecognized(line)
      continue
    }
    lineStart = false
    const char = source[i]
    if (char === '#')
      throw new ZoneError(
        line,
        'La zone de l’interface ne peut pas contenir de commentaire. Déplace-le en dehors de la zone.'
      )
    if (char === '"' || char === "'") {
      const { value, end } = readString(source, i, line)
      tokens.push({ type: 'string', value, line })
      i = end
      continue
    }
    const number = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest)
    if (number) {
      if (/^0\d/.test(number[0])) throw notRecognized(line)
      tokens.push({ type: 'number', value: Number(number[0]), line })
      i += number[0].length
      continue
    }
    const name = /^[\p{L}_][\p{L}\p{Nd}_]*/u.exec(rest)
    if (name) {
      tokens.push({ type: 'name', text: name[0], line })
      i += name[0].length
      continue
    }
    if (!'()[],.=-'.includes(char)) throw notRecognized(line)
    if (char === '(' || char === '[') depth += 1
    if (char === ')' || char === ']') depth -= 1
    tokens.push({ type: 'op', text: char, line })
    i += 1
  }
  tokens.push({ type: 'newline', line })
  return tokens
}

/** Découpe la zone en instructions. Lance une `ZoneError` à la première ligne non reconnue. */
export function parseStatements(source: string, firstLine: number): Statement[] {
  const tokens = tokenize(source, firstLine)
  const statements: Statement[] = []
  let position = 0
  let line = firstLine

  const isOp = (text: string): boolean => {
    const token = tokens[position]
    return token?.type === 'op' && token.text === text
  }
  const takeOp = (text: string): boolean => {
    if (!isOp(text)) return false
    position += 1
    return true
  }
  const expectOp = (text: string): void => {
    if (!takeOp(text)) throw notRecognized(tokens[position]?.line ?? line)
  }
  const takeName = (): string => {
    const token = tokens[position]
    if (token?.type !== 'name') throw notRecognized(token?.line ?? line)
    position += 1
    return token.text
  }
  const takePath = (): string[] => {
    const path = [takeName()]
    while (takeOp('.')) path.push(takeName())
    return path
  }

  /** Éléments séparés par des virgules, jusqu'au signe fermant. */
  const takeItems = (close: string): { items: Expression[]; comma: boolean } => {
    const items: Expression[] = []
    let comma = false
    while (!takeOp(close)) {
      if (items.length > 0 && !comma) throw notRecognized(tokens[position]?.line ?? line)
      items.push(takeExpression())
      comma = takeOp(',')
    }
    return { items, comma }
  }

  const takeExpression = (): Expression => {
    const token = tokens[position]
    if (token?.type === 'string') {
      position += 1
      return { type: 'string', value: token.value }
    }
    const negative = takeOp('-')
    const next = tokens[position]
    if (next?.type === 'number') {
      position += 1
      return { type: 'number', value: negative ? -next.value : next.value }
    }
    if (negative) throw notRecognized(next?.line ?? line)
    if (takeOp('(')) {
      const { items, comma } = takeItems(')')
      // De simples parenthèses autour d'une valeur ne font pas un tuple.
      return items.length === 1 && !comma ? items[0] : { type: 'tuple', items }
    }
    if (takeOp('[')) return { type: 'list', items: takeItems(']').items }
    const path = takePath()
    if (path.length === 1 && (path[0] === 'True' || path[0] === 'False'))
      return { type: 'flag', value: path[0] === 'True' }
    return { type: 'name', path }
  }

  const takeCall = (path: string[]): Call => {
    const call: Call = { path, args: [], options: new Map() }
    expectOp('(')
    let comma = true
    while (!takeOp(')')) {
      if (!comma) throw notRecognized(tokens[position]?.line ?? line)
      const token = tokens[position]
      const after = tokens[position + 1]
      if (token?.type === 'name' && after?.type === 'op' && after.text === '=') {
        position += 2
        if (call.options.has(token.text)) throw notRecognized(token.line)
        call.options.set(token.text, takeExpression())
      } else {
        if (call.options.size > 0) throw notRecognized(token?.line ?? line)
        call.args.push(takeExpression())
      }
      comma = takeOp(',')
    }
    return call
  }

  while (position < tokens.length) {
    const token = tokens[position]
    if (token.type === 'newline') {
      position += 1
      continue
    }
    line = token.line
    let path = takePath()
    let target: string | null = null
    if (path.length === 1 && takeOp('=')) {
      target = path[0]
      path = takePath()
    }
    const call = takeCall(path)
    statements.push({ line, endLine: tokens[position - 1].line, target, call })
    if (tokens[position]?.type !== 'newline') throw notRecognized(line)
  }
  return statements
}
