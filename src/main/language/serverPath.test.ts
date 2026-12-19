import { describe, expect, it } from 'vitest'
import { toUnpackedPath } from './serverPath'

describe('toUnpackedPath', () => {
  it('redirige un chemin Windows de l\u2019application installée vers app.asar.unpacked', () => {
    expect(
      toUnpackedPath('C:\\Program Files\\PyLand\\resources\\app.asar\\node_modules\\pyright\\x.js')
    ).toBe('C:\\Program Files\\PyLand\\resources\\app.asar.unpacked\\node_modules\\pyright\\x.js')
  })

  it('redirige un chemin Linux ou Mac', () => {
    expect(toUnpackedPath('/opt/PyLand/resources/app.asar/node_modules/pyright/x.js')).toBe(
      '/opt/PyLand/resources/app.asar.unpacked/node_modules/pyright/x.js'
    )
  })

  it('laisse intact un chemin de développement', () => {
    const dev = 'F:\\PROJETS_VIBE\\PyLand\\node_modules\\pyright\\langserver.index.js'
    expect(toUnpackedPath(dev)).toBe(dev)
  })

  it('ne retouche pas un chemin déjà décompressé', () => {
    const done = '/opt/PyLand/resources/app.asar.unpacked/node_modules/pyright/x.js'
    expect(toUnpackedPath(done)).toBe(done)
  })
})
