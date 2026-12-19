// Télécharge les fichiers d'installation (« wheels ») de pytest dans `wheels/`.
// PyLand les embarque pour installer pytest sans internet chez l'élève (voir src/main/python/pytestEnv.ts).
// Nécessite un Python avec pip et une connexion internet, sur la machine de développement seulement.
// Si le dossier est déjà complet, le script ne fait rien.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// Version de pytest embarquée. Pour la changer : modifier ici, puis `npm run fetch:wheels -- --force`.
const PYTEST_VERSION = '9.2.0'
// colorama n'est exigé que par Windows : on le télécharge toujours, pour qu'un build fait sur
// Linux ou macOS reste installable sous Windows (ces fichiers sont indépendants du système).
const REQUIREMENTS = [`pytest==${PYTEST_VERSION}`, 'colorama']

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const wheelsDir = join(root, 'wheels')
const force = process.argv.includes('--force')

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type -- script JavaScript, sans types
function listWheels() {
  return existsSync(wheelsDir) ? readdirSync(wheelsDir).filter((n) => n.endsWith('.whl')) : []
}

if (!force && listWheels().some((n) => n.startsWith(`pytest-${PYTEST_VERSION}-`))) {
  console.log(`wheels/ est déjà complet (pytest ${PYTEST_VERSION}).`)
  process.exit(0)
}

const candidates =
  process.platform === 'win32' ? ['py', 'python', 'python3'] : ['python3', 'python']
let done = false
for (const command of candidates) {
  const args = command === 'py' ? ['-3'] : []
  if (existsSync(wheelsDir)) rmSync(wheelsDir, { recursive: true, force: true })
  mkdirSync(wheelsDir, { recursive: true })
  const result = spawnSync(
    command,
    [
      ...args,
      '-m',
      'pip',
      'download',
      '--only-binary=:all:',
      '--disable-pip-version-check',
      '-d',
      wheelsDir,
      ...REQUIREMENTS
    ],
    { stdio: 'inherit' }
  )
  if (result.status === 0) {
    done = true
    break
  }
}

if (!done) {
  rmSync(wheelsDir, { recursive: true, force: true })
  console.error(
    'Impossible de télécharger pytest : il faut Python avec pip et une connexion internet.'
  )
  process.exit(1)
}
console.log(`wheels/ prêt : ${listWheels().join(', ')}`)
