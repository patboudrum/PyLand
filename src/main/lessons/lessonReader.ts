// Lecteur du dossier des leçons. Indépendant d'Electron : le dossier est injecté, ce qui permet de
// le tester avec de vrais fichiers.
//
// Le dossier est relu à chaque demande (quelques dizaines de petits fichiers) : une personne qui
// écrit une leçon voit ses changements sans relancer PyLand. Une leçon ou un chapitre mal formé
// est écarté et signalé (`problems`), sans empêcher les autres de fonctionner.

import { access, readdir, readFile, stat } from 'fs/promises'
import { join } from 'path'
import { MAX_FILE_LENGTH } from '../../shared/files'
import {
  HINT_COUNT,
  LESSON_FILE_PATTERN,
  LESSON_FOLDER_PATTERN,
  LESSON_ID_PATTERN,
  type ChapterSummary,
  type HintResult,
  type LessonCatalog,
  type LessonContent,
  type LessonGetResult,
  type LessonProblem,
  type LessonStage,
  type SolutionResult
} from '../../shared/lessons'
import type { ToolId } from '../../shared/tools'
import type { LessonLinks } from './errorExplainer'
import { parseErrorGuide, type ErrorGuide, type GuideProblem } from './errorGuideParsing'
import {
  findTestNames,
  parseChapterMeta,
  parseHints,
  parseLessonMeta,
  parseYamlText,
  type Criterion,
  type Parsed
} from './lessonParsing'

/** Fichier fourni avec une leçon (sous-dossier `fichiers/`). */
export interface LessonFile {
  name: string
  /** Chemin du fichier d'origine : ne quitte jamais le processus principal. */
  path: string
}

export interface LessonReader {
  /** Chapitres et leçons utilisables, et problèmes rencontrés. */
  list(): Promise<LessonCatalog>
  /** Une leçon, par identifiant (« 03-boucles/02-boucle-for »). Jamais de chemin. */
  get(id: string): Promise<LessonGetResult>
  /**
   * De quoi vérifier une leçon : `tests.py` et les critères avec leur fonction de test.
   * Réservé au processus principal : cela ne doit jamais partir vers l'interface.
   */
  getVerification(id: string): Promise<LessonVerificationResult>
  /**
   * Un indice de la leçon (`number` de 1 à 3), lu seulement quand l'élève le demande.
   * `stage` : étape d'un projet guidé (à partir de 1) ; null pour une leçon ordinaire.
   * Le texte des indices ne part jamais avec la leçon (principe 5).
   */
  getHint(id: string, number: number, stage?: number | null): Promise<HintResult>
  /** La solution de la leçon (ou d'une étape du projet), lue seulement quand l'élève la demande en dernier recours. */
  getSolution(id: string, stage?: number | null): Promise<SolutionResult>
  /**
   * Fichiers fournis avec la leçon ; `files` vaut `null` si la leçon n'a pas de dossier durable.
   * Réservé au processus principal.
   */
  getFolder(
    id: string
  ): Promise<{ ok: true; files: LessonFile[] | null } | { ok: false; message: string }>
  /** Explications d'erreurs de `erreurs.yaml` (vides si le fichier manque ou est invalide). */
  getErrorGuide(): Promise<ErrorGuide>
  /**
   * Leçons que l'explication d'une erreur peut proposer de revoir, vues depuis la leçon ouverte
   * (`null` : aucune, par exemple en mode Créer). Identifiant inconnu : pas de liens propres à la leçon.
   */
  getErrorLessons(currentLessonId: string | null): Promise<LessonLinks>
}

export type LessonVerificationResult =
  | {
      ok: true
      testsSource: string
      criteria: Criterion[]
      files: LessonFile[]
      /** Nombre de critères de chaque étape d'un projet guidé ; null pour une leçon ordinaire. */
      stageSizes: number[] | null
    }
  | { ok: false; message: string }

/** Explique une erreur du système de fichiers à la personne qui écrit les leçons. */
function describeReadError(error: unknown): string {
  const code = (error as NodeJS.ErrnoException | null)?.code
  if (code === 'ENOENT') return 'Fichier manquant.'
  if (code === 'EISDIR') return 'Ce devrait être un fichier, pas un dossier.'
  if (code === 'EACCES' || code === 'EPERM') return 'Accès refusé à ce fichier.'
  return 'Impossible de lire ce fichier.'
}

/** Lit un fichier texte UTF-8 (BOM retiré, fins de ligne ramenées à `\n`). */
async function readText(path: string): Promise<Parsed<string>> {
  let bytes: Buffer
  try {
    bytes = await readFile(path)
  } catch (error) {
    return { ok: false, messages: [describeReadError(error)] }
  }
  if (bytes.length > MAX_FILE_LENGTH) {
    return { ok: false, messages: ['Fichier trop volumineux (1 Mo au plus).'] }
  }
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return { ok: false, messages: ['Ce fichier n’est pas en UTF-8. Enregistre-le en UTF-8.'] }
  }
  const withoutBom = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
  return { ok: true, value: withoutBom.replace(/\r\n?/g, '\n') }
}

