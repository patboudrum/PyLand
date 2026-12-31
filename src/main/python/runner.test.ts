import { mkdir, mkdtemp, readdir, realpath, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { detectPython } from './detector'
import { startRun, type PythonOk, type RunHandle } from './runner'
import type { OutputStream, RunExitEvent } from '../../shared/run'

// Ces tests lancent un vrai Python : ils sont ignorés si aucun Python compatible n'est installé.
const detection = await detectPython(process.platform)
const python = detection.status === 'ok' ? detection : null

interface Result {
  stdout: string
  stderr: string
  exit: Omit<RunExitEvent, 'runId'>
}

async function run(code: string, py: PythonOk): Promise<Result> {
  return new Promise((resolve, reject) => {
    let stdout = ''
    let stderr = ''
    startRun({
      python: py,
      code,
      baseDir,
      events: {
        onOutput: (stream: OutputStream, text: string) => {
          if (stream === 'stdout') stdout += text
          else stderr += text
        },
        onExit: (exit) => resolve({ stdout, stderr, exit })
      }
    }).catch(reject)
  })
}

let baseDir: string

/**
 * Lance du code et répond aux questions : dès qu'une sortie se termine par « ? »
 * (une invite d'`input()`), la réponse suivante est envoyée.
 */
async function runWithAnswers(code: string, answers: string[], py: PythonOk): Promise<Result> {
  return new Promise((resolve, reject) => {
    let stdout = ''
    let stderr = ''
    let next = 0
    let handle: RunHandle | undefined
    startRun({
      python: py,
      code,
      baseDir,
      events: {
        onOutput: (stream: OutputStream, text: string) => {
          if (stream === 'stderr') {
            stderr += text
            return
          }
          stdout += text
          if (text.endsWith('? ') && next < answers.length) {
            handle?.write(answers[next++] + '\n')
          }
        },
        onExit: (exit) => resolve({ stdout, stderr, exit })
      }
    })
      .then((h) => {
        handle = h
      })
      .catch(reject)
  })
}

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

beforeAll(async () => {
  baseDir = await mkdtemp(join(tmpdir(), 'pyland-test-'))
})

afterAll(async () => {
  await rm(baseDir, { recursive: true, force: true })
})

describe.skipIf(!python)('startRun (avec un vrai Python)', () => {
  it('renvoie la sortie standard et un code de sortie 0', async () => {
    const r = await run('print("Bonjour PyLand")', python!)
    expect(r.stdout.trim()).toBe('Bonjour PyLand')
    expect(r.stderr).toBe('')
    expect(r.exit.exitCode).toBe(0)
  })

  it('renvoie les erreurs sur le canal stderr avec un code de sortie 1', async () => {
    const r = await run('print(variable_inconnue)', python!)
    expect(r.exit.exitCode).toBe(1)
    expect(r.stderr).toContain('NameError')
    expect(r.stderr).toContain('variable_inconnue')
  })

  it('renvoie une SyntaxError pour du code mal écrit', async () => {
    const r = await run('print("oups"', python!)
    expect(r.exit.exitCode).toBe(1)
    expect(r.stderr).toContain('SyntaxError')
  })

  it('gère les caractères accentués et les emoji', async () => {
    const r = await run('print("Élève à Noël ✓ 🐍")', python!)
    expect(r.stdout.trim()).toBe('Élève à Noël ✓ 🐍')
  })

  it('affiche la sortie en direct, avant la fin du programme', async () => {
    // Sans dépendre de l'heure (un test chronométré échoue quand la machine est chargée) : le
    // programme affiche « un » puis attend une réponse. Si la sortie n'arrivait qu'à la fin, personne
    // ne répondrait jamais et le programme resterait bloqué (le test échouerait alors par délai).
    const received: string[] = []
    let exited = false
    let afterFirstOutput: boolean | null = null
    await new Promise<void>((resolve, reject) => {
      let handle: RunHandle | undefined
      let answerWanted = false
      const answer = (): void => {
        if (handle) handle.write('\n')
        else answerWanted = true // la sortie est arrivée avant que startRun ait rendu la main
      }
      startRun({
        python: python!,
        code: 'print("un")\ninput()\nprint("deux")',
        baseDir,
        events: {
          onOutput: (_stream, text) => {
            received.push(text)
            if (afterFirstOutput === null) {
              afterFirstOutput = exited
              answer()
            }
          },
          onExit: () => {
            exited = true
            resolve()
          }
        }
      })
        .then((h) => {
          handle = h
          if (answerWanted) h.write('\n')
        })
        .catch(reject)
    })
    expect(afterFirstOutput).toBe(false) // « un » est arrivé alors que le programme tournait encore
    expect(received.join('')).toContain('deux')
  })

  it('input() reçoit la réponse envoyée avec write()', async () => {
    const r = await runWithAnswers('nom = input("Nom ? ")\nprint("Salut " + nom)', ['Léa'], python!)
    expect(r.exit.exitCode).toBe(0)
    expect(r.stdout).toContain('Nom ? ')
    expect(r.stdout).toContain('Salut Léa')
  })

  it('gère plusieurs input() à la suite (accents compris)', async () => {
    const code = [
      'prenom = input("Prénom ? ")',
      'age = int(input("Âge ? "))',
      'ville = input("Ville ? ")',
      'print(f"{prenom}|{age + 1}|{ville}")'
    ].join('\n')
    const r = await runWithAnswers(code, ['Zoé', '12', 'Saint-Étienne'], python!)
    expect(r.exit.exitCode).toBe(0)
    expect(r.stdout).toContain('Zoé|13|Saint-Étienne')
  })

  it.each(['code', 'fichier'])(
    'workDir : lit et écrit ses fichiers dans ce dossier, qui reste en place (%s)',
    async (kind) => {
      const root = await mkdtemp(join(tmpdir(), 'pyland-test-dossier-'))
      const workDir = join(root, 'Leçons')
      const programDir = join(root, 'programme')
      await Promise.all([mkdir(workDir), mkdir(programDir)])
      await writeFile(join(workDir, 'notes.txt'), 'bonjour', 'utf8')
      const code = 'print(open("notes.txt").read())\nopen("suite.txt", "w").write("ok")\n'
      const filePath = join(programDir, 'essai.py')
      await writeFile(filePath, code, 'utf8')
      let stdout = ''
      await new Promise<void>((resolve, reject) => {
        startRun({
          python: python!,
          workDir,
          ...(kind === 'code' ? { code, baseDir } : { filePath }),
          events: { onOutput: (_stream, text) => (stdout += text), onExit: () => resolve() }
        }).catch(reject)
      })
      expect(stdout).toBe('bonjour\n')
      expect((await readdir(workDir)).sort()).toEqual(['notes.txt', 'suite.txt'])
      expect(await readdir(programDir)).toEqual(['essai.py'])
      await rm(root, { recursive: true, force: true })
    }
  )

  it('input() sans réponse ne se termine pas seul, mais on peut l’arrêter', async () => {
    const exit = await new Promise<Omit<RunExitEvent, 'runId'>>((resolve, reject) => {
      startRun({
        python: python!,
        code: 'input("Nom ? ")',
        baseDir,
        events: { onOutput: () => undefined, onExit: resolve }
      })
        .then((handle) => setTimeout(() => handle.kill(), 500))
        .catch(reject)
    })
    expect(exit.stopped).toBe(true)
  })

  it('write() renvoie false et ne plante pas après la fin du programme', async () => {
    let handle: RunHandle | undefined
    await new Promise<void>((resolve, reject) => {
      startRun({
        python: python!,
        code: 'print(1)',
        baseDir,
        events: { onOutput: () => undefined, onExit: () => resolve() }
      })
        .then((h) => {
          handle = h
        })
        .catch(reject)
    })
    expect(handle!.write('trop tard\n')).toBe(false)
  })

  it('exécute un programme sans erreur ni sortie', async () => {
    const r = await run('x = 1 + 1', python!)
    expect(r.stdout).toBe('')
    expect(r.exit.exitCode).toBe(0)
  })

  it('peut être interrompu avec kill() et le signale (stopped)', async () => {
    const exit = await new Promise<Omit<RunExitEvent, 'runId'>>((resolve, reject) => {
      startRun({
        python: python!,
        code: 'while True:\n    pass',
        baseDir,
        events: { onOutput: () => undefined, onExit: resolve }
      })
        .then((handle) => setTimeout(() => handle.kill(), 300))
        .catch(reject)
    })
    expect(exit.exitCode === 0).toBe(false)
    expect(exit.stopped).toBe(true)
  })

  it('ne marque pas « stopped » un programme qui se termine seul', async () => {
    const r = await run('print(1)', python!)
    expect(r.exit.stopped).toBeUndefined()
  })

  it('arrête aussi les sous-processus lancés par le programme', async () => {
    const code = [
      'import subprocess, sys, time',
      'enfant = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(60)"])',
      'print(enfant.pid, flush=True)',
      'time.sleep(60)'
    ].join('\n')

    let stdout = ''
    let childPid = 0
    const exit = await new Promise<Omit<RunExitEvent, 'runId'>>((resolve, reject) => {
      startRun({
        python: python!,
        code,
        baseDir,
        events: {
          onOutput: (_stream, text) => {
            stdout += text
            // Dès que le PID du sous-processus est connu, on arrête le programme.
            if (!childPid && stdout.includes('\n')) {
              childPid = Number(stdout.trim())
              handle?.kill()
            }
          },
          onExit: resolve
        }
      })
        .then((h) => {
          handle = h
        })
        .catch(reject)
      let handle: RunHandle | undefined
    })

    expect(exit.stopped).toBe(true)
    expect(childPid).toBeGreaterThan(0)
    // Le sous-processus doit avoir disparu (on lui laisse un court délai).
    let alive = true
    for (let i = 0; i < 20 && alive; i++) {
      alive = isAlive(childPid)
      if (alive) await new Promise((r) => setTimeout(r, 100))
    }
    if (alive) process.kill(childPid, 'SIGKILL') // nettoyage si le test échoue
    expect(alive).toBe(false)
  })

  it('supprime le dossier temporaire après l’exécution', async () => {
    await run('print(1)', python!)
    expect(await readdir(baseDir)).toEqual([])
  })

  it('normalise les fins de ligne : jamais de \\r dans la sortie ni dans les erreurs', async () => {
    const r = await run('print("un")\nprint("deux")\nprint(x)', python!)
    expect(r.stdout).toBe('un\ndeux\n')
    expect(r.stderr).toContain('NameError')
    expect(r.stdout + r.stderr).not.toContain('\r')
  })

  it('renvoie le code de sortie choisi par le programme', async () => {
    const r = await run('import sys\nsys.exit(3)', python!)
    expect(r.exit.exitCode).toBe(3)
    expect(r.exit.stopped).toBeUndefined()
  })

  it('gère les accents dans les messages d’erreur', async () => {
    const r = await run('raise ValueError("Échec à Noël ✓")', python!)
    expect(r.exit.exitCode).toBe(1)
    expect(r.stderr).toContain('ValueError: Échec à Noël ✓')
  })

  it('gère une sortie très volumineuse (200 000 lignes) sans rien perdre', async () => {
    const r = await run('for i in range(200000):\n    print(i)', python!)
    expect(r.exit.exitCode).toBe(0)
    const lines = r.stdout.split('\n')
    expect(lines).toHaveLength(200_001) // 200 000 lignes + le vide après le dernier \n
    expect(lines[0]).toBe('0')
    expect(lines[199_999]).toBe('199999')
  }, 30_000)

  it('arrête un programme qui affiche sans fin', async () => {
    let received = 0
    let handle: RunHandle | undefined
    const exit = await new Promise<Omit<RunExitEvent, 'runId'>>((resolve, reject) => {
      startRun({
        python: python!,
        code: 'while True:\n    print("x" * 100)',
        baseDir,
        events: {
          onOutput: (_stream, text) => {
            received += text.length
            if (received > 1_000_000) handle?.kill()
          },
          onExit: resolve
        }
      })
        .then((h) => {
          handle = h
        })
        .catch(reject)
    })
    expect(exit.stopped).toBe(true)
  }, 30_000)
})

// Une vraie fenêtre ne peut s'ouvrir que s'il y a un écran (pas sous Linux sans affichage).
const canOpenWindows =
  !!python && python.tkinter && (process.platform !== 'linux' || !!process.env['DISPLAY'])

describe.skipIf(!canOpenWindows)('fenêtres Tkinter (avec un vrai Python)', () => {
  const tkCode = [
    'import tkinter as tk',
    'racine = tk.Tk()',
    'racine.title("Test PyLand")',
    'racine.update()',
    'print("ouverte", racine.winfo_viewable(), flush=True)',
    'racine.mainloop()',
    'print("fermee", flush=True)'
  ].join('\n')

  /** Lance le programme Tkinter, attend « ouverte », puis exécute `then`. */
  async function runTk(
    then: (handle: RunHandle) => void
  ): Promise<{ stdout: string; exit: Omit<RunExitEvent, 'runId'> }> {
    let stdout = ''
    let handle: RunHandle | undefined
    let reacted = false
    return new Promise((resolve, reject) => {
      startRun({
        python: python!,
        code: tkCode,
        baseDir,
        events: {
          onOutput: (_stream, text) => {
            stdout += text
            if (!reacted && stdout.includes('ouverte') && handle) {
              reacted = true
              then(handle)
            }
          },
          onExit: (exit) => resolve({ stdout, exit })
        }
      })
        .then((h) => {
          handle = h
        })
        .catch(reject)
    })
  }

  it('ouvre une vraie fenêtre, et Arrêter la ferme (le programme s’interrompt)', async () => {
    const r = await runTk((h) => setTimeout(() => h.kill(), 500))
    expect(r.stdout).toContain('ouverte 1') // la fenêtre est affichée à l'écran
    expect(r.stdout).not.toContain('fermee') // mainloop() a été interrompu, pas terminé normalement
    expect(r.exit.stopped).toBe(true)
  }, 20_000)

  it('arrête le processus Python qui porte la fenêtre', async () => {
    let pid = 0
    const code = tkCode.replace(
      'print("ouverte"',
      'import os\nprint(os.getpid(), flush=True)\nprint("ouverte"'
    )
    let stdout = ''
    let handle: RunHandle | undefined
    await new Promise<void>((resolve, reject) => {
      startRun({
        python: python!,
        code,
        baseDir,
        events: {
          onOutput: (_s, text) => {
            stdout += text
            if (!pid && stdout.includes('ouverte') && handle) {
              pid = Number(stdout.split('\n')[0].trim())
              handle.kill()
            }
          },
          onExit: () => resolve()
        }
      })
        .then((h) => {
          handle = h
        })
        .catch(reject)
    })
    expect(pid).toBeGreaterThan(0)
    let alive = true
    for (let i = 0; i < 20 && alive; i++) {
      alive = isAlive(pid)
      if (alive) await new Promise((r) => setTimeout(r, 100))
    }
    if (alive) process.kill(pid, 'SIGKILL')
    expect(alive).toBe(false)
  }, 20_000)

  it('le programme se termine normalement quand la fenêtre est fermée', async () => {
    const code = tkCode.replace(
      'racine.mainloop()',
      'racine.after(300, racine.destroy)\nracine.mainloop()'
    )
    const r = await run(code, python!)
    expect(r.stdout).toContain('ouverte 1')
    expect(r.stdout).toContain('fermee')
    expect(r.exit.exitCode).toBe(0)
  }, 20_000)
})

describe('startRun (Python introuvable)', () => {
  it('signale l’erreur au lieu de planter', async () => {
    const fake: PythonOk = {
      status: 'ok',
      command: 'python',
      args: [],
      version: '3.13.0',
      executable: join(tmpdir(), 'ce-python-nexiste-pas.exe'),
      tkinter: true
    }
    const r = await run('print(1)', fake)
    expect(r.exit.error).toBeTruthy()
    expect(r.exit.exitCode).toBeNull()
  })
})

/** Lance un fichier existant à sa vraie place (comme Exécuter sur un document enregistré). */
async function runFile(filePath: string, py: PythonOk): Promise<Result> {
  return new Promise((resolve, reject) => {
    let stdout = ''
    let stderr = ''
    startRun({
      python: py,
      filePath,
      events: {
        onOutput: (stream: OutputStream, text: string) => {
          if (stream === 'stdout') stdout += text
          else stderr += text
        },
        onExit: (exit) => resolve({ stdout, stderr, exit })
      }
    }).catch(reject)
  })
}

describe.skipIf(!python)('startRun d’un fichier enregistré (avec un vrai Python)', () => {
  let dir: string

  beforeAll(async () => {
    // realpath : évite les écarts entre noms courts et longs de Windows (PATRIC~1).
    dir = await realpath(await mkdtemp(join(tmpdir(), 'pyland-files-run-')))
  })

  afterAll(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('lance le fichier dans son propre dossier (dossier courant et __file__)', async () => {
    const file = join(dir, 'ici.py')
    await writeFile(
      file,
      'import os\nprint(os.path.realpath(os.getcwd()))\nprint(os.path.realpath(__file__))\n'
    )
    const r = await runFile(file, python!)
    expect(r.exit.exitCode).toBe(0)
    const [cwd, script] = r.stdout.trim().split('\n')
    expect(cwd).toBe(dir)
    expect(script).toBe(file)
  })

  it('permet les import entre fichiers du même dossier', async () => {
    await writeFile(join(dir, 'outils.py'), 'def salue(nom):\n    return "Salut " + nom\n')
    const main = join(dir, 'principal.py')
    await writeFile(main, 'from outils import salue\nprint(salue("Léa"))\n')
    const r = await runFile(main, python!)
    expect(r.stderr).toBe('')
    expect(r.stdout.trim()).toBe('Salut Léa')
  })

  it('permet de lire un fichier voisin avec un chemin relatif', async () => {
    await writeFile(join(dir, 'notes.txt'), 'bonjour du fichier\n')
    const main = join(dir, 'lecture.py')
    await writeFile(main, 'print(open("notes.txt", encoding="utf-8").read().strip())\n')
    const r = await runFile(main, python!)
    expect(r.stdout.trim()).toBe('bonjour du fichier')
  })

  it('ne supprime pas le fichier et ne crée pas de __pycache__ dans le dossier', async () => {
    const main = join(dir, 'propre.py')
    await writeFile(join(dir, 'module_propre.py'), 'X = 1\n')
    await writeFile(main, 'import module_propre\nprint(module_propre.X)\n')
    await runFile(main, python!)
    const names = await readdir(dir)
    expect(names).toContain('propre.py')
    expect(names).not.toContain('__pycache__')
  })

  it('les erreurs indiquent le vrai fichier de l’élève', async () => {
    const main = join(dir, 'erreur.py')
    await writeFile(main, 'print(inconnue)\n')
    const r = await runFile(main, python!)
    expect(r.exit.exitCode).toBe(1)
    expect(r.stderr).toContain('erreur.py')
    expect(r.stderr).toContain('NameError')
  })

  it('le fichier reste arrêtable (Arrêter)', async () => {
    const main = join(dir, 'boucle.py')
    await writeFile(main, 'while True:\n    pass\n')
    const result = await new Promise<Omit<RunExitEvent, 'runId'>>((resolve, reject) => {
      startRun({
        python: python!,
        filePath: main,
        events: { onOutput: () => undefined, onExit: resolve }
      })
        .then((handle) => setTimeout(() => handle.kill(), 300))
        .catch(reject)
    })
    expect(result.stopped).toBe(true)
    expect(await readdir(dir)).toContain('boucle.py')
  })

  it('un programme sans nom reste lancé depuis un dossier temporaire supprimé ensuite', async () => {
    const r = await run('import os\nprint(os.getcwd())', python!)
    const cwd = r.stdout.trim()
    expect(cwd).toContain('pyland-test-')
    await expect(readdir(cwd)).rejects.toThrow()
  })
})
