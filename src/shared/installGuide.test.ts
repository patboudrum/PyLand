import { describe, expect, it } from 'vitest'
import { getInstallGuide } from './installGuide'

describe('getInstallGuide', () => {
  it('donne le guide Windows avec la case PATH', () => {
    const guide = getInstallGuide('win32')
    expect(guide.systeme).toBe('Windows')
    expect(guide.etapes.join(' ')).toContain('Add python.exe to PATH')
  })

  it('donne le guide macOS', () => {
    expect(getInstallGuide('darwin').systeme).toBe('macOS')
  })

  it('donne le guide Linux avec une commande à copier', () => {
    const guide = getInstallGuide('linux')
    expect(guide.systeme).toBe('Linux')
    expect(guide.commande).toContain('python3-tk')
    expect(guide.commande).toContain('python3-venv') // nécessaire à la correction automatique
  })

  it('retombe sur Linux pour un système inconnu', () => {
    expect(getInstallGuide('freebsd').systeme).toBe('Linux')
  })
})