/** Dossiers d'un dossier, ordonnés par numéro puis par nom (« 02-... » avant « 10-... »). */
async function listFolders(dir: string): Promise<{ names: string[]; ignored: string[] } | null> {
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch {
    return null
  }
  const names: string[] = []
  const ignored: string[] = []
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name.startsWith('_')) continue
    if (LESSON_FOLDER_PATTERN.test(entry.name)) names.push(entry.name)
    else ignored.push(entry.name)
  }
  const number = (name: string): number => parseInt(name, 10)
  names.sort((a, b) => number(a) - number(b) || a.localeCompare(b))
  return { names, ignored }
}

const BAD_FOLDER_NAME =
  'Nom de dossier ignoré : il doit s’écrire « 01-nom » (un numéro, un tiret, des minuscules sans accent).'

/** Aide d'une leçon, ou d'une étape d'un projet (jamais envoyée avec la leçon). */
interface LoadedHelp {
  /** Les indices, du plus vague au plus précis. */
  hints: string[]
  solution: string
}

interface LoadedLesson {
  content: LessonContent
  unlocks: ToolId[]
  links: Record<string, string>
  /** Pour la vérification (jamais envoyé à l'interface). */
  testsSource: string
  criteria: Criterion[]
  /** Une seule aide pour une leçon ordinaire, une par étape pour un projet. */
  help: LoadedHelp[]
  files: LessonFile[]
}

interface Loaded {
  chapters: { summary: ChapterSummary; lessons: LoadedLesson[] }[]
  problems: LessonProblem[]
}

const ERRORS_FILE = 'erreurs.yaml'

