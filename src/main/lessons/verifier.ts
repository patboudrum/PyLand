// Lance les tests d'une leçon (`tests.py`) sur le code de l'élève. Indépendant d'Electron :
// le Python de l'environnement de pytest et le dossier de travail sont injectés.
//
// Principe de sécurité (règle 5) : le code de l'élève ne tourne jamais dans le processus de pytest.
// Le plugin de PyLand le lance à part, avec son propre délai (voir plugin/pyland_plugin.py). En plus,
// toute la vérification a une limite de temps : au-delà, l'arbre de processus est arrêté.

import { spawn } from 'child_process'
import { randomUUID } from 'crypto'
import { copyFile, mkdir, readFile, rm, writeFile } from 'fs/promises'
import { join } from 'path'
import type { RawTestResult, RawVerification } from '../../shared/verify'
import { killProcessTree } from '../python/runner'
import type { LessonFile } from './lessonReader'
import windowDriverSource from './plugin/pyland_fenetre.py?raw'
import pluginSource from './plugin/pyland_plugin.py?raw'

export const DEFAULT_VERIFY_TIMEOUT_MS = 30_000
export const DEFAULT_RUN_TIMEOUT_S = 5
const OUTPUT_KEEP = 20_000

export interface VerifyOptions {
  /** Python de l'environnement de pytest (`PytestEnvOutcome.python`). */
  pythonPath: string
  /** Contenu de `tests.py` de la leçon. */
  testsSource: string
  /** Code de l'élève. */
  studentCode: string
  /** Fichiers fournis avec la leçon : chaque exécution du programme en reçoit une copie neuve. */
  files?: readonly LessonFile[]
  /** Bibliothèques livrées avec PyLand, que le programme de l'élève peut importer. */
  librariesDir?: string
  /** Dossier où créer le dossier temporaire de la vérification. */
  baseDir: string
  /** Limite de temps de toute la vérification. */
  timeoutMs?: number
  /** Limite de temps de chaque exécution du programme de l'élève, en secondes. */
  runTimeoutSeconds?: number
}

export interface VerifyHandle {
  /** Arrête la vérification (le résultat sera `annule`). */
  cancel: () => void
  result: Promise<RawVerification>
}

function tail(text: string, max: number = OUTPUT_KEEP): string {
  const trimmed = text.trim()
  return trimmed.length > max ? `…${trimmed.slice(-max)}` : trimmed
}

interface ParsedResults {
  tests: RawTestResult[]
  collectError?: string
  /** Il manque à l'ordinateur ce qu'il faut pour juger la réponse (Tkinter) : message pour l'élève. */
  missingTool?: string
}

/** Lit le fichier de résultats du plugin (une ligne JSON par résultat). Les lignes illisibles sont ignorées. */
export function parseResults(text: string): ParsedResults {
  const tests: RawTestResult[] = []
  let collectError: string | undefined
  let missingTool: string | undefined
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    let record: unknown
    try {
      record = JSON.parse(line)
    } catch {
      continue
    }
    if (typeof record !== 'object' || record === null) continue
    const r = record as Record<string, unknown>
    if (typeof r.collect_error === 'string') {
      collectError = r.collect_error
    } else if (typeof r.missing_tool === 'string') {
      missingTool = r.missing_tool
    } else if (
      typeof r.name === 'string' &&
      (r.outcome === 'passed' ||
        r.outcome === 'failed' ||
        r.outcome === 'error' ||
        r.outcome === 'skipped')
    ) {
      tests.push({
        name: r.name,
        outcome: r.outcome,
        ...(typeof r.message === 'string' && r.message ? { message: r.message } : {})
      })
    }
  }
  return {
    tests,
    ...(collectError !== undefined ? { collectError } : {}),
    ...(missingTool !== undefined ? { missingTool } : {})
  }
}

/**
 * Lance `tests.py` sur le code de l'élève, avec le Python de l'environnement de pytest.
 * Le dossier temporaire est toujours supprimé à la fin.
 */
