// Branche l'autocomplétion de Pyright (via le processus principal) sur l'éditeur Monaco.
import * as monaco from 'monaco-editor/editor/editor.api.js'
import { toMonacoSuggestion, type MonacoKinds } from './languageBridge'

export function registerPythonLanguage(): void {
  const kinds = monaco.languages.CompletionItemKind as unknown as MonacoKinds

  monaco.languages.registerCompletionItemProvider('python', {
    triggerCharacters: ['.'],
    async provideCompletionItems(model, position, _context, token) {
      let suggestions
      try {
        suggestions = await window.api.complete({
          text: model.getValue(),
          line: position.lineNumber - 1,
          column: position.column - 1
        })
      } catch {
        return { suggestions: [] } // aide à la saisie indisponible : l'éditeur reste utilisable
      }
      if (token.isCancellationRequested) return { suggestions: [] }

      // Par défaut, la suggestion remplace le mot en cours de frappe.
      const word = model.getWordUntilPosition(position)
      const defaultRange = {
        startLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endLineNumber: position.lineNumber,
        endColumn: word.endColumn
      }
      return {
        suggestions: suggestions.map((suggestion) =>
          toMonacoSuggestion(suggestion, kinds, defaultRange)
        )
      }
    }
  })
}
