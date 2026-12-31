import { mkdtemp, mkdir, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { dirname, join } from 'path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { MAX_FILE_LENGTH } from '../../shared/files'
import { createLessonReader } from './lessonReader'

let base: string
let root: string
let counter = 0

beforeAll(async () => {
  base = await mkdtemp(join(tmpdir(), 'pyland-lessons-test-'))
})

afterAll(async () => {
  await rm(base, { recursive: true, force: true })
})

beforeEach(async () => {
  root = join(base, `lecons-${++counter}`)
  await mkdir(root)
})

async function put(relative: string, content: string | Buffer): Promise<void> {
  const path = join(root, ...relative.split('/'))
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, content)
}

const META = `titre: La boucle for
duree_minutes: 10
criteres:
  - texte: Utilise une boucle for
    test: test_utilise_for
  - texte: Affiche 1, 2, 3
    test: test_affichage
`
const HINTS = '# Indice 1\nPiste.\n\n# Indice 2\nNotion.\n\n# Indice 3\nExemple.\n'
const TESTS = 'def test_utilise_for():\n    pass\n\ndef test_affichage():\n    pass\n'

/** Écrit une leçon complète et valide ; `overrides` remplace ou supprime (null) des fichiers. */
async function putLesson(
  id: string,
  overrides: Record<string, string | Buffer | null> = {}
): Promise<void> {
  const files: Record<string, string | Buffer | null> = {
    'meta.yaml': META,
    'lecon.md': '# La boucle for\n\nAffiche les nombres de 1 à 5.\n',
    'depart.py': '# Écris ton code ici\n',
    'tests.py': TESTS,
    'indices.md': HINTS,
    'solution.py': 'for i in range(1, 6):\n    print(i)\n',
    ...overrides
  }
  for (const [name, content] of Object.entries(files)) {
    if (content !== null) await put(`${id}/${name}`, content)
  }
}

async function putChapter(id: string, title = 'Un chapitre'): Promise<void> {
  await put(`${id}/chapitre.yaml`, `titre: ${title}\ndescription: Une description.\n`)
}

