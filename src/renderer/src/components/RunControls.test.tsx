import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { StepPhase } from '../../../shared/stepDisplay'
import RunControls from './RunControls'
import StepBar from './StepBar'

const noop = (): void => undefined
const controls = (running: boolean, canRun = true, showSteps = true): string =>
  renderToStaticMarkup(
    <RunControls
      running={running}
      canRun={canRun}
      showSteps={showSteps}
      onToggleRun={noop}
      onStartSteps={noop}
    />
  )
const bar = (phase: StepPhase): string =>
  renderToStaticMarkup(<StepBar phase={phase} onStep={noop} onStepOver={noop} onResume={noop} />)

describe('RunControls', () => {
  it('au repos : Pas à pas et Exécuter', () => {
    const html = controls(false)
    expect(html).toContain('Pas à pas')
    expect(html).toContain('Exécuter')
    expect(html).not.toContain('disabled')
  })

  it('pas à pas verrouillé : Exécuter seulement', () => {
    const html = controls(false, true, false)
    expect(html).toContain('Exécuter')
    expect(html).not.toContain('Pas à pas')
  })

  it('sans Python prêt, les deux sont désactivés', () => {
    expect(controls(false, false).match(/disabled=""/g)).toHaveLength(2)
  })

  it('pendant une exécution : Arrêter seulement', () => {
    const html = controls(true)
    expect(html).toContain('Arrêter')
    expect(html).not.toContain('Pas à pas')
  })
})

describe('StepBar', () => {
  it('en pause : les trois façons d’avancer', () => {
    const html = bar('pause')
    for (const label of ['Ligne suivante', 'Passer la fonction', 'Continuer']) {
      expect(html).toContain(label)
    }
    expect(html).not.toContain('aria-disabled="true"')
  })

  it.each(['preparation', 'ligne', 'continue'] as const)('pendant « %s » : rien', (phase) => {
    expect(bar(phase).match(/aria-disabled="true"/g)).toHaveLength(3)
  })
})
