import { describe, expect, it } from 'vitest'
import type { FileSaveResult } from '../../shared/files'
import { resolveRunTarget } from './runTarget'

function fakeFiles(
  path: string | null,
  result: FileSaveResult
): { files: Parameters<typeof resolveRunTarget>[0]; saved: string[] } {
  const saved: string[] = []
  return {
    saved,
    files: {
      getCurrentPath: () => path,
      save: async (content) => {
        saved.push(content)
        return result
      }
    }
  }
}

describe('resolveRunTarget', () => {
  it('lance un fichier temporaire, sans rien enregistrer, pour un document sans nom', async () => {
    const { files, saved } = fakeFiles(null, { ok: false, reason: 'annule' })
    expect(await resolveRunTarget(files, 'print(1)')).toEqual({ kind: 'temp' })
    expect(saved).toEqual([])
  })

  it('enregistre le code dans le fichier courant, puis le désigne comme programme à lancer', async () => {
    const { files, saved } = fakeFiles('/d/jeu.py', { ok: true, path: '/d/jeu.py', name: 'jeu.py' })
    expect(await resolveRunTarget(files, 'print(2)')).toEqual({
      kind: 'file',
      path: '/d/jeu.py',
      name: 'jeu.py'
    })
    expect(saved).toEqual(['print(2)'])
  })

  it("ne lance rien si l'enregistrement échoue, et explique pourquoi", async () => {
    const { files } = fakeFiles('/d/jeu.py', {
      ok: false,
      reason: 'erreur',
      message: 'Il n’y a plus de place sur le disque.'
    })
    const target = await resolveRunTarget(files, 'print(3)')
    expect(target.kind).toBe('error')
    expect(target.kind === 'error' && target.message).toContain('plus de place')
  })

  it("ne lance rien si l'enregistrement est annulé", async () => {
    const { files } = fakeFiles('/d/jeu.py', { ok: false, reason: 'annule' })
    const target = await resolveRunTarget(files, 'x')
    expect(target.kind === 'error' && target.message).toContain('annulé')
  })
})