describe('createLessonReader : liste', () => {
  it('lit un chapitre et sa leçon', async () => {
    await putChapter('03-boucles', 'Les boucles')
    await putLesson('03-boucles/02-boucle-for')
    const catalog = await createLessonReader(root).list()
    expect(catalog.problems).toEqual([])
    expect(catalog.chapters).toEqual([
      {
        id: '03-boucles',
        title: 'Les boucles',
        description: 'Une description.',
        lessons: [
          {
            id: '03-boucles/02-boucle-for',
            title: 'La boucle for',
            durationMinutes: 10,
            unlocks: [],
            stageCount: null
          }
        ]
      }
    ])
  })

  it('ordonne chapitres et leçons par numéro (2 avant 10), pas par ordre alphabétique', async () => {
    for (const chapter of ['10-fin', '02-debut', '01-intro']) await putChapter(chapter)
    for (const lesson of ['10-b', '02-a', '03-c']) await putLesson(`02-debut/${lesson}`)
    await putLesson('01-intro/01-x')
    await putLesson('10-fin/01-y')
    const { chapters } = await createLessonReader(root).list()
    expect(chapters.map((c) => c.id)).toEqual(['01-intro', '02-debut', '10-fin'])
    expect(chapters[1].lessons.map((l) => l.id)).toEqual([
      '02-debut/02-a',
      '02-debut/03-c',
      '02-debut/10-b'
    ])
  })

  it('signale un dossier des leçons introuvable', async () => {
    const catalog = await createLessonReader(join(root, 'absent')).list()
    expect(catalog.chapters).toEqual([])
    expect(catalog.problems).toEqual([
      { level: 'erreur', where: '', message: 'Le dossier des leçons est introuvable.' }
    ])
  })

  it('lit les accents, un BOM et des fins de ligne Windows', async () => {
    await putChapter('01-a')
    await putLesson('01-a/01-b', {
      'meta.yaml':
        '\uFEFF' + META.replace('La boucle for', 'Écrire « é à ç »').replace(/\n/g, '\r\n'),
      'lecon.md': 'Première ligne\r\nDeuxième ligne\r\n',
      'depart.py': 'print("é")\r\n'
    })
    const reader = createLessonReader(root)
    const result = await reader.get('01-a/01-b')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.lesson.title).toBe('Écrire « é à ç »')
      expect(result.lesson.text).toBe('Première ligne\nDeuxième ligne\n')
      expect(result.lesson.startCode).toBe('print("é")\n')
    }
  })

  it('ignore les fichiers et les dossiers cachés, avertit pour un nom de dossier incorrect', async () => {
    await putChapter('01-a')
    await putLesson('01-a/01-b')
    await put('README.md', 'Bonjour')
    await put('.git/config', '')
    await put('_brouillon/x.txt', '')
    await put('Mon Chapitre/chapitre.yaml', 'titre: X')
    await put('01-a/Leçon 2/meta.yaml', '')
    const catalog = await createLessonReader(root).list()
    expect(catalog.chapters).toHaveLength(1)
    expect(catalog.problems.map((p) => [p.level, p.where])).toEqual([
      ['avertissement', 'Mon Chapitre'],
      ['avertissement', '01-a/Leçon 2']
    ])
  })

  it('écarte un chapitre dont chapitre.yaml est mal formé, sans gêner les autres', async () => {
    await put('01-casse/chapitre.yaml', 'titre: [a, b\n')
    await putLesson('01-casse/01-x')
    await putChapter('02-bon')
    await putLesson('02-bon/01-y')
    const catalog = await createLessonReader(root).list()
    expect(catalog.chapters.map((c) => c.id)).toEqual(['02-bon'])
    expect(catalog.problems).toHaveLength(1)
    expect(catalog.problems[0]).toMatchObject({ level: 'erreur', where: '01-casse/chapitre.yaml' })
    expect(catalog.problems[0].message).toContain('YAML valide')
  })

  it('écarte seulement la leçon mal formée', async () => {
    await putChapter('01-a')
    await putLesson('01-a/01-bonne')
    await putLesson('01-a/02-sans-depart', { 'depart.py': null })
    const catalog = await createLessonReader(root).list()
    expect(catalog.chapters[0].lessons.map((l) => l.id)).toEqual(['01-a/01-bonne'])
    expect(catalog.problems).toEqual([
      { level: 'erreur', where: '01-a/02-sans-depart/depart.py', message: 'Fichier manquant.' }
    ])
  })

  it('n’affiche pas un chapitre dont toutes les leçons sont écartées', async () => {
    await putChapter('01-a')
    await putLesson('01-a/01-x', { 'lecon.md': '   \n' })
    const catalog = await createLessonReader(root).list()
    expect(catalog.chapters).toEqual([])
    expect(catalog.problems).toEqual([
      { level: 'erreur', where: '01-a/01-x/lecon.md', message: 'Le fichier est vide.' }
    ])
  })
})

