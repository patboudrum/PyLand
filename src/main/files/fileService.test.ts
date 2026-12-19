import { mkdtemp, mkdir, readFile, rm, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { MAX_FILE_LENGTH } from '../../shared/files'
import {
  createFileService,
  describeFsError,
  withPyExtension,
  type FileDialogs
} from './fileService'

let root: string
let defaultDir: string

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'pyland-files-test-'))
  defaultDir = join(root, 'Documents', 'PyLand')
})

afterAll(async () => {
  await rm(root, { recursive: true, force: true })
})

/** Boîtes de dialogue simulées : renvoient les chemins prévus, dans l'ordre (null = annulation). */
function fakeDialogs(opts: { open?: (string | null)[]; save?: (string | null)[] }): {
  dialogs: FileDialogs
  calls: { open: string[]; save: string[] }
} {
  const open = [...(opts.open ?? [])]
  const save = [...(opts.save ?? [])]
  const calls = { open: [] as string[], save: [] as string[] }
  return {
    calls,
    dialogs: {
      chooseFileToOpen: async (dir) => {
        calls.open.push(dir)
        return open.shift() ?? null
      },
      chooseFileToSave: async (path) => {
        calls.save.push(path)
        return save.shift() ?? null
      }
    }
  }
}

describe('ouverture', () => {
  it('lit le contenu, le nom et mémorise le fichier courant', async () => {
    const file = join(root, 'bonjour.py')
    await writeFile(file, 'print("Bonjour")\n', 'utf8')
    const { dialogs, calls } = fakeDialogs({ open: [file] })
    const service = createFileService({ dialogs, defaultDir })

    const result = await service.open()
    expect(result).toEqual({
      ok: true,
      path: file,
      name: 'bonjour.py',
      content: 'print("Bonjour")\n'
    })
    expect(service.getCurrentPath()).toBe(file)
    // Le dossier par défaut est créé et proposé à l'élève.
    expect(calls.open).toEqual([defaultDir])
    expect(existsSync(defaultDir)).toBe(true)
  })

  it('conserve les accents, les emojis et les fins de ligne Windows', async () => {
    const file = join(root, 'accents.py')
    const text = '# été à l’école 🐍\r\nprint("ça marche")\r\n'
    await writeFile(file, text, 'utf8')
    const service = createFileService({
      dialogs: fakeDialogs({ open: [file] }).dialogs,
      defaultDir
    })
    const result = await service.open()
    expect(result.ok && result.content).toBe(text)
  })

  it('retire le BOM UTF-8', async () => {
    const file = join(root, 'bom.py')
    await writeFile(file, Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from('x = 1\n')]))
    const service = createFileService({
      dialogs: fakeDialogs({ open: [file] }).dialogs,
      defaultDir
    })
    const result = await service.open()
    expect(result.ok && result.content).toBe('x = 1\n')
  })

  it("renvoie « annulé » sans rien changer si l'élève annule", async () => {
    const service = createFileService({
      dialogs: fakeDialogs({ open: [null] }).dialogs,
      defaultDir
    })
    expect(await service.open()).toEqual({ ok: false, reason: 'annule' })
    expect(service.getCurrentPath()).toBeNull()
  })

  it('refuse un fichier qui n’est pas en UTF-8, sans changer de fichier courant', async () => {
    const good = join(root, 'bon.py')
    const latin1 = join(root, 'latin1.py')
    await writeFile(good, 'a = 1\n')
    await writeFile(
      latin1,
      Buffer.from([0x70, 0x72, 0x69, 0x6e, 0x74, 0x28, 0x22, 0xe9, 0x22, 0x29])
    )
    const service = createFileService({
      dialogs: fakeDialogs({ open: [good, latin1] }).dialogs,
      defaultDir
    })
    await service.open()
    const result = await service.open()
    expect(result.ok).toBe(false)
    expect(!result.ok && result.reason === 'erreur' && result.message).toContain('UTF-8')
    expect(service.getCurrentPath()).toBe(good)
  })

  it('refuse un fichier trop gros', async () => {
    const file = join(root, 'gros.py')
    await writeFile(file, 'a'.repeat(MAX_FILE_LENGTH + 1))
    const service = createFileService({
      dialogs: fakeDialogs({ open: [file] }).dialogs,
      defaultDir
    })
    const result = await service.open()
    expect(!result.ok && result.reason === 'erreur' && result.message).toContain('trop gros')
  })

  it("explique clairement un fichier qui n'existe plus", async () => {
    const file = join(root, 'disparu.py')
    const service = createFileService({
      dialogs: fakeDialogs({ open: [file] }).dialogs,
      defaultDir
    })
    const result = await service.open()
    expect(!result.ok && result.reason === 'erreur' && result.message).toContain("n'existe plus")
  })
})

