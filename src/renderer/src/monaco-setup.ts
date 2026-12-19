// Configure Monaco pour qu'il soit chargé depuis les fichiers locaux de
// l'application (et non depuis un CDN) : PyLand doit fonctionner hors ligne.
// On n'importe que le cœur de l'éditeur, ses fonctionnalités et le langage Python.
import * as monaco from 'monaco-editor/editor/editor.api.js'
import './monaco-features'
import 'monaco-editor/languages/definitions/python/register.js'
import { loader } from '@monaco-editor/react'
import { registerPythonLanguage } from './python-language'
import editorWorker from 'monaco-editor/editor/editor.worker.js?worker'

self.MonacoEnvironment = {
  // Python n'a pas besoin de worker de langage dédié : le worker de base suffit.
  getWorker: () => new editorWorker()
}

loader.config({ monaco })
registerPythonLanguage()