describe('createLessonReader : validation d’une leçon', () => {
  async function problemsOf(overrides: Record<string, string | Buffer | null>): Promise<string[]> {
    await putChapter('01-a')
    await putLesson('01-a/01-x', overrides)
    const catalog = await createLessonReader(root).list()
    expect(catalog.chapters).toEqual([])
    return catalog.problems.map((p) => `${p.where.replace('01-a/01-x/', '')}: ${p.message}`)
  }

  it('signale un fichier manquant, un par un', async () => {
    const problems = await problemsOf({ 'tests.py': null, 'indices.md': null, 'solution.py': null })
    expect(problems).toEqual([
      'tests.py: Fichier manquant.',
      'solution.py: Fichier manquant.',
      'indices.md: Fichier manquant.'
    ])
  })

  it('signale un critère dont le test n’existe pas dans tests.py', async () => {
    const problems = await problemsOf({ 'tests.py': 'def test_affichage():\n    pass\n' })
    expect(problems).toEqual([
      'meta.yaml: Le critère « Utilise une boucle for » attend le test « test_utilise_for », absent de tests.py.'
    ])
  })

  it('signale un meta.yaml invalide avec tous ses problèmes', async () => {
    const problems = await problemsOf({ 'meta.yaml': 'duree_minutes: abc\n' })
    expect(problems).toHaveLength(3)
    expect(problems.join('\n')).toContain('« titre »')
    expect(problems.join('\n')).toContain('« duree_minutes »')
    expect(problems.join('\n')).toContain('« criteres »')
  })

  it('signale des indices mal formés', async () => {
    const problems = await problemsOf({ 'indices.md': '# Indice 1\nUn seul.\n' })
    expect(problems).toEqual([expect.stringContaining('indices.md: Il faut exactement 3 sections')])
  })

  it('refuse un fichier qui n’est pas en UTF-8', async () => {
    const problems = await problemsOf({ 'depart.py': Buffer.from([0x70, 0xe9, 0x74]) })
    expect(problems).toEqual(['depart.py: Ce fichier n’est pas en UTF-8. Enregistre-le en UTF-8.'])
  })

  it('refuse un fichier trop volumineux', async () => {
    const problems = await problemsOf({ 'lecon.md': 'a'.repeat(MAX_FILE_LENGTH + 1) })
    expect(problems).toEqual(['lecon.md: Fichier trop volumineux (1 Mo au plus).'])
  })

  it('refuse un dossier à la place d’un fichier', async () => {
    const problems = await problemsOf({ 'solution.py': null })
    expect(problems).toEqual(['solution.py: Fichier manquant.'])
    await mkdir(join(root, '01-a', '01-x', 'solution.py'))
    const catalog = await createLessonReader(root).list()
    expect(catalog.problems[0].message).toBe('Ce devrait être un fichier, pas un dossier.')
  })

  it('avertit (sans écarter la leçon) quand une leçon liée n’existe pas', async () => {
    await putChapter('01-a')
    await putChapter('02-b')
    await putLesson('01-a/01-x', {
      'meta.yaml':
        META +
        'lecons_liees_erreurs:\n  SyntaxError: 02-b/01-existe\n  NameError: 02-b/09-absente\n'
    })
    await putLesson('02-b/01-existe')
    const catalog = await createLessonReader(root).list()
    expect(catalog.chapters.map((c) => c.id)).toEqual(['01-a', '02-b'])
    expect(catalog.problems).toHaveLength(1)
    expect(catalog.problems[0]).toMatchObject({
      level: 'avertissement',
      where: '01-a/01-x/meta.yaml'
    })
    expect(catalog.problems[0].message).toContain('02-b/09-absente')
  })
})

describe('createLessonReader : get', () => {
  it('renvoie le contenu complet, sans solution, tests ni texte des indices', async () => {
    await putChapter('03-boucles', 'Les boucles')
    await putLesson('03-boucles/02-boucle-for', { 'meta.yaml': META + 'debloque: [pas-a-pas]\n' })
    const result = await createLessonReader(root).get('03-boucles/02-boucle-for')
    expect(result).toEqual({
      ok: true,
      lesson: {
        id: '03-boucles/02-boucle-for',
        chapterId: '03-boucles',
        chapterTitle: 'Les boucles',
        title: 'La boucle for',
        durationMinutes: 10,
        text: '# La boucle for\n\nAffiche les nombres de 1 à 5.\n',
        startCode: '# Écris ton code ici\n',
        criteria: [{ text: 'Utilise une boucle for' }, { text: 'Affiche 1, 2, 3' }],
        hintCount: 3,
        stages: null,
        folder: null
      }
    })
    const serialized = JSON.stringify(result)
    expect(serialized).not.toContain('range(1, 6)') // solution.py
    expect(serialized).not.toContain('Exemple.') // texte des indices
    expect(serialized).not.toContain('test_affichage') // tests.py
  })

  it('refuse tout identifiant qui n’a pas la forme d’une leçon, y compris les tentatives de chemin', async () => {
    await putChapter('01-a')
    await putLesson('01-a/01-x')
    await put('../secret.txt', 'secret')
    const reader = createLessonReader(root)
    const attempts = [
      '',
      '01-a',
      '..',
      '../secret.txt',
      '01-a/../../secret.txt',
      '01-a/01-x/solution.py',
      '/etc/passwd',
      'C:\\Windows',
      '01-a\\01-x',
      '01-a/01-x/',
      '01-a/01-x\u0000',
      42 as unknown as string
    ]
    for (const attempt of attempts) {
      const result = await reader.get(attempt)
      expect(result, JSON.stringify(attempt)).toEqual({ ok: false, message: 'Leçon introuvable.' })
    }
  })

  it('dit « introuvable » pour un identifiant bien formé mais inconnu', async () => {
    await putChapter('01-a')
    await putLesson('01-a/01-x')
    expect(await createLessonReader(root).get('01-a/09-absente')).toEqual({
      ok: false,
      message: 'Leçon introuvable.'
    })
  })

  it('explique pourquoi une leçon est indisponible', async () => {
    await putChapter('01-a')
    await putLesson('01-a/01-x', { 'tests.py': 'def test_affichage(): pass\n' })
    const result = await createLessonReader(root).get('01-a/01-x')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.message).toContain('Cette leçon contient des erreurs')
  })

  it('voit les modifications faites sur le disque sans redémarrage', async () => {
    await putChapter('01-a')
    await putLesson('01-a/01-x')
    const reader = createLessonReader(root)
    expect((await reader.list()).chapters[0].lessons[0].title).toBe('La boucle for')
    await put('01-a/01-x/meta.yaml', META.replace('La boucle for', 'Autre titre'))
    expect((await reader.list()).chapters[0].lessons[0].title).toBe('Autre titre')
  })
})

