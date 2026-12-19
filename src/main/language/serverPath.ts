/**
 * Dans l'application installée, les fichiers sont dans une archive (`app.asar`) que Node ne sait
 * pas exécuter comme programme : Pyright est donc placé à côté, dans `app.asar.unpacked`
 * (voir `asarUnpack` dans electron-builder.yml).
 */
export function toUnpackedPath(path: string): string {
  return path.replace(/([\\/])app\.asar([\\/])/, '$1app.asar.unpacked$2')
}