export function startVerification(options: VerifyOptions): VerifyHandle {
  const timeoutMs = options.timeoutMs ?? DEFAULT_VERIFY_TIMEOUT_MS
  const runTimeout = options.runTimeoutSeconds ?? DEFAULT_RUN_TIMEOUT_S

  let cancelled = false
  let kill: (() => void) | null = null

  const result = (async (): Promise<RawVerification> => {
    const dir = join(options.baseDir, randomUUID())
    try {
      const workDir = join(dir, 'work')
      const studentFile = join(workDir, 'main.py')
      const resultsFile = join(dir, 'results.jsonl')
      const filesDir = join(dir, 'fichiers')
      await mkdir(workDir, { recursive: true })
      await mkdir(filesDir)
      await Promise.all([
        writeFile(studentFile, options.studentCode, 'utf8'),
        writeFile(join(dir, 'tests.py'), options.testsSource, 'utf8'),
        writeFile(join(dir, 'pyland_plugin.py'), pluginSource, 'utf8'),
        writeFile(join(dir, 'pyland_fenetre.py'), windowDriverSource, 'utf8'),
        // Un fichier de configuration vide fixe la racine ici : pytest ne remonte pas
        // chercher la configuration d'un dossier parent.
        writeFile(join(dir, 'pytest.ini'), '[pytest]\n', 'utf8'),
        writeFile(resultsFile, '', 'utf8'),
        ...(options.files ?? []).map((file) => copyFile(file.path, join(filesDir, file.name)))
      ])
      if (cancelled) return { status: 'annule', tests: [] }

      const child = spawn(
        options.pythonPath,
        ['-m', 'pytest', '-p', 'pyland_plugin', '-p', 'no:cacheprovider', '-q', 'tests.py'],
        {
          cwd: dir, // `python -m` y cherche le plugin
          windowsHide: true,
          detached: process.platform !== 'win32',
          stdio: ['ignore', 'pipe', 'pipe'],
          env: {
            ...process.env,
            PYTHONIOENCODING: 'utf-8',
            PYTHONDONTWRITEBYTECODE: '1',
            // Aucun plugin pytest autre que ceux qu'on demande.
            PYTEST_DISABLE_PLUGIN_AUTOLOAD: '1',
            PYLAND_STUDENT_FILE: studentFile,
            PYLAND_RESULTS_FILE: resultsFile,
            PYLAND_FILES_DIR: filesDir,
            // Pour le programme de l'élève seulement : pytest garde ses propres bibliothèques.
            PYLAND_LIBRARIES_DIR: options.librariesDir ?? '',
            PYLAND_RUN_TIMEOUT: String(runTimeout)
          }
        }
      )

      let stdout = ''
      let stderr = ''
      child.stdout.setEncoding('utf8')
      child.stderr.setEncoding('utf8')
      child.stdout.on('data', (text: string) => (stdout = tail(stdout + text, OUTPUT_KEEP * 2)))
      child.stderr.on('data', (text: string) => (stderr = tail(stderr + text, OUTPUT_KEEP * 2)))

      let timedOut = false
      kill = () => killProcessTree(child.pid)
      const timer = setTimeout(() => {
        timedOut = true
        kill?.()
      }, timeoutMs)

      const end = await new Promise<{ code: number | null; error?: string }>((resolve) => {
        child.on('error', (error) => resolve({ code: null, error: error.message }))
        // `close` : on attend d'avoir reçu toute la sortie.
        child.on('close', (code) => resolve({ code }))
        if (cancelled) kill?.() // annulé pendant le démarrage
      })
      clearTimeout(timer)
      kill = null

      const parsed = parseResults(await readFile(resultsFile, 'utf8').catch(() => ''))
      if (cancelled) return { status: 'annule', tests: parsed.tests }
      if (timedOut) return { status: 'delai', tests: parsed.tests }
      if (end.error) {
        return {
          status: 'erreur',
          message: 'Impossible de lancer la vérification.',
          detail: end.error
        }
      }
      if (parsed.collectError !== undefined) {
        return {
          status: 'erreur-de-lecon',
          message: `Le fichier tests.py de la leçon est cassé : ${parsed.collectError}`
        }
      }
      if (parsed.missingTool !== undefined) {
        return { status: 'erreur', message: parsed.missingTool }
      }
      // pytest : 0 = tout réussi, 1 = des tests ont échoué. Le reste est un problème d'outil.
      if (end.code === 0 || end.code === 1) return { status: 'termine', tests: parsed.tests }
      return {
        status: 'erreur',
        message: 'La vérification a rencontré un problème technique.',
        detail: tail(`${stderr}\n${stdout}`)
      }
    } catch (error) {
      return {
        status: 'erreur',
        message: 'La vérification a rencontré un problème technique.',
        detail: String(error)
      }
    } finally {
      await rm(dir, { recursive: true, force: true }).catch(() => undefined)
    }
  })()

  return {
    cancel: () => {
      cancelled = true
      kill?.()
    },
    result
  }
}
