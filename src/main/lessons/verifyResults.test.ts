import { describe, expect, it } from 'vitest'
import type { RawTestResult, RawVerification } from '../../shared/verify'
import { buildVerification, cleanFailureMessage } from './verifyResults'

const criteria = [
  { text: 'Affiche deux lignes', test: 'test_deux_lignes' },
  { text: 'Dit « Bonjour »', test: 'test_contenu' }
]

const passed = (name: string): RawTestResult => ({ name, outcome: 'passed' })
const failed = (name: string, message?: string): RawTestResult => ({
  name,
  outcome: 'failed',
  ...(message ? { message } : {})
})

describe('cleanFailureMessage', () => {
  it('garde le message de l’auteur et jette l’explication de pytest', () => {
    const raw =
      "AssertionError: Ton programme affiche « Salut » au lieu de « Bonjour ».\nassert 'Salut' == 'Bonjour'\n  \n  - Bonjour\n  + Salut"
    expect(cleanFailureMessage(raw)).toBe('Ton programme affiche « Salut » au lieu de « Bonjour ».')
  })

  it('garde un message d’auteur sur plusieurs lignes', () => {
    const raw = 'AssertionError: Première ligne.\nDeuxième ligne.\nassert False'
    expect(cleanFailureMessage(raw)).toBe('Première ligne.\nDeuxième ligne.')
  })

  it('ne renvoie rien pour un assert sans message (charabia pour un débutant)', () => {
    // Forme réelle observée avec pytest 9 : le préfixe « AssertionError: » est toujours présent.
    expect(
      cleanFailureMessage("AssertionError: assert 1 == 2\n +  where 1 = len(['1'])")
    ).toBeUndefined()
    expect(cleanFailureMessage("assert 'a' == 'b'\n  - b\n  + a")).toBeUndefined()
    expect(cleanFailureMessage('assert 1 == 2\n +  where 1 = len([1])')).toBeUndefined()
  })

  it('ne renvoie rien quand le message de l’auteur est vide', () => {
    expect(cleanFailureMessage('AssertionError: \nassert False')).toBeUndefined()
  })

  it('ne renvoie rien pour une exception du test (IndexError...)', () => {
    expect(cleanFailureMessage('IndexError: list index out of range')).toBeUndefined()
    expect(cleanFailureMessage('KeyError: 0')).toBeUndefined()
    expect(cleanFailureMessage('builtins.ZeroDivisionError: division by zero')).toBeUndefined()
  })

  it('garde le texte d’un pytest.fail ou d’un message de PyLand', () => {
    const loop =
      "Ton programme ne s'est pas arrêté après 5 secondes. Y a-t-il une boucle qui ne se termine jamais ?"
    expect(cleanFailureMessage(loop)).toBe(loop)
    expect(cleanFailureMessage('Il manque le mot for.')).toBe('Il manque le mot for.')
  })

  it('traite l’absence de message', () => {
    expect(cleanFailureMessage(undefined)).toBeUndefined()
    expect(cleanFailureMessage('   ')).toBeUndefined()
  })

  it('raccourcit un message trop long', () => {
    const long = 'x'.repeat(500)
    const result = cleanFailureMessage(`AssertionError: ${long}\nassert False`)
    expect(result).toHaveLength(301)
    expect(result?.endsWith('…')).toBe(true)
  })
})