describe('enregistrement', () => {
  it('demande un emplacement la première fois, puis réécrit au même endroit sans redemander', async () => {
    const file = join(root, 'premier.py')
    const { dialogs, calls } = fakeDialogs({ save: [file] })
    const service = createFileService({ dialogs, defaultDir })

    const first = await service.save('a = 1\n')
    expect(first).toEqual({ ok: true, path: file, name: 'premier.py' })
    expect(await readFile(file, 'utf8')).toBe('a = 1\n')

    const second = await service.save('a = 2\n')
    expect(second.ok).toBe(true)
    expect(await readFile(file, 'utf8')).toBe('a = 2\n')
    expect(calls.save).toHaveLength(1) // une seule boîte de dialogue
    expect(calls.save[0]).toBe(join(defaultDir, 'programme.py'))
  })

  it('écrit en UTF-8 sans BOM, accents compris', async () => {
    const file = join(root, 'utf8.py')
    const service = createFileService({
      dialogs: fakeDialogs({ save: [file] }).dialogs,
      defaultDir
    })
    await service.save('print("été")\n')
    const bytes = await readFile(file)
    expect(bytes.subarray(0, 3)).not.toEqual(Buffer.from([0xef, 0xbb, 0xbf]))
    expect(bytes.toString('utf8')).toBe('print("été")\n')
  })

  it('ajoute .py quand le nom tapé n’a pas d’extension', async () => {
    const service = createFileService({
      dialogs: fakeDialogs({ save: [join(root, 'sans_extension')] }).dialogs,
      defaultDir
    })
    const result = await service.save('x = 1\n')
    expect(result.ok && result.name).toBe('sans_extension.py')
    expect(existsSync(join(root, 'sans_extension.py'))).toBe(true)
  })

  it("annuler la boîte de dialogue n'écrit rien", async () => {
    const service = createFileService({
      dialogs: fakeDialogs({ save: [null] }).dialogs,
      defaultDir
    })
    expect(await service.save('x = 1\n')).toEqual({ ok: false, reason: 'annule' })
    expect(service.getCurrentPath()).toBeNull()
  })

  it('enregistre dans le fichier ouvert (sans demander)', async () => {
    const file = join(root, 'ouvert.py')
    await writeFile(file, 'old\n')
    const { dialogs, calls } = fakeDialogs({ open: [file] })
    const service = createFileService({ dialogs, defaultDir })
    await service.open()
    const result = await service.save('new\n')
    expect(result.ok).toBe(true)
    expect(await readFile(file, 'utf8')).toBe('new\n')
    expect(calls.save).toHaveLength(0)
  })

  it('signale un dossier disparu sans changer le fichier courant', async () => {
    const dir = join(root, 'temporaire')
    await mkdir(dir)
    const file = join(dir, 'a.py')
    const service = createFileService({
      dialogs: fakeDialogs({ save: [file] }).dialogs,
      defaultDir
    })
    await service.save('1\n')
    await rm(dir, { recursive: true })
    const result = await service.save('2\n')
    expect(!result.ok && result.reason === 'erreur' && result.message).toContain('Enregistrer sous')
  })

  it('refuse un contenu trop long', async () => {
    const service = createFileService({ dialogs: fakeDialogs({}).dialogs, defaultDir })
    const result = await service.save('a'.repeat(MAX_FILE_LENGTH + 1))
    expect(!result.ok && result.reason === 'erreur' && result.message).toContain('trop long')
  })
})

