// Attribution des badges : compare la progression à la liste des leçons et enregistre les nouveaux.
// Indépendant d'Electron.

import { deservedBadges, type BadgeId } from '../../shared/badges'
import type { LessonReader } from '../lessons/lessonReader'
import type { ProgressService } from './progressService'

/** Enregistre les badges mérités et renvoie ceux qui viennent d'être gagnés. */
export async function awardBadges(
  reader: Pick<LessonReader, 'list'>,
  progress: Pick<ProgressService, 'snapshot' | 'recordBadge'>
): Promise<BadgeId[]> {
  const catalog = await reader.list()
  // Lu après l'attente : une réinitialisation faite entre-temps est prise en compte.
  return deservedBadges(catalog, progress.snapshot()).filter((id) => progress.recordBadge(id))
}
