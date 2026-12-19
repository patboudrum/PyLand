import { mkdtemp, mkdir, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FileDialogRequest } from '../../shared/fileDialog'
import { createFileDialogHost, type FileDialogHost } from './fileDialogHost'
import { createFolderBrowser } from './folderBrowser'

let root: string

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'pyland-dialog-test-'))
  await mkdir(join(root, 'sous'))
  await writeFile(join(root, 'a.py'), 'print(1)\n')
})

afterAll(async () => {
  await rm(root, { recursive: true, force: true })
})

function setup(canShow = true): {
  host: FileDialogHost
  requests: FileDialogRequest[]
  disposed: () => number
  reload: () => void
  /** Attend que la boîte suivante soit annoncée à l'interface (comme le ferait le renderer). */
  opened: () => Promise<void>
} {
  const requests: FileDialogRequest[] = []
  let disposed = 0
  let cancel: (() => void) | null = null
  const host = createFileDialogHost({
    browser: createFolderBrowser({ places: [], fallbackDir: root }),
    notify(request, onCancel) {
      if (!canShow) return null
      requests.push(request)
      cancel = onCancel
      return () => void disposed++
    }
  })
  let seen = 0
  async function opened(): Promise<void> {
    while (requests.length <= seen) await new Promise((resolve) => setTimeout(resolve, 1))
    seen = requests.length
  }
  return { host, requests, disposed: () => disposed, reload: () => cancel?.(), opened }
}

describe('createFileDialogHost', () => {
  it('ouvre : annonce la demande, puis renvoie le fichier choisi', async () => {
    const { host, requests, disposed, opened } = setup()
    const chosen = host.chooseFileToOpen(root)
    await opened()
    await expect(host.view()).resolves.toMatchObject({ path: root })
    expect(requests).toEqual([{ mode: 'ouvrir', initialName: '' }])
    expect(await host.confirm('a.py', false)).toEqual({ ok: true })
    expect(await chosen).toBe(join(root, 'a.py'))
    expect(disposed()).toBe(1)
    // La boîte est fermée : plus rien n'est accepté.
    expect(await host.view()).toBeNull()
    expect(await host.confirm('a.py', false)).toMatchObject({ ok: false })
  })

  it('enregistre : propose le nom du fichier courant dans son dossier', async () => {
    const { host, requests, opened } = setup()
    const chosen = host.chooseFileToSave(join(root, 'a.py'))
    await opened()
    expect(requests).toEqual([{ mode: 'enregistrer', initialName: 'a.py' }])
    expect(await host.confirm('a', false)).toMatchObject({ ok: false, reason: 'existe' })
    expect(await host.confirm('a', true)).toEqual({ ok: true })
    expect(await chosen).toBe(join(root, 'a.py'))
  })

  it('reste ouverte après un nom refusé, puis accepte un nom valide', async () => {
    const { host, opened } = setup()
    const chosen = host.chooseFileToSave(join(root, 'programme.py'))
    await opened()
    expect(await host.confirm('a/b', false)).toMatchObject({ ok: false, reason: 'invalide' })
    expect(await host.confirm('b', false)).toEqual({ ok: true })
    expect(await chosen).toBe(join(root, 'b.py'))
  })

  it('suit la navigation dans les dossiers', async () => {
    const { host, opened } = setup()
    const chosen = host.chooseFileToOpen(root)
    await opened()
    const view = await host.navigate({ kind: 'enter', name: 'sous' })
    expect(view?.path).toBe(join(root, 'sous'))
    host.cancel()
    expect(await chosen).toBeNull()
  })

  it('renvoie null quand l’élève annule', async () => {
    const { host, disposed, opened } = setup()
    const chosen = host.chooseFileToOpen(root)
    await opened()
    host.cancel()
    expect(await chosen).toBeNull()
    expect(disposed()).toBe(1)
  })

  it('renvoie null quand la fenêtre est rechargée ou fermée', async () => {
    const { host, reload, opened } = setup()
    const chosen = host.chooseFileToOpen(root)
    await opened()
    reload()
    expect(await chosen).toBeNull()
    expect(await host.view()).toBeNull()
  })

  it('renvoie null sans rien afficher quand aucune fenêtre n’est disponible', async () => {
    const { host } = setup(false)
    expect(await host.chooseFileToOpen(root)).toBeNull()
  })

  it('ferme la boîte précédente quand une nouvelle s’ouvre', async () => {
    const { host, opened } = setup()
    const first = host.chooseFileToOpen(root)
    await opened()
    const second = host.chooseFileToSave(join(root, 'x.py'))
    expect(await first).toBeNull()
    await opened()
    expect(await host.confirm('x', false)).toEqual({ ok: true })
    expect(await second).toBe(join(root, 'x.py'))
  })
})