describe('createLessonReader : dossier et fichiers fournis', () => {
  const ID = '14-fichiers/01-lire'
  const FOLDER_META = META + 'dossier: true\n'

  it('donne les noms à l’interface, et les chemins seulement au processus principal', async () => {
    await putChapter('14-fichiers')
    await putLesson(ID, {
      'meta.yaml': FOLDER_META,
      'fichiers/notes.txt': 'b',
      'fichiers/courses.txt': 'a'
    })
    const reader = createLessonReader(root)
    const lesson = await reader.get(ID)
    expect(lesson.ok && lesson.lesson.folder).toEqual({ files: ['courses.txt', 'notes.txt'] })
    expect(JSON.stringify(lesson)).not.toContain(JSON.stringify(root).slice(1, -1))
    const expected = ['courses.txt', 'notes.txt'].map((name) => ({
      name,
      path: join(root, '14-fichiers', '01-lire', 'fichiers', name)
    }))
    expect(await reader.getFolder(ID)).toEqual({ ok: true, files: expected })
    expect(await reader.getVerification(ID)).toMatchObject({ ok: true, files: expected })
  })

  it('accepte un dossier sans fichier fourni, et une leçon sans dossier', async () => {
    await putChapter('14-fichiers')
    await putLesson(ID, { 'meta.yaml': FOLDER_META })
    await putLesson('14-fichiers/02-sans')
    const reader = createLessonReader(root)
    expect(await reader.getFolder(ID)).toEqual({ ok: true, files: [] })
    expect(await reader.getFolder('14-fichiers/02-sans')).toEqual({ ok: true, files: null })
    expect((await reader.getFolder('../secret')).ok).toBe(false)
  })

  it.each([
    ['fichiers sans « dossier: true »', META, 'fichiers/a.txt', 'dossier: true'],
    ['« dossier » qui n’est pas vrai ou faux', META + 'dossier: oui\n', null, '« dossier »'],
    ['nom avec un accent', FOLDER_META, 'fichiers/été.txt', 'simple fichier'],
    ['nom sans extension', FOLDER_META, 'fichiers/notes', 'simple fichier'],
    ['sous-dossier', FOLDER_META, 'fichiers/sous/a.txt', 'simple fichier']
  ])('écarte et signale : %s', async (_nom, meta, file, message) => {
    await putChapter('14-fichiers')
    await putLesson(ID, { 'meta.yaml': meta, ...(file !== null ? { [file]: 'x' } : {}) })
    const catalog = await createLessonReader(root).list()
    expect(catalog.chapters).toEqual([])
    expect(catalog.problems.map((p) => p.message).join('\n')).toContain(message)
  })
})