describe('buildVerification', () => {
  it('valide la leçon quand tous les critères sont réussis', () => {
    const raw: RawVerification = {
      status: 'termine',
      tests: [passed('test_deux_lignes'), passed('test_contenu')]
    }
    expect(buildVerification(raw, criteria)).toEqual({
      status: 'reussie',
      criteria: [
        { text: 'Affiche deux lignes', state: 'reussi' },
        { text: 'Dit « Bonjour »', state: 'reussi' }
      ]
    })
  })

  it('coche ce qui est réussi et explique ce qui échoue, dans l’ordre des critères', () => {
    // Résultats dans l'ordre inverse de meta.yaml : l'ordre des critères prime.
    const raw: RawVerification = {
      status: 'termine',
      tests: [
        failed(
          'test_contenu',
          'AssertionError: Les lignes doivent être « Bonjour » puis « PyLand ».\nassert False'
        ),
        passed('test_deux_lignes')
      ]
    }
    expect(buildVerification(raw, criteria)).toEqual({
      status: 'echec',
      criteria: [
        { text: 'Affiche deux lignes', state: 'reussi' },
        {
          text: 'Dit « Bonjour »',
          state: 'echoue',
          message: 'Les lignes doivent être « Bonjour » puis « PyLand ».'
        }
      ]
    })
  })

  it('un test en erreur (fixture) compte comme un échec', () => {
    const raw: RawVerification = {
      status: 'termine',
      tests: [
        {
          name: 'test_deux_lignes',
          outcome: 'error',
          message: 'Ton programme ne s’est pas arrêté.'
        },
        passed('test_contenu')
      ]
    }
    const result = buildVerification(raw, criteria)
    expect(result.status).toBe('echec')
    expect('criteria' in result && result.criteria[0]).toMatchObject({ state: 'echoue' })
  })

  it('un test ignoré ou absent n’est jamais coché', () => {
    const raw: RawVerification = {
      status: 'termine',
      tests: [{ name: 'test_deux_lignes', outcome: 'skipped' }]
    }
    expect(buildVerification(raw, criteria)).toEqual({
      status: 'echec',
      criteria: [
        { text: 'Affiche deux lignes', state: 'non-execute' },
        { text: 'Dit « Bonjour »', state: 'non-execute' }
      ]
    })
  })

  it('un test paramétré n’est réussi que si toutes ses variantes le sont', () => {
    const one = [{ text: 'Plusieurs cas', test: 'test_cas' }]
    const ok = buildVerification(
      { status: 'termine', tests: [passed('test_cas[1]'), passed('test_cas[2]')] },
      one
    )
    expect(ok.status).toBe('reussie')
    const ko = buildVerification(
      { status: 'termine', tests: [passed('test_cas[1]'), failed('test_cas[2]', 'Pas bon.')] },
      one
    )
    expect(ko).toEqual({
      status: 'echec',
      criteria: [{ text: 'Plusieurs cas', state: 'echoue', message: 'Pas bon.' }]
    })
  })

  it('un test sans critère est ignoré, même s’il échoue', () => {
    const raw: RawVerification = {
      status: 'termine',
      tests: [passed('test_deux_lignes'), passed('test_contenu'), failed('test_bonus')]
    }
    expect(buildVerification(raw, criteria).status).toBe('reussie')
  })

  it('une leçon sans critère n’est jamais validée', () => {
    expect(buildVerification({ status: 'termine', tests: [] }, []).status).toBe('echec')
  })

  it('délai dépassé : ce qui avait fini est gardé, le reste est « non exécuté »', () => {
    const raw: RawVerification = { status: 'delai', tests: [passed('test_deux_lignes')] }
    expect(buildVerification(raw, criteria)).toEqual({
      status: 'delai',
      criteria: [
        { text: 'Affiche deux lignes', state: 'reussi' },
        { text: 'Dit « Bonjour »', state: 'non-execute' }
      ]
    })
  })

  it('annulation : jamais de validation, même si tout avait fini', () => {
    const raw: RawVerification = {
      status: 'annule',
      tests: [passed('test_deux_lignes'), passed('test_contenu')]
    }
    expect(buildVerification(raw, criteria).status).toBe('annule')
  })

  it('transmet les erreurs de leçon et les erreurs techniques', () => {
    const lessonError: RawVerification = { status: 'erreur-de-lecon', message: 'tests.py cassé' }
    expect(buildVerification(lessonError, criteria)).toEqual(lessonError)
    const technical: RawVerification = { status: 'erreur', message: 'Problème', detail: 'trace' }
    expect(buildVerification(technical, criteria)).toEqual(technical)
  })
})
