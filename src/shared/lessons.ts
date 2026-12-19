// Types partagés pour les leçons.
//
// Le renderer ne donne jamais de chemin : il demande une leçon par identifiant
// (« 03-boucles/02-boucle-for »), et le processus principal ne retient que les identifiants
// qu'il a lui-même trouvés en parcourant le dossier des leçons.
// `solution.py`, `tests.py` et le texte des indices ne sont jamais envoyés avec la leçon
// (principe 5 : guider sans donner la réponse) : un indice ou la solution ne part que sur demande
// explicite (`lessons:hint`, `lessons:solution`), un à la fois.

/** Forme d'un nom de dossier de chapitre ou de leçon : « 03-boucles ». */
export const LESSON_FOLDER_PATTERN = /^\d+-[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Forme d'un identifiant de leçon : « 03-boucles/02-boucle-for ». */
export const LESSON_ID_PATTERN = /^\d+-[a-z0-9]+(?:-[a-z0-9]+)*\/\d+-[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Nombre d'indices d'une leçon (piste, notion, exemple proche). */
export const HINT_COUNT = 3

/** Problème trouvé dans le dossier des leçons, expliqué à la personne qui écrit les leçons. */
export interface LessonProblem {
  /** `erreur` : la leçon (ou le chapitre) est écartée ; `avertissement` : elle reste utilisable. */
  level: 'erreur' | 'avertissement'
  /** Fichier ou dossier concerné, relatif au dossier des leçons (« 03-boucles/02-boucle-for/meta.yaml »). */
  where: string
  message: string
}

export interface LessonSummary {
  id: string
  title: string
  durationMinutes: number | null
}

export interface ChapterSummary {
  id: string
  title: string
  description: string
  lessons: LessonSummary[]
}

/** Contenu du dossier des leçons : les chapitres utilisables et les problèmes rencontrés. */
export interface LessonCatalog {
  chapters: ChapterSummary[]
  problems: LessonProblem[]
}

export interface LessonContent {
  id: string
  chapterId: string
  chapterTitle: string
  title: string
  durationMinutes: number | null
  /** Texte de la leçon (Markdown), fins de ligne `\n`. */
  text: string
  /** Code affiché au départ dans l'éditeur. */
  startCode: string
  /** Critères affichés (cochés par la vérification, étape 5). */
  criteria: { text: string }[]
  hintCount: number
  /** Outils débloqués par la leçon (champ `debloque`). */
  unlocks: string[]
}

export type LessonGetResult = { ok: true; lesson: LessonContent } | { ok: false; message: string }

/** Un indice demandé par l'élève (`number` : de 1 à `HINT_COUNT`). */
export type HintResult = { ok: true; number: number; text: string } | { ok: false; message: string }

/** La solution d'une leçon, demandée par l'élève en dernier recours. */
export type SolutionResult = { ok: true; code: string } | { ok: false; message: string }
