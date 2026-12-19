import { mkdtemp, mkdir, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { dirname, join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createFolderBrowser, listWindowsDrives, type FolderBrowser } from './folderBrowser'

let root: string
let programs: string

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'pyland-browser-test-'))
  programs = join(root, 'Mes programmes')
  await mkdir(join(programs, 'zèbre'), { recursive: true })
  await mkdir(join(programs, 'Animaux'), { recursive: true })
  await mkdir(join(programs, '.cache'), { recursive: true })
  await mkdir(join(programs, 'jeu10.py'), { recursive: true }) // un dossier qui ressemble à un fichier
  await writeFile(join(programs, 'b.py'), 'print(2)\n')
  await writeFile(join(programs, 'a2.py'), 'print(1)\n')
  await writeFile(join(programs, 'a10.PY'), 'print(1)\n')
  await writeFile(join(programs, 'notes.txt'), 'pas du Python')
  await writeFile(join(programs, '.cache.py'), 'caché')
  await writeFile(join(programs, 'Animaux', 'chat.py'), 'x = 1\n')
})

afterAll(async () => {
  await rm(root, { recursive: true, force: true })
})

function browser(): FolderBrowser {
  return createFolderBrowser({
    places: [
      { id: 'pyland', label: 'Mes programmes', path: programs },
      { id: 'racine', label: 'Racine du test', path: root }
    ],
    fallbackDir: root
  })
}

describe('createFolderBrowser : affichage', () => {
  it('liste les dossiers d’abord, puis les .py, sans fichiers cachés ni autres fichiers', async () => {
    const b = browser()
    await b.open(programs)
    const view = await b.view()
    expect(view.path).toBe(programs)
    expect(view.entries.map((e) => `${e.kind}:${e.name}`)).toEqual([
      'dossier:Animaux',
      'dossier:jeu10.py',
      'dossier:zèbre',
      'fichier:a2.py',
      'fichier:a10.PY', // tri « naturel » : 2 avant 10
      'fichier:b.py'
    ])
    expect(view.truncated).toBe(false)
    expect(view.places.map((p) => p.id)).toEqual(['pyland', 'racine'])
    // L'interface ne reçoit jamais le chemin d'un raccourci.
    expect(JSON.stringify(view.places)).not.toContain(root.replace(/\\/g, '\\\\'))
  })

  it('remonte jusqu’à un dossier existant si le dossier de départ a disparu', async () => {
    const b = browser()
    await b.open(join(programs, 'Animaux', 'disparu', 'encore'))
    expect((await b.view()).path).toBe(join(programs, 'Animaux'))
  })

  it('se replie sur le dossier de repli si rien n’est lisible', async () => {
    const b = createFolderBrowser({ places: [], fallbackDir: root })
    await b.open(join(root, 'absent\u0000'))
    expect((await b.view()).path).toBe(root)
  })
})