describe('createLessonReader : indices et solution', () => {
  const ID = '03-boucles/02-boucle-for'

  it('donne chaque indice, dans l’ordre, sur demande', async () => {
    await putChapter('03-boucles')
    await putLesson(ID)
    const reader = createLessonReader(root)
    expect(await reader.getHint(ID, 1)).toEqual({ ok: true, number: 1, text: 'Piste.' })
    expect(await reader.getHint(ID, 2)).toEqual({ ok: true, number: 2, text: 'Notion.' })
    expect(await reader.getHint(ID, 3)).toEqual({ ok: true, number: 3, text: 'Exemple.' })
  })

  it('garde le Markdown d’un indice (bloc de code compris)', async () => {
    await putChapter('03-boucles')
    await putLesson(ID, {
      'indices.md':
        '# Indice 1\nA.\n\n# Indice 2\nB.\n\n# Indice 3\nVoici :\n\n```python\nprint(1)\n```\n'
    })
    const hint = await createLessonReader(root).getHint(ID, 3)
    expect(hint).toEqual({ ok: true, number: 3, text: 'Voici :\n\n```python\nprint(1)\n```' })
  })

  it('refuse un numéro d’indice qui n’existe pas', async () => {
    await putChapter('03-boucles')
    await putLesson(ID)
    const reader = createLessonReader(root)
    for (const bad of [0, 4, -1, 1.5, NaN, Infinity]) {
      expect((await reader.getHint(ID, bad)).ok, String(bad)).toBe(false)
    }
  })

  it('donne la solution', async () => {
    await putChapter('03-boucles')
    await putLesson(ID)
    expect(await createLessonReader(root).getSolution(ID)).toEqual({
      ok: true,
      code: 'for i in range(1, 6):\n    print(i)\n'
    })
  })

  it('ni la leçon, ni sa liste ne contiennent le texte d’un indice ni la solution', async () => {
    await putChapter('03-boucles')
    await putLesson(ID, {
      'indices.md': '# Indice 1\nSECRET-1\n\n# Indice 2\nSECRET-2\n\n# Indice 3\nSECRET-3\n',
      'solution.py': 'print("SECRET-SOLUTION")\n'
    })
    const reader = createLessonReader(root)
    const sent = JSON.stringify([await reader.list(), await reader.get(ID)])
    expect(sent).not.toContain('SECRET')
  })

  it('refuse un identifiant mal formé (tentative de chemin) ou inconnu, sans lire de fichier', async () => {
    await putChapter('03-boucles')
    await putLesson(ID)
    await put('secret.txt', 'SECRET')
    const reader = createLessonReader(root)
    for (const bad of [
      '../secret.txt',
      '03-boucles/../secret.txt',
      '..\\secret.txt',
      '/etc/passwd',
      ''
    ]) {
      expect((await reader.getHint(bad, 1)).ok, bad).toBe(false)
      expect((await reader.getSolution(bad)).ok, bad).toBe(false)
    }
    expect((await reader.getHint('03-boucles/09-inconnue', 1)).ok).toBe(false)
    expect((await reader.getSolution('03-boucles/09-inconnue')).ok).toBe(false)
  })

  it('refuse les indices et la solution d’une leçon écartée (indices mal formés)', async () => {
    await putChapter('03-boucles')
    await putLesson(ID, { 'indices.md': '# Indice 1\nSeulement un.\n' })
    const reader = createLessonReader(root)
    expect((await reader.getHint(ID, 1)).ok).toBe(false)
    expect((await reader.getSolution(ID)).ok).toBe(false)
  })

  it('voit les modifications faites sur le disque sans redémarrage', async () => {
    await putChapter('03-boucles')
    await putLesson(ID)
    const reader = createLessonReader(root)
    expect((await reader.getHint(ID, 1)).ok && 'Piste.').toBe('Piste.')
    await put(
      `${ID}/indices.md`,
      '# Indice 1\nNouvelle piste.\n\n# Indice 2\nB.\n\n# Indice 3\nC.\n'
    )
    expect(await reader.getHint(ID, 1)).toEqual({ ok: true, number: 1, text: 'Nouvelle piste.' })
  })
})

