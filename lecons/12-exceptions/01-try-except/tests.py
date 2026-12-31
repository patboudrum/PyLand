# `code` : le texte du programme de l'élève ; `run([...])` : lance le programme en répondant à ses
# input() avec la liste donnée et renvoie ce qu'il a affiché (fournis par PyLand).
import ast
import re

from pyland_plugin import simplifie

PAS_UN_NOMBRE = "Ce n'est pas un nombre"
AU_MOINS_UN = "Il faut au moins un ami"
FIN = "À bientôt !"


def lire(code):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    return arbre


def constat(sortie):
    affiche = sortie.strip()
    return f"Il affiche : « {affiche[:160]} »." if affiche else "Il n'affiche rien pour l'instant."


def lancer(run, reponse):
    sortie = run([reponse])
    for erreur in ("ValueError", "ZeroDivisionError"):
        if not sortie.ok and re.search(rf"^{erreur}:", sortie.erreurs, flags=re.MULTILINE):
            assert False, f"Quand on répond « {reponse} », le programme s'arrête encore sur une {erreur}. Mets la ligne qui la provoque dans le bloc try, et prévois-la avec except {erreur}:."
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond « {reponse} ». Exécute-le et lis le message."
    return sortie


def verifie(run, reponse, message, autre):
    sortie = lancer(run, reponse)
    texte = simplifie(sortie)
    assert simplifie(message) in texte, f"Quand on répond « {reponse} », le programme doit afficher « {message} ». {constat(sortie)}"
    assert simplifie(autre) not in texte, f"Quand on répond « {reponse} », le programme ne doit pas afficher « {autre} » : chaque erreur a son propre message. {constat(sortie)}"
    verifie_fin(sortie, reponse)


def verifie_fin(sortie, reponse):
    assert simplifie(sortie).endswith(simplifie(FIN)), f"Quand on répond « {reponse} », le programme doit terminer par « {FIN} ». Écris cette ligne à la fin, sans décalage. {constat(sortie)}"


def test_prevoit_les_erreurs(code):
    arbre = lire(code)
    blocs = [noeud for noeud in ast.walk(arbre) if isinstance(noeud, ast.ExceptHandler)]
    assert blocs, "Mets les lignes qui peuvent provoquer une erreur dans un bloc try:, suivi de except ValueError:."
    assert all(bloc.type is not None for bloc in blocs), "Donne le nom de l'erreur prévue : except ValueError: et non except: tout seul, qui cacherait aussi tes fautes de frappe."
    noms = {noeud.id for bloc in blocs for noeud in ast.walk(bloc.type) if isinstance(noeud, ast.Name)}
    for erreur, cas in (("ValueError", "une réponse qui n'est pas un nombre"), ("ZeroDivisionError", "une division par zéro")):
        assert erreur in noms, f"Prévois {cas} avec except {erreur}:."


def test_partage(run):
    for amis, part in (("4", 5), ("5", 4), ("2", 10)):
        sortie = lancer(run, amis)
        nombres = [float(n) for n in re.findall(r"\d+(?:\.\d+)?", sortie)]
        assert part in nombres, f"Avec {amis} amis, le programme doit afficher {part}. {constat(sortie)}"
        texte = simplifie(sortie)
        for message in (PAS_UN_NOMBRE, AU_MOINS_UN):
            assert simplifie(message) not in texte, f"Avec {amis} amis, tout va bien : le programme ne doit pas afficher « {message} ». {constat(sortie)}"
        verifie_fin(sortie, amis)


def test_pas_un_nombre(run):
    for reponse in ("quatre", "3.5"):
        verifie(run, reponse, PAS_UN_NOMBRE, AU_MOINS_UN)


def test_zero_ami(run):
    verifie(run, "0", AU_MOINS_UN, PAS_UN_NOMBRE)