describe('enregistrer sous et nouveau document', () => {
  it('Enregistrer sous demande toujours un emplacement et change le fichier courant', async () => {
    const a = join(root, 'a.py')
    const b = join(root, 'b.py')
    const { dialogs, calls } = fakeDialogs({ save: [a, b] })
    const service = createFileService({ dialogs, defaultDir })

    await service.save('un\n') // premier enregistrement : a.py
    const result = await service.saveAs('deux\n') // copie sous un autre nom : b.py
    expect(result).toEqual({ ok: true, path: b, name: 'b.py' })
    expect(service.getCurrentPath()).toBe(b)
    expect(await readFile(a, 'utf8')).toBe('un\n') // l'ancien fichier n'est pas modifié
    expect(await readFile(b, 'utf8')).toBe('deux\n')
    // La boîte de dialogue s'ouvre sur le fichier courant.
    expect(calls.save[1]).toBe(a)

    await service.save('trois\n') // les enregistrements suivants vont dans b.py
    expect(await readFile(b, 'utf8')).toBe('trois\n')
    expect(await readFile(a, 'utf8')).toBe('un\n')
  })

  it('annuler Enregistrer sous garde le fichier courant', async () => {
    const a = join(root, 'garde.py')
    const service = createFileService({
      dialogs: fakeDialogs({ save: [a, null] }).dialogs,
      defaultDir
    })
    await service.save('x\n')
    expect(await service.saveAs('y\n')).toEqual({ ok: false, reason: 'annule' })
    expect(service.getCurrentPath()).toBe(a)
    expect(await readFile(a, 'utf8')).toBe('x\n')
  })

  it("un échec d'écriture lors d'Enregistrer sous garde le fichier courant", async () => {
    const a = join(root, 'reste.py')
    const impossible = join(root, 'dossier-absent', 'x.py')
    const service = createFileService({
      dialogs: fakeDialogs({ save: [a, impossible] }).dialogs,
      defaultDir
    })
    await service.save('x\n')
    const result = await service.saveAs('y\n')
    expect(result.ok).toBe(false)
    expect(service.getCurrentPath()).toBe(a)
  })

  it('Nouveau oublie le fichier courant : le prochain Enregistrer redemande un nom', async () => {
    const a = join(root, 'ancien.py')
    const b = join(root, 'nouveau.py')
    const { dialogs, calls } = fakeDialogs({ save: [a, b] })
    const service = createFileService({ dialogs, defaultDir })
    await service.save('ancien\n')

    service.newDocument()
    expect(service.getCurrentPath()).toBeNull()
    await service.save('nouveau\n')
    expect(calls.save).toHaveLength(2)
    expect(await readFile(a, 'utf8')).toBe('ancien\n') // jamais écrasé par le nouveau document
    expect(await readFile(b, 'utf8')).toBe('nouveau\n')
  })
})

describe('chemin du document pour l\u2019aide à la saisie', () => {
  it('est un chemin fictif du dossier par défaut tant que le document n\u2019a pas de nom', async () => {
    const service = createFileService({ dialogs: fakeDialogs({}).dialogs, defaultDir })
    expect(service.getDocumentPath()).toBe(join(defaultDir, '__sans_titre__.py'))
    expect(existsSync(service.getDocumentPath())).toBe(false)
  })

  it('devient le fichier courant après un enregistrement, et redevient fictif après Nouveau', async () => {
    const file = join(root, 'chemin.py')
    const service = createFileService({
      dialogs: fakeDialogs({ save: [file] }).dialogs,
      defaultDir
    })
    await service.save('x = 1\n')
    expect(service.getDocumentPath()).toBe(file)
    service.newDocument()
    expect(service.getDocumentPath()).toBe(join(defaultDir, '__sans_titre__.py'))
  })
})

describe('fonctions utilitaires', () => {
  it('withPyExtension', () => {
    expect(withPyExtension('/a/b/essai')).toBe('/a/b/essai.py')
    expect(withPyExtension('/a/b/essai.py')).toBe('/a/b/essai.py')
    expect(withPyExtension('/a/b/essai.txt')).toBe('/a/b/essai.txt')
  })

  it('describeFsError traduit les codes courants', () => {
    const err = (code: string): Error => Object.assign(new Error('x'), { code })
    expect(describeFsError(err('EACCES'), 'enregistrer', '/a/b.py')).toContain('pas le droit')
    expect(describeFsError(err('EBUSY'), 'ouvrir', '/a/b.py')).toContain('autre programme')
    expect(describeFsError(err('ENOSPC'), 'enregistrer', '/a/b.py')).toContain('place')
    expect(describeFsError(err('EISDIR'), 'ouvrir', '/a/b.py')).toContain('dossier')
    expect(describeFsError(err('EXXX'), 'ouvrir', '/a/b.py')).toContain('Impossible')
  })
})