describe('createFolderBrowser : navigation', () => {
  it('entre dans un dossier, remonte, et va à un raccourci', async () => {
    const b = browser()
    await b.open(programs)
    let view = await b.navigate({ kind: 'enter', name: 'Animaux' })
    expect(view.path).toBe(join(programs, 'Animaux'))
    expect(view.entries).toEqual([{ name: 'chat.py', kind: 'fichier' }])
    view = await b.navigate({ kind: 'up' })
    expect(view.path).toBe(programs)
    view = await b.navigate({ kind: 'place', id: 'racine' })
    expect(view.path).toBe(root)
    expect(view.entries.map((e) => e.name)).toEqual(['Mes programmes'])
  })

  it('refuse tout ce qui n’est pas un dossier du dossier affiché', async () => {
    const b = browser()
    await b.open(programs)
    for (const name of ['..', '../..', root, 'Animaux/..', 'inconnu', 'b.py', '']) {
      const view = await b.navigate({ kind: 'enter', name })
      expect(view.path, name).toBe(programs)
    }
    const view = await b.navigate({ kind: 'place', id: 'inexistant' })
    expect(view.path).toBe(programs)
  })

  it('ne remonte pas au-delà de la racine du disque', async () => {
    const b = createFolderBrowser({ places: [], fallbackDir: root })
    let dir = root
    while (dirname(dir) !== dir) dir = dirname(dir)
    await b.open(dir)
    const view = await b.view()
    expect(view.canGoUp).toBe(false)
    expect((await b.navigate({ kind: 'up' })).path).toBe(dir)
  })

  it('reste dans le dossier actuel, avec un message, si un raccourci a disparu', async () => {
    const b = createFolderBrowser({
      places: [{ id: 'perdu', label: 'Perdu', path: join(root, 'nexiste-pas') }],
      fallbackDir: programs
    })
    await b.open(programs)
    const view = await b.navigate({ kind: 'place', id: 'perdu' })
    expect(view.path).toBe(programs)
    expect(view.error).toMatch(/n'existe plus/)
    expect((await b.navigate({ kind: 'enter', name: 'Animaux' })).error).toBeUndefined()
  })

  it('coupe une liste trop longue', async () => {
    const big = join(root, 'gros')
    await mkdir(big)
    await Promise.all(
      Array.from({ length: 2005 }, (_, i) =>
        writeFile(join(big, `f${String(i).padStart(4, '0')}.py`), '')
      )
    )
    const b = browser()
    await b.open(big)
    const view = await b.view()
    expect(view.entries).toHaveLength(2000)
    expect(view.truncated).toBe(true)
  })
})

describe('createFolderBrowser : choix d’un fichier', () => {
  it('résout un fichier existant du dossier affiché', async () => {
    const b = browser()
    await b.open(programs)
    expect(await b.resolveToOpen('b.py')).toEqual({ ok: true, path: join(programs, 'b.py') })
  })

  it('refuse un nom avec chemin, un dossier ou un fichier disparu', async () => {
    const b = browser()
    await b.open(programs)
    for (const name of [
      '../b.py',
      'Animaux\\chat.py',
      'Animaux/chat.py',
      '..',
      '',
      'Animaux',
      'absent.py'
    ]) {
      const result = await b.resolveToOpen(name)
      expect(result.ok, name).toBe(false)
    }
  })

  it('enregistre sous un nouveau nom, avec .py ajouté', async () => {
    const b = browser()
    await b.open(programs)
    expect(await b.resolveToSave('nouveau', false)).toEqual({
      ok: true,
      path: join(programs, 'nouveau.py')
    })
    expect(await b.resolveToSave('  mon jeu.py ', false)).toEqual({
      ok: true,
      path: join(programs, 'mon jeu.py')
    })
  })

  it('demande confirmation avant de remplacer un fichier existant', async () => {
    const b = browser()
    await b.open(programs)
    const first = await b.resolveToSave('b', false)
    expect(first).toMatchObject({ ok: false, reason: 'existe' })
    expect(await b.resolveToSave('b', true)).toEqual({ ok: true, path: join(programs, 'b.py') })
  })

  it('refuse un nom invalide, ou celui d’un dossier existant', async () => {
    const b = browser()
    await b.open(programs)
    expect(await b.resolveToSave('../evasion', false)).toMatchObject({
      ok: false,
      reason: 'invalide'
    })
    expect(await b.resolveToSave('con', false)).toMatchObject({ ok: false, reason: 'invalide' })
    expect(await b.resolveToSave('Animaux.py', true)).toMatchObject({ ok: true })
    const clash = await b.resolveToSave('jeu10.py', true)
    expect(clash).toMatchObject({ ok: false, reason: 'invalide' })
  })
})

describe('listWindowsDrives', () => {
  it.skipIf(process.platform !== 'win32')('trouve au moins le disque C:', async () => {
    const drives = await listWindowsDrives()
    expect(drives.some((d) => d.path === 'C:\\')).toBe(true)
  })
})
