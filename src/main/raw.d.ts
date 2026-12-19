// Fichiers Python importés comme texte (`import source from './fichier.py?raw'`) : Vite les intègre au code compilé.
declare module '*.py?raw' {
  const source: string
  export default source
}
