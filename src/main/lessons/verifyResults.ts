// Du résultat brut de pytest au résultat par critère de la leçon. Fonctions pures, sans accès au disque.

import type {
  CriterionResult,
  LessonVerification,
  RawTestResult,
  RawVerification
} from '../../shared/verify'
import type { Criterion } from './lessonParsing'

const MAX_MESSAGE_LENGTH = 300

/** « IndexError: ... », « NameError: ... » : une exception dans le test, pas un message écrit pour l'élève. */
const EXCEPTION_LINE = /^[A-Za-z_][\w.]*(Error|Exception|Exit|Interrupt|Warning)\b/

/**
 * Garde, dans la raison d'échec donnée par pytest, ce qui a été écrit pour l'élève :
 * - `assert x == 2, "Il faut afficher 2."` : pytest donne « AssertionError: Il faut afficher 2.\nassert ... » ;
 *   on garde le texte de l'auteur et on jette l'explication technique qui suit.
 * - `pytest.fail("...")` ou un message de PyLand (programme qui ne s'arrête pas) : texte gardé tel quel.
 * - `assert x == 2` sans message (pytest écrit alors « AssertionError: assert 1 == 2 + détails »), ou exception dans le test (`IndexError`...) : charabia pour un
 *   débutant, donc aucun message (l'interface affiche un texte neutre).
 */
export function cleanFailureMessage(raw: string | undefined): string | undefined {
  if (!raw) return undefined
  let text = raw.trim()
  if (text.startsWith('AssertionError:')) {
    // On ne retire pas les espaces avant de découper : « AssertionError: \nassert False » (message
    // vide) doit donner une première ligne vide, pas « assert False ».
    const lines = text.slice('AssertionError:'.length).split('\n')
    lines[0] = lines[0].trimStart()
    // Sans message d'auteur, pytest met sa propre explication tout de suite après « AssertionError: ».
    if (/^assert\b/.test(lines[0])) return undefined
    // Le premier « assert ... » (à partir de la 2e ligne) est l'explication de pytest : on s'arrête avant.
    const cut = lines.findIndex((line, i) => i > 0 && /^assert\b/.test(line))
    text = (cut === -1 ? lines : lines.slice(0, cut)).join('\n').trim()
  } else if (/^assert\b/.test(text) || EXCEPTION_LINE.test(text)) {
    return undefined
  }
  if (!text) return undefined
  return text.length > MAX_MESSAGE_LENGTH ? `${text.slice(0, MAX_MESSAGE_LENGTH)}…` : text
}

/** Résultats bruts qui concernent un critère : le test lui-même, et ses variantes `test_x[...]` (paramétrage). */
function resultsFor(testName: string, tests: RawTestResult[]): RawTestResult[] {
  return tests.filter((t) => t.name === testName || t.name.startsWith(`${testName}[`))
}

function criterionResult(criterion: Criterion, tests: RawTestResult[]): CriterionResult {
  const own = resultsFor(criterion.test, tests)
  const failure = own.find((t) => t.outcome === 'failed' || t.outcome === 'error')
  if (failure) {
    const message = cleanFailureMessage(failure.message)
    return { text: criterion.text, state: 'echoue', ...(message ? { message } : {}) }
  }
  // Réussi seulement si le test a tourné jusqu'au bout et que rien n'a été ignoré.
  if (own.length > 0 && own.every((t) => t.outcome === 'passed')) {
    return { text: criterion.text, state: 'reussi' }
  }
  // Pas de résultat (arrêt en route) ou test ignoré : on ne sait pas.
  return { text: criterion.text, state: 'non-execute' }
}

/**
 * Associe les résultats de pytest aux critères de la leçon, dans l'ordre de `meta.yaml`.
 * La leçon est validée quand **tous** les critères sont réussis ; un test de `tests.py` qui n'est
 * relié à aucun critère n'est pas pris en compte.
 */
export function buildVerification(raw: RawVerification, criteria: Criterion[]): LessonVerification {
  if (raw.status === 'erreur-de-lecon' || raw.status === 'erreur') return raw

  const results = criteria.map((c) => criterionResult(c, raw.tests))
  if (raw.status === 'delai') return { status: 'delai', criteria: results }
  if (raw.status === 'annule') return { status: 'annule', criteria: results }
  const allPassed = results.length > 0 && results.every((r) => r.state === 'reussi')
  return { status: allPassed ? 'reussie' : 'echec', criteria: results }
}
