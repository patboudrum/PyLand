// Orchestration de « Vérifier » : lit les tests de la leçon, prépare l'environnement de pytest,
// lance la vérification. Indépendant d'Electron (tout est injecté). Une seule vérification à la fois.

import type { BadgeId } from '../../shared/badges'
import { countPassedStages } from '../../shared/stages'
import type { VerifyStartResult } from '../../shared/verify'
import type { PytestEnvOutcome } from '../python/pytestEnv'
import type { LessonReader } from './lessonReader'
import { startVerification, type VerifyHandle, type VerifyOptions } from './verifier'
import { buildVerification } from './verifyResults'

export interface LessonVerifier {
  /** Vérifie le code de l'élève avec les tests de la leçon `id`. */
  verify: (id: string, studentCode: string) => Promise<VerifyStartResult>
  /** Annule la vérification en cours (y compris pendant la préparation de l'environnement). */
  cancel: () => void
}

export interface LessonVerifierOptions {
  reader: Pick<LessonReader, 'getVerification'>
  ensurePytestEnv: () => Promise<PytestEnvOutcome>
  /** Bibliothèques livrées avec PyLand. */
  librariesDir?: string
  /** Dossier où créer les dossiers temporaires. */
  baseDir: string
  timeoutMs?: VerifyOptions['timeoutMs']
  runTimeoutSeconds?: VerifyOptions['runTimeoutSeconds']
  /**
   * Appelé (avant la réponse à l'interface) quand une vérification réussit tous les critères :
   * c'est ici, dans le processus principal, que la réussite est notée. Une erreur levée par ce
   * rappel ne change jamais le résultat de la vérification.
   */
  onValidated?: (lessonId: string) => void
  /**
   * Projet guidé : appelé quand les `stage` premières étapes sont réussies. Note l'étape et renvoie
   * vrai si elle ne l'était pas encore.
   */
  onStagePassed?: (lessonId: string, stage: number) => boolean
  /** Appelé après un essai raté : critères manquants sans nouvelle étape, ou limite de temps dépassée. */
  onFailed?: (lessonId: string) => void
  /** Attribue les badges mérités et renvoie les nouveaux. Appelé une fois le résultat noté. */
  awardBadges?: () => Promise<BadgeId[]>
}

export const MAX_STUDENT_CODE_LENGTH = 1_000_000

export function createLessonVerifier(options: LessonVerifierOptions): LessonVerifier {
  let busy = false
  let cancelRequested = false
  let handle: VerifyHandle | null = null

  return {
    async verify(id, studentCode) {
      if (typeof id !== 'string' || id.length > 200) {
        return { ok: false, reason: 'lecon', message: 'Leçon introuvable.' }
      }
      if (typeof studentCode !== 'string' || studentCode.length > MAX_STUDENT_CODE_LENGTH) {
        return { ok: false, reason: 'erreur', message: 'Code invalide ou trop long.' }
      }
      // `busy` est levé avant toute attente : deux clics rapprochés ne lancent pas deux vérifications.
      if (busy)
        return {
          ok: false,
          reason: 'deja-en-cours',
          message: 'Une vérification est déjà en cours.'
        }
      busy = true
      cancelRequested = false
      try {
        const lesson = await options.reader.getVerification(id)
        if (!lesson.ok) return { ok: false, reason: 'lecon', message: lesson.message }

        // Au premier besoin, cela crée l'environnement (une dizaine de secondes).
        const env = await options.ensurePytestEnv()
        if (!env.ok) {
          return {
            ok: false,
            reason: env.reason === 'python-absent' ? 'python-absent' : 'environnement',
            message: env.message,
            ...(env.detail ? { detail: env.detail } : {})
          }
        }
        if (cancelRequested) {
          return {
            ok: true,
            result: buildVerification({ status: 'annule', tests: [] }, lesson.criteria)
          }
        }

        handle = startVerification({
          pythonPath: env.python,
          testsSource: lesson.testsSource,
          studentCode,
          files: lesson.files,
          librariesDir: options.librariesDir,
          baseDir: options.baseDir,
          timeoutMs: options.timeoutMs,
          runTimeoutSeconds: options.runTimeoutSeconds
        })
        const result = buildVerification(await handle.result, lesson.criteria)
        if (result.status === 'reussie') {
          try {
            options.onValidated?.(id)
          } catch {
            // noter la réussite ne doit jamais empêcher l'élève de la voir
          }
        }
        if (result.status === 'echec' && lesson.stageSizes) {
          const stage = countPassedStages(lesson.stageSizes, result.criteria)
          try {
            if (stage > 0 && options.onStagePassed?.(id, stage)) result.stagePassed = stage
          } catch {
            // même règle que pour la réussite
          }
        }
        if (result.status === 'delai' || (result.status === 'echec' && !result.stagePassed)) {
          try {
            options.onFailed?.(id)
          } catch {
            // même règle
          }
        }
        if (result.status === 'reussie' || result.status === 'echec') {
          const newBadges = (await options.awardBadges?.().catch(() => [])) ?? []
          if (newBadges.length > 0) return { ok: true, result, newBadges }
        }
        return { ok: true, result }
      } catch (error) {
        return { ok: false, reason: 'erreur', message: String(error) }
      } finally {
        handle = null
        busy = false
      }
    },

    cancel() {
      cancelRequested = true
      handle?.cancel()
    }
  }
}
