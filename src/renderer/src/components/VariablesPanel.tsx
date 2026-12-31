import type { StepState } from '../../../shared/stepDisplay'
import { variableSections, type VariableSection } from '../../../shared/stepVariables'

function Section({ title, rows }: VariableSection): React.JSX.Element {
  return (
    <section>
      <h3>{title}</h3>
      {rows === null && <p className="variables-empty">Les variables n’ont pas pu être lues.</p>}
      {rows?.length === 0 && <p className="variables-empty">Aucune variable pour l’instant.</p>}
      {rows !== null && rows.length > 0 && (
        <dl>
          {rows.map((row) => (
            <div
              key={row.name}
              className={row.changed ? 'variable variable-changed' : 'variable'}
              title={row.changed ? `${row.typeLabel}, vient de changer` : row.typeLabel}
            >
              <dt>{row.name}</dt>
              <dd>{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}

/** Panneau Variables : visible seulement pendant le pas à pas, à droite du code. */
function VariablesPanel({ step }: { step: StepState }): React.JSX.Element {
  return (
    <aside className="variables-panel" aria-label="Variables">
      <h2>Variables</h2>
      {step.pause ? (
        variableSections(step.pause, step.previous).map((section, i) => (
          <Section key={i} {...section} />
        ))
      ) : (
        <p className="variables-empty">Elles s’affichent quand le programme est en pause.</p>
      )}
    </aside>
  )
}

export default VariablesPanel