export function createLessonReader(rootDir: string): LessonReader {
  /**
   * Lit `erreurs.yaml`. Le fichier est facultatif : sans lui, PyLand garde son texte général.
   * Une entrée mal formée est écartée et signalée, les autres restent utilisables.
   */
  async function readErrorGuide(): Promise<{ guide: ErrorGuide; problems: GuideProblem[] }> {
    const empty = new Map() as ErrorGuide
    const path = join(rootDir, ERRORS_FILE)
    try {
      await access(path)
    } catch {
      return { guide: empty, problems: [] }
    }
    const fail = (messages: string[]): { guide: ErrorGuide; problems: GuideProblem[] } => ({
      guide: empty,
      problems: messages.map((message) => ({ level: 'erreur', message }))
    })
    const text = await readText(path)
    if (!text.ok) return fail(text.messages)
    const yaml = parseYamlText(text.value)
    if (!yaml.ok) return fail(yaml.messages)
    return parseErrorGuide(yaml.value)
  }

  async function load(): Promise<Loaded> {
    const problems: LessonProblem[] = []
    const problem = (level: LessonProblem['level'], where: string, message: string): void => {
      problems.push({ level, where, message })
    }
    /** Lit un fichier ; en cas d'échec, signale chaque message et renvoie null. */
    const read = async (where: string): Promise<string | null> => {
      const result = await readText(join(rootDir, ...where.split('/')))
      if (result.ok) return result.value
      for (const message of result.messages) problem('erreur', where, message)
      return null
    }
    /** Lit puis valide un fichier YAML. */
    const readYaml = async <T>(
      where: string,
      validate: (value: unknown) => Parsed<T>
    ): Promise<T | null> => {
      const text = await read(where)
      if (text === null) return null
      const yaml = parseYamlText(text)
      const checked = yaml.ok ? validate(yaml.value) : yaml
      if (checked.ok) return checked.value
      for (const message of checked.messages) problem('erreur', where, message)
      return null
    }

    const chapterFolders = await listFolders(rootDir)
    if (!chapterFolders) {
      problem('erreur', '', 'Le dossier des leçons est introuvable.')
      return { chapters: [], problems }
    }
    for (const name of chapterFolders.ignored) problem('avertissement', name, BAD_FOLDER_NAME)

    const chapters: Loaded['chapters'] = []
    const existingLessonIds = new Set<string>()
    for (const chapterName of chapterFolders.names) {
      const lessonFolders = await listFolders(join(rootDir, chapterName))
      if (!lessonFolders) continue
      for (const name of lessonFolders.names) existingLessonIds.add(`${chapterName}/${name}`)
      for (const name of lessonFolders.ignored) {
        problem('avertissement', `${chapterName}/${name}`, BAD_FOLDER_NAME)
      }

      const chapterMeta = await readYaml(`${chapterName}/chapitre.yaml`, parseChapterMeta)
      if (!chapterMeta) continue // chapitre écarté, problème déjà signalé

      const lessons: LoadedLesson[] = []
      for (const lessonName of lessonFolders.names) {
        const id = `${chapterName}/${lessonName}`
        const loaded = await loadLesson(id, chapterName, chapterMeta.title)
        if (loaded) lessons.push(loaded)
      }
      if (lessons.length > 0) {
        chapters.push({
          summary: {
            id: chapterName,
            title: chapterMeta.title,
            description: chapterMeta.description,
            lessons: lessons.map((l) => ({
              id: l.content.id,
              title: l.content.title,
              durationMinutes: l.content.durationMinutes,
              unlocks: l.unlocks,
              stageCount: l.content.stages?.length ?? null
            }))
          },
          lessons
        })
      }
    }

    // Les leçons liées aux erreurs doivent exister (avertissement : la leçon reste utilisable).
    for (const chapter of chapters) {
      for (const lesson of chapter.lessons) {
        for (const [errorName, target] of Object.entries(lesson.links)) {
          if (!existingLessonIds.has(target)) {
            problem(
              'avertissement',
              `${lesson.content.id}/meta.yaml`,
              `« lecons_liees_erreurs » : la leçon « ${target} » (liée à ${errorName}) n’existe pas.`
            )
          }
        }
      }
    }

    // Explications d'erreurs : problèmes du fichier, et leçons de rappel qui doivent exister.
    const guide = await readErrorGuide()
    for (const p of guide.problems) problem(p.level, ERRORS_FILE, p.message)
    for (const [name, entry] of guide.guide) {
      const targets = new Set([entry.lesson, ...entry.cases.map((c) => c.lesson)])
      for (const target of targets) {
        if (target && !existingLessonIds.has(target)) {
          problem(
            'avertissement',
            ERRORS_FILE,
            `« ${name} » : la leçon « ${target} » n’existe pas.`
          )
        }
      }
    }

    return { chapters, problems }

    async function loadLesson(
      id: string,
      chapterId: string,
      chapterTitle: string
    ): Promise<LoadedLesson | null> {
      const before = problems.length
      const meta = await readYaml(`${id}/meta.yaml`, parseLessonMeta)
      const text = await read(`${id}/lecon.md`)
      if (text !== null && text.trim() === '')
        problem('erreur', `${id}/lecon.md`, 'Le fichier est vide.')
      const startCode = await read(`${id}/depart.py`)
      const testsSource = await read(`${id}/tests.py`)

      // Leçon ordinaire : indices et solution à sa racine. Projet : un sous-dossier par étape, avec
      // en plus sa consigne. Tout ce qui manque est signalé, et écarte la leçon.
      const help: LoadedHelp[] = []
      const stages: LessonStage[] = []
      if (meta?.stages) {
        for (const [index, stage] of meta.stages.entries()) {
          const where = `${id}/etape-${index + 1}`
          const stageText = await read(`${where}/consigne.md`)
          if (stageText !== null && stageText.trim() === '')
            problem('erreur', `${where}/consigne.md`, 'Le fichier est vide.')
          stages.push({ ...stage, text: stageText ?? '' })
          help.push(await loadHelp(where))
        }
      } else if (meta) help.push(await loadHelp(id))

      if (meta && testsSource !== null) {
        const defined = findTestNames(testsSource)
        for (const criterion of meta.criteria) {
          if (!defined.has(criterion.test)) {
            problem(
              'erreur',
              `${id}/meta.yaml`,
              `Le critère « ${criterion.text} » attend le test « ${criterion.test} », absent de tests.py.`
            )
          }
        }
      }

      const files = await loadFiles(id)
      if (files.length > 0 && meta && !meta.folder) {
        problem(
          'erreur',
          `${id}/meta.yaml`,
          'La leçon a un sous-dossier « fichiers » : ajoute « dossier: true ».'
        )
      }

      const broken = problems.slice(before).some((p) => p.level === 'erreur')
      if (broken || !meta || text === null || startCode === null || testsSource === null) {
        return null
      }
      return {
        content: {
          id,
          chapterId,
          chapterTitle,
          title: meta.title,
          durationMinutes: meta.durationMinutes,
          text,
          startCode,
          criteria: meta.criteria.map((c) => ({ text: c.text })),
          hintCount: HINT_COUNT,
          stages: meta.stages ? stages : null,
          folder: meta.folder ? { files: files.map((f) => f.name) } : null
        },
        unlocks: meta.unlocks,
        links: meta.linkedLessons,
        testsSource,
        criteria: meta.criteria,
        help,
        files
      }
    }

    /** Indices et solution d'un dossier (la leçon, ou une étape). Les problèmes sont signalés. */
    async function loadHelp(where: string): Promise<LoadedHelp> {
      const solution = await read(`${where}/solution.py`)
      const text = await read(`${where}/indices.md`)
      const hints = text === null ? null : parseHints(text)
      if (hints && !hints.ok) {
        for (const message of hints.messages) problem('erreur', `${where}/indices.md`, message)
      }
      return { hints: hints?.ok ? hints.value : [], solution: solution ?? '' }
    }

    /** Fichiers fournis avec la leçon : le sous-dossier `fichiers/` est facultatif. */
    async function loadFiles(id: string): Promise<LessonFile[]> {
      const dir = join(rootDir, ...id.split('/'), 'fichiers')
      let entries
      try {
        entries = await readdir(dir, { withFileTypes: true })
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          problem('erreur', `${id}/fichiers`, describeReadError(error))
        }
        return []
      }
      const files: LessonFile[] = []
      for (const entry of entries) {
        if (entry.name.startsWith('.')) continue
        const where = `${id}/fichiers/${entry.name}`
        const path = join(dir, entry.name)
        if (!entry.isFile() || !LESSON_FILE_PATTERN.test(entry.name)) {
          problem(
            'erreur',
            where,
            'Il faut un simple fichier, nommé avec des lettres sans accent, comme « courses.txt ».'
          )
        } else if ((await stat(path)).size > MAX_FILE_LENGTH) {
          problem('erreur', where, 'Fichier trop volumineux (1 Mo au plus).')
        } else files.push({ name: entry.name, path })
      }
      return files.sort((a, b) => a.name.localeCompare(b.name))
    }
  }

  /** Cherche une leçon par identifiant. L'identifiant n'est jamais transformé en chemin : on le cherche parmi les leçons trouvées. */
  async function find(
    id: string
  ): Promise<{ ok: true; lesson: LoadedLesson } | { ok: false; message: string }> {
    if (typeof id !== 'string' || !LESSON_ID_PATTERN.test(id)) {
      return { ok: false, message: 'Leçon introuvable.' }
    }
    const { chapters, problems } = await load()
    for (const chapter of chapters) {
      const found = chapter.lessons.find((l) => l.content.id === id)
      if (found) return { ok: true, lesson: found }
    }
    const own = problems.filter((p) => p.level === 'erreur' && p.where.startsWith(`${id}/`))
    if (own.length > 0) {
      return {
        ok: false,
        message: `Cette leçon contient des erreurs : ${own.map((p) => p.message).join(' ')}`
      }
    }
    return { ok: false, message: 'Leçon introuvable.' }
  }

  /** Aide demandée : `stage` doit être donné pour un projet, et seulement pour un projet. */
  function helpFor(lesson: LoadedLesson, stage: number | null): LoadedHelp | undefined {
    if ((stage !== null) !== (lesson.content.stages !== null)) return undefined
    return lesson.help[(stage ?? 1) - 1]
  }

  return {
    async list() {
      const { chapters, problems } = await load()
      return { chapters: chapters.map((c) => c.summary), problems }
    },

    async get(id) {
      const found = await find(id)
      return found.ok ? { ok: true, lesson: found.lesson.content } : found
    },

    async getVerification(id) {
      const found = await find(id)
      if (!found.ok) return found
      const { testsSource, criteria, files } = found.lesson
      const stageSizes = found.lesson.content.stages?.map((s) => s.criteriaCount) ?? null
      return { ok: true, testsSource, criteria, files, stageSizes }
    },

    async getFolder(id) {
      const found = await find(id)
      if (!found.ok) return found
      return { ok: true, files: found.lesson.content.folder ? found.lesson.files : null }
    },

    async getHint(id, number, stage = null) {
      const found = await find(id)
      if (!found.ok) return found
      const text = helpFor(found.lesson, stage)?.hints[number - 1]
      if (text === undefined) return { ok: false, message: 'Cet indice n’existe pas.' }
      return { ok: true, number, text }
    },

    async getSolution(id, stage = null) {
      const found = await find(id)
      if (!found.ok) return found
      const help = helpFor(found.lesson, stage)
      if (!help) return { ok: false, message: 'Cette solution n’existe pas.' }
      return { ok: true, code: help.solution }
    },

    async getErrorGuide() {
      return (await readErrorGuide()).guide
    },

    async getErrorLessons(currentLessonId) {
      const { chapters } = await load()
      const lessons = chapters.flatMap((chapter) => chapter.lessons)
      const current =
        currentLessonId !== null ? lessons.find((l) => l.content.id === currentLessonId) : undefined
      return {
        linked: current?.links ?? {},
        currentId: current?.content.id ?? null,
        titles: new Map(lessons.map((l) => [l.content.id, l.content.title]))
      }
    }
  }
}
