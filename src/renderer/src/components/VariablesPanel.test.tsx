import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { STEP_START } from '../../../shared/stepDisplay'
import type { StepPause, StepVariable } from '../../../shared/stepper'
import VariablesPanel from './VariablesPanel'

const program = (variables: StepVariable[] | null): StepPause => ({
  line: 2,
  scopes: [{ functionName: null, variables }]
})
const render = (pause: StepPause, previous: StepPause | null = null): string =>
  renderToStaticMarkup(<VariablesPanel step={{ phase: 'pause', pause, previous }} />)

describe('VariablesPanel', () => {
  it('montre nom et valeur, et met en évidence ce qui vient de changer', () => {
    const a = { name: 'a', value: '1', type: 'int' }
    const html = render(program([a, { name: 'nom', value: "'<b>'", type: 'str' }]), program([a]))
    expect(html).toContain('Programme')
    expect(html).toContain('<dt>nom</dt><dd>&#x27;&lt;b&gt;&#x27;</dd>')
    expect(html.match(/variable-changed/g)).toHaveLength(1)
    expect(html).toContain('texte (str), vient de changer')
  })

  it('montre le contenu d’un objet sous son nom', () => {
    const chat = {
      name: 'chat',
      value: '<__main__.Chat object at 0x01>',
      type: 'Chat',
      attributes: [{ name: 'age', value: '3', type: 'int' }]
    }
    const html = render(program([chat]))
    expect(html).toContain('&lt;objet Chat&gt;')
    expect(html).toMatch(/variable-attributes.*<dt>age<\/dt><dd>3<\/dd>/)
  })

  it('dit pourquoi il est vide', () => {
    expect(render(program([]))).toContain('Aucune variable')
    expect(render(program(null))).toContain('pas pu être lues')
    expect(renderToStaticMarkup(<VariablesPanel step={STEP_START} />)).toContain('en pause')
  })
})
