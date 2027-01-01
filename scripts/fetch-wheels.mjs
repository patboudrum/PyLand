// Prépare ce que PyLand embarque pour fonctionner sans internet chez l'élève :
// - `wheels/` : fichiers d'installation (« wheels ») de pytest et de debugpy, installés plus tard
//   dans l'environnement de PyLand (voir src/main/python/pytestEnv.ts) ;
// - `bibliotheques/` : bibliothèques prêtes à l'emploi pour les programmes de l'élève
//   (CustomTkinter, voir src/main/python/libraries.ts).
// Nécessite un Python avec pip et une connexion internet, sur la machine de développement seulement.
// Un dossier déjà complet n'est pas refait, sauf avec `-- --force`.
/* eslint-disable @typescript-eslint/explicit-function-return-type -- script JavaScript, sans types */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Versions embarquées. Pour en changer : modifier ici, puis `npm run fetch:wheels`.
const PYTEST_VERSION = '9.2.0'
const DEBUGPY_VERSION = '1.8.23'
// CustomTkinter et ce dont il a besoin : uniquement du Python pur, valable pour tous les systèmes.
const LIBRARIES = { customtkinter: '6.0.0', darkdetect: '0.8.0', packaging: '26.4' }
// colorama n'est exigé que par Windows : on le télécharge toujours, pour qu'un build fait sur
// Linux ou macOS reste installable sous Windows (ces fichiers sont indépendants du système).
const REQUIREMENTS = [`pytest==${PYTEST_VERSION}`, 'colorama']

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const wheelsDir = join(root, 'wheels')
const librariesDir = join(root, 'bibliotheques')
const force = process.argv.includes('--force')

const list = (dir) => (existsSync(dir) ? readdirSync(dir) : [])

function pip(python, command, ...options) {
  return (
    spawnSync(
      python[0],
      [
        ...python.slice(1),
        '-m',
        'pip',
        command,
        '--only-binary=:all:',
        '--disable-pip-version-check',
        ...options
      ],
      { stdio: 'inherit' }
    ).status === 0
  )
}

const jobs = [
  {
    dir: wheelsDir,
    label: `wheels/ (pytest ${PYTEST_VERSION}, debugpy ${DEBUGPY_VERSION})`,
    isComplete: () =>
      [`pytest-${PYTEST_VERSION}-`, `debugpy-${DEBUGPY_VERSION}-`].every((prefix) =>
        list(wheelsDir).some((name) => name.startsWith(prefix) && name.endsWith('.whl'))
      ),
    // debugpy existe aussi compilé pour chaque système et version de Python : on prend la variante
    // indépendante (`--platform any`), la seule qui convienne à tous les élèves.
    fetch: (python) =>
      pip(python, 'download', '-d', wheelsDir, ...REQUIREMENTS) &&
      pip(
        python,
        'download',
        '-d',
        wheelsDir,
        '--no-deps',
        '--platform',
        'any',
        `debugpy==${DEBUGPY_VERSION}`
      )
  },
  {
    dir: librariesDir,
    label: `bibliotheques/ (CustomTkinter ${LIBRARIES.customtkinter})`,
    // Le dossier `.dist-info` contient aussi la licence de chaque bibliothèque : à garder.
    isComplete: () =>
      Object.entries(LIBRARIES).every(([name, version]) =>
        list(librariesDir).includes(`${name}-${version}.dist-info`)
      ),
    fetch: (python) =>
      pip(
        python,
        'install',
        '--no-deps',
        '--no-compile',
        '--target',
        librariesDir,
        ...Object.entries(LIBRARIES).map(([name, version]) => `${name}==${version}`)
      )
  }
]

const pythons =
  process.platform === 'win32' ? [['py', '-3'], ['python'], ['python3']] : [['python3'], ['python']]

for (const { dir, label, isComplete, fetch } of jobs) {
  if (!force && isComplete()) {
    console.log(`Déjà complet : ${label}.`)
    continue
  }
  const done = pythons.some((python) => {
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    return fetch(python) && isComplete()
  })
  if (!done) {
    rmSync(dir, { recursive: true, force: true })
    console.error(
      `Impossible de préparer ${label} : il faut Python avec pip et une connexion internet.`
    )
    process.exit(1)
  }
  console.log(`Prêt : ${label}.`)
}
