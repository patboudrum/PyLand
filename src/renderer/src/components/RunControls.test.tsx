import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { StepPhase } from '../../../shared/stepDisplay'
import RunControls from './RunControls'

const noop = (): void => undefined
const render = (running: boolean, stepPhase: StepPhase | null, canRun = true): string =>
  renderToStaticMarkup(
    <RunControls
      running={running}
      stepPhase={stepPhase}
      canRun={canRun}
      onToggleRun={noop}
      onStartSteps={noop}
      onStep={noop}
      onResume={noop}
    />
  )

describe('RunControls', () => {
  it('au repos : Pas à pas et Exécuter', () => {
    const html = render(false, null)
    expect(html).toContain('Pas à pas')
    expect(html).toContain('Exécuter')
    expect(html).not.toContain('Ligne suivante')
    expect(html).not.toContain('disabled')
  })

  it('sans Python prêt, les deux sont désactivés', () => {
    expect(render(false, null, false).match(/disabled=""/g)).toHaveLength(2)
  })

  it('pendant une exécution normale : Arrêter seulement', () => {
    const html = render(true, null)
    expect(html).toContain('Arrêter')
    expect(html).not.toContain('Pas à pas')
    expect(html).not.toContain('Ligne suivante')
  })

  it('en pause : Ligne suivante, Continuer et Arrêter', () => {
    const html = render(true, 'pause')
    expect(html).toContain('Ligne suivante')
    expect(html).toContain('Continuer')
    expect(html).toContain('Arrêter')
    expect(html).not.toContain('aria-disabled="true"')
  })

  it.each(['preparation', 'ligne', 'continue'] as const)(
    'pendant « %s » : on ne peut qu’arrêter',
    (phase) => {
      const html = render(true, phase)
      expect(html.match(/aria-disabled="true"/g)).toHaveLength(2)
      expect(html).toContain('Arrêter')
    }
  )
})