describe('createLessonReader : erreurs.yaml', () => {
  const GUIDE = 'NameError:\n  titre: Nom inconnu\n  explication: Python ne connaît pas ce nom.\n'

  it('lit les explications d’erreurs', async () => {
    await putChapter('01-a')
    await putLesson('01-a/01-x')
    await put('erreurs.yaml', GUIDE)
    const reader = createLessonReader(root)
    expect((await reader.getErrorGuide()).get('NameError')?.title).toBe('Nom inconnu')
    expect((await reader.list()).problems).toEqual([])
  })

  it('le fichier est facultatif : absent, aucune explication et aucun problème', async () => {
    await putChapter('01-a')
    await putLesson('01-a/01-x')
    const reader = createLessonReader(root)
    expect((await reader.getErrorGuide()).size).toBe(0)
    expect((await reader.list()).problems).toEqual([])
  })

  it('même sans leçon ni chapitre, les explications restent lisibles', async () => {
    await put('erreurs.yaml', GUIDE)
    expect((await createLessonReader(root).getErrorGuide()).size).toBe(1)
  })

  it('signale les entrées mal formées dans les problèmes, et garde les bonnes', async () => {
    await putChapter('01-a')
    await putLesson('01-a/01-x')
    await put('erreurs.yaml', `${GUIDE}Cassee:\n  titre: T\n`)
    const reader = createLessonReader(root)
    expect((await reader.getErrorGuide()).has('NameError')).toBe(true)
    const { problems } = await reader.list()
    expect(problems).toHaveLength(1)
    expect(problems[0]).toMatchObject({ level: 'erreur', where: 'erreurs.yaml' })
    expect(problems[0].message).toContain('« Cassee »')
  })

  it('signale un YAML invalide, sans explication', async () => {
    await putChapter('01-a')
    await putLesson('01-a/01-x')
    await put('erreurs.yaml', 'NameError: [\n')
    const reader = createLessonReader(root)
    expect((await reader.getErrorGuide()).size).toBe(0)
    const { problems } = await reader.list()
    expect(problems[0]).toMatchObject({ level: 'erreur', where: 'erreurs.yaml' })
  })

  it('signale par un avertissement une leçon de rappel qui n’existe pas', async () => {
    await putChapter('01-a')
    await putLesson('01-a/01-x')
    await put(
      'erreurs.yaml',
      `${GUIDE}  lecon: 01-a/09-absente\nTypeError:\n  titre: T\n  explication: E\n  lecon: 01-a/01-x\n`
    )
    const { problems } = await createLessonReader(root).list()
    expect(problems).toHaveLength(1)
    expect(problems[0]).toMatchObject({ level: 'avertissement', where: 'erreurs.yaml' })
    expect(problems[0].message).toContain('01-a/09-absente')
  })

  it('refuse un fichier trop gros ou qui n’est pas en UTF-8', async () => {
    await putChapter('01-a')
    await putLesson('01-a/01-x')
    await put('erreurs.yaml', Buffer.from([0x4e, 0x3a, 0xe9, 0xff]))
    const reader = createLessonReader(root)
    expect((await reader.getErrorGuide()).size).toBe(0)
    expect((await reader.list()).problems[0].message).toContain('UTF-8')
  })

  it('voit les modifications faites sur le disque sans redémarrage', async () => {
    const reader = createLessonReader(root)
    await put('erreurs.yaml', GUIDE)
    expect((await reader.getErrorGuide()).get('NameError')?.title).toBe('Nom inconnu')
    await put('erreurs.yaml', GUIDE.replace('Nom inconnu', 'Autre'))
    expect((await reader.getErrorGuide()).get('NameError')?.title).toBe('Autre')
  })
})

describe('createLessonReader : leçons proposées après une erreur', () => {
  async function twoLessons(): Promise<void> {
    await putChapter('01-a')
    await putLesson('01-a/01-x')
    await putLesson('01-a/02-y', {
      'meta.yaml': `${META}lecons_liees_erreurs:\n  SyntaxError: 01-a/01-x\n  NameError: 01-a/09-absente\n`
    })
  }

  it('donne les titres des leçons utilisables et les liens de la leçon ouverte', async () => {
    await twoLessons()
    const lessons = await createLessonReader(root).getErrorLessons('01-a/02-y')
    expect(lessons.currentId).toBe('01-a/02-y')
    expect(lessons.linked).toEqual({ SyntaxError: '01-a/01-x', NameError: '01-a/09-absente' })
    expect([...lessons.titles.keys()]).toEqual(['01-a/01-x', '01-a/02-y'])
    expect(lessons.titles.get('01-a/01-x')).toBe('La boucle for')
  })

  it('sans leçon ouverte, ou avec une leçon inconnue ou mal écrite : aucun lien propre à une leçon', async () => {
    await twoLessons()
    const reader = createLessonReader(root)
    for (const id of [null, '01-a/05-inconnue', '../../etc', '']) {
      const lessons = await reader.getErrorLessons(id)
      expect(lessons.linked, String(id)).toEqual({})
      expect(lessons.currentId, String(id)).toBeNull()
      expect(lessons.titles.size).toBe(2)
    }
  })

  it('une leçon écartée (mal formée) n’est pas proposée', async () => {
    await twoLessons()
    await put('01-a/02-y/tests.py', 'def autre(): pass\n')
    const lessons = await createLessonReader(root).getErrorLessons(null)
    expect([...lessons.titles.keys()]).toEqual(['01-a/01-x'])
  })
})
