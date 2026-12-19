// Analyse d'une erreur Python à partir du texte écrit sur la sortie d'erreur (stderr).
// Fonctions pures, sans dépendance Node ni DOM. Formats observés avec Python 3.13.

export interface PythonErrorFrame {
  /** Fichier tel qu'écrit par Python (chemin, ou `<string>`, `<frozen ...>`). */
  file: string
  line: number
  /** Nom de la fonction (`<module>` pour le programme principal). Absent pour une erreur de syntaxe. */
  name?: string
  /** Ligne de code affichée par Python (sans l'indentation de la présentation). */
  source?: string
}

export interface PythonError {
  /** Nom court du type d'erreur : `NameError` (sans nom de module). */
  type: string
  /** Nom complet tel qu'écrit par Python : `NameError`, ou `mon_module.MonErreur`. */
  qualifiedType: string
  /** Message après les deux-points, tel qu'écrit par Python. Vide s'il n'y en a pas. Peut compter plusieurs lignes. */
  message: string
  /** Nom proposé par Python (« Did you mean: 'x'? »), `message` le contient toujours. */
  suggestion?: string
  /** Du plus ancien appel au plus récent. Jamais vide. */
  frames: PythonErrorFrame[]
}

const TRACEBACK_HEADER = 'Traceback (most recent call last):'
const FRAME_RE = /^ {2}File "(.+)", line (\d+)(?:, in (.+))?$/
const EXCEPTION_RE = /^([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)(?::(?: (.*))?)?$/
const MARKER_RE = /^[\s~^]+$/
const SUGGESTION_RE = /\. Did you mean: '([^']+)'\?$/

/**
 * Extrait la **dernière** erreur du texte (un programme peut avoir écrit d'autres choses
 * sur stderr avant : avertissements, `print(..., file=sys.stderr)`, erreurs enchaînées).
 * Renvoie `null` s'il n'y a pas de trace d'erreur : un `sys.exit("fini")` ou un texte
 * quelconque n'est pas une erreur à expliquer.
 */
export function parsePythonError(stderr: string): PythonError | null {
  const lines = stderr.split(/\r?\n/)

  // Début du dernier bloc : l'en-tête « Traceback », ou, pour une erreur de syntaxe du
  // programme lui-même (écrite sans en-tête), la dernière ligne « File ... ».
  let start = -1
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i] === TRACEBACK_HEADER) {
      start = i + 1
      break
    }
  }
  if (start === -1) {
    for (let i = lines.length - 1; i >= 0; i--) {
      if (FRAME_RE.test(lines[i])) {
        start = i
        break
      }
    }
  }
  if (start === -1) return null

  const frames: PythonErrorFrame[] = []
  let i = start
  for (; i < lines.length; i++) {
    const text = lines[i]
    const frame = FRAME_RE.exec(text)
    if (frame) {
      frames.push({
        file: frame[1],
        line: Number(frame[2]),
        ...(frame[3] !== undefined ? { name: frame[3] } : {})
      })
      continue
    }
    // Lignes sous un « File » : code, repères ^^^ ~~~, « [Previous line repeated ... ] ».
    if (text.startsWith(' ') || text.trim() === '') {
      const last = frames[frames.length - 1]
      const trimmed = text.trim()
      if (
        last &&
        last.source === undefined &&
        trimmed !== '' &&
        !MARKER_RE.test(text) &&
        text.startsWith('    ')
      ) {
        last.source = trimmed
      }
      continue
    }
    break // première ligne sans indentation : l'erreur elle-même
  }
  if (frames.length === 0 || i >= lines.length) return null

  const match = EXCEPTION_RE.exec(lines[i])
  if (!match) return null

  // Le message peut continuer sur les lignes suivantes (texte multiligne, notes d'exception).
  const message = [match[2] ?? '', ...lines.slice(i + 1)].join('\n').trimEnd()
  const qualifiedType = match[1]
  const suggestion = SUGGESTION_RE.exec(message)?.[1]

  return {
    type: qualifiedType.slice(qualifiedType.lastIndexOf('.') + 1),
    qualifiedType,
    message,
    ...(suggestion !== undefined ? { suggestion } : {}),
    frames
  }
}

/**
 * Étape de l'erreur située **dans le fichier de l'élève** : la dernière qui s'y trouve. Si
 * l'erreur vient d'un module qu'il importe, c'est donc l'étape de son code qui a appelé ce
 * module. `null` si aucune étape n'est dans son fichier.
 */
export function findStudentFrame(
  error: PythonError,
  isStudentFile: (file: string) => boolean
): PythonErrorFrame | null {
  for (let i = error.frames.length - 1; i >= 0; i--) {
    if (isStudentFile(error.frames[i].file)) return error.frames[i]
  }
  return null
}

/** Numéro de la ligne fautive dans le fichier de l'élève (voir `findStudentFrame`). */
export function findStudentLine(
  error: PythonError,
  isStudentFile: (file: string) => boolean
): number | null {
  return findStudentFrame(error, isStudentFile)?.line ?? null
}
