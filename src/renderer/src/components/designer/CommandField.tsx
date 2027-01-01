import { useId, useState } from 'react'
import type { Design, DesignElement } from '../../../../shared/designer/design'
import {
  commandProblem,
  newFunctionProblem,
  suggestFunctionName,
  usableFunctions
} from '../../../../shared/designer/studentFunctions'
import type { Designer } from '../../hooks/useDesigner'
import { ChoiceField } from './PropertyFields'

/** La fonction qui réagit à l'élément : aucune, une fonction déjà écrite, ou une nouvelle. */
function CommandField({
  designer,
  design,
  element,
  label,
  onChange
}: {
  designer: Designer
  design: Design
  element: DesignElement
  label: string
  onChange: (name: string | undefined) => void
}): React.JSX.Element {
  const id = useId()
  const { code } = designer
  const { kind, name } = element
  const command =
    typeof element.settings.command === 'string' ? element.settings.command : undefined
  // Nom de la fonction en cours de création, ou null.
  const [draft, setDraft] = useState<string | null>(null)

  const functions = usableFunctions(code)
  // Une fonction absente ou importée reste dans la liste : c'est ce que dit le programme.
  if (command !== undefined && !functions.includes(command)) functions.push(command)
  const warning = command === undefined ? null : commandProblem(code, kind, command)
  const problem = draft === null ? null : newFunctionProblem(code, design, draft.trim())
  const create = (): void => {
    if (draft === null || problem !== null) return
    setDraft(null)
    designer.createFunction(name, draft.trim())
  }

  return (
    <>
      <ChoiceField
        label={label}
        python="command"
        value={command ?? ''}
        choices={[['', 'Aucune'], ...functions.map((f) => [f, f] as const)]}
        onChange={(next) => onChange(next === '' ? undefined : next)}
      />
      {warning && (
        <p className="prop-warning" role="status">
          {warning}
        </p>
      )}
      {draft === null ? (
        <button
          type="button"
          className="prop-small prop-create"
          onClick={() =>
            setDraft(
              suggestFunctionName(code, design, {
                kind,
                name,
                ...(command !== undefined && { command })
              })
            )
          }
        >
          Créer une fonction
        </button>
      ) : (
        <form
          className="prop-new-function"
          onSubmit={(event) => {
            event.preventDefault()
            create()
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setDraft(null)
          }}
        >
          <label htmlFor={id} className="prop-label">
            Nom de la fonction
          </label>
          <input
            id={id}
            className="prop-input"
            type="text"
            autoFocus
            spellCheck={false}
            autoComplete="off"
            value={draft}
            aria-invalid={problem !== null}
            aria-describedby={problem === null ? undefined : `${id}-erreur`}
            onFocus={(event) => event.target.select()}
            onChange={(event) => setDraft(event.target.value)}
          />
          {problem && (
            <p id={`${id}-erreur`} className="prop-error" role="alert">
              {problem}
            </p>
          )}
          <div className="prop-actions">
            <button type="submit" className="prop-small" disabled={problem !== null}>
              Créer
            </button>
            <button type="button" className="prop-small" onClick={() => setDraft(null)}>
              Annuler
            </button>
          </div>
        </form>
      )}
    </>
  )
}

export default CommandField
