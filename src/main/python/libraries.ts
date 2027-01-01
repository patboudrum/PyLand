import { delimiter } from 'path'

/**
 * Bibliothèques livrées avec PyLand (CustomTkinter), dans un dossier prêt à l'emploi : rien n'est
 * installé chez l'élève. Python les trouve grâce à la variable `PYTHONPATH`, donnée à son seul
 * programme. Ce dossier passe avant les bibliothèques de l'élève : la version livrée l'emporte sur
 * la sienne, pour que les leçons se comportent partout de la même façon. Un dossier absent est
 * ignoré par Python : seul `import customtkinter` échoue alors.
 */
export function librariesEnv(
  librariesDir: string | undefined,
  env: NodeJS.ProcessEnv = process.env
): NodeJS.ProcessEnv {
  if (!librariesDir) return {}
  const existing = env['PYTHONPATH']
  return { PYTHONPATH: existing ? `${librariesDir}${delimiter}${existing}` : librariesDir }
}
