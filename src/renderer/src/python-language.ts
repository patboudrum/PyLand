// Branche l'aide à la saisie de Pyright (via le processus principal) sur l'éditeur Monaco :
// suggestions, type et explication des suggestions, infobulle au survol, aide à la signature.
import * as monaco from 'monaco-editor/editor/editor.api.js'
import {
  toMonacoDetail,
  toMonacoHover,
  toMonacoSignatureHelp,
  toMonacoSuggestion,
  type MonacoKinds,
  type MonacoSuggestion
} from './languageBridge'

/** Texte et position du curseur : ce que Pyright doit connaître pour répondre. */
function queryAt(
  model: monaco.editor.ITextModel,
  position: monaco.Position
): { text: string; line: number; column: number } {
  return { text: model.getValue(), line: position.lineNumber - 1, column: position.column - 1 }
}

export function registerPythonLanguage(): void {
  const kinds = monaco.languages.CompletionItemKind as unknown as MonacoKinds

  monaco.languages.registerCompletionItemProvider('python', {
    triggerCharacters: ['.'],

    async provideCompletionItems(model, position, _context, token) {
      let suggestions
      try {
        suggestions = await window.api.complete(queryAt(model, position))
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
    },

    // Le type et l'explication ne sont demandés que pour la suggestion sélectionnée dans la liste.
    // Monaco nous rend l'objet d'origine : on y a gardé le numéro de la suggestion.
    async resolveCompletionItem(item) {
      const id = (item as unknown as Partial<MonacoSuggestion>).pylandId
      if (id === undefined) return item
      try {
        const detail = await window.api.resolveCompletion(id)
        return detail ? { ...item, ...toMonacoDetail(detail) } : item
      } catch {
        return item
      }
    }
  })

  monaco.languages.registerHoverProvider('python', {
    async provideHover(model, position) {
      try {
        const info = await window.api.hover(queryAt(model, position))
        return info ? toMonacoHover(info) : null
      } catch {
        return null
      }
    }
  })

  monaco.languages.registerSignatureHelpProvider('python', {
    signatureHelpTriggerCharacters: ['(', ','],
    signatureHelpRetriggerCharacters: [')'],

    async provideSignatureHelp(model, position) {
      try {
        const help = await window.api.signatureHelp(queryAt(model, position))
        if (!help) return null
        return { value: toMonacoSignatureHelp(help), dispose: () => undefined }
      } catch {
        return null
      }
    }
  })
}
