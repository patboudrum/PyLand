# `code` : le texte du programme de l'élève ; `output` : ce qu'il a affiché (fournis par PyLand).
import ast

from pyland_plugin import simplifie


def arbre(code):
    try:
        return ast.parse(code)
    except SyntaxError:
        return None


def ligne(output, numero):
    lignes = output.strip().splitlines()
    return lignes[numero] if numero < len(lignes) else None


def test_phrase(output):
    trouve = ligne(output, 0)
    assert trouve is not None, "Ton programme n'affiche encore rien : affiche la phrase « Léa habite à Lyon »."
    assert simplifie(trouve) == simplifie("Léa habite à Lyon"), f"La première ligne affiche « {trouve.strip()} » au lieu de « Léa habite à Lyon »."


def test_variables_utilisees(code):
    arbre_code = arbre(code)
    assert arbre_code is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    textes = [
        noeud.value
        for noeud in ast.walk(arbre_code)
        if isinstance(noeud, ast.Constant) and isinstance(noeud.value, str)
    ]
    lues = {
        noeud.id
        for noeud in ast.walk(arbre_code)
        if isinstance(noeud, ast.Name) and isinstance(noeud.ctx, ast.Load)
    }
    manquantes = sorted({"prenom", "ville"} - lues)
    assert not manquantes, f"Utilise {' et '.join(manquantes)} dans ta phrase, entre accolades dans une f-string (ou collées avec +)."
    # « Léa » et « Lyon » ne doivent être écrits qu'une fois : dans la création des variables.
    for mot in ("Léa", "Lyon"):
        assert sum(1 for texte in textes if mot in texte) <= 1, f"Ne réécris pas « {mot} » dans ta phrase : utilise la variable, entre accolades dans une f-string."


def test_longueur(output, code):
    arbre_code = arbre(code)
    assert arbre_code is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    appels_len = [
        noeud
        for noeud in ast.walk(arbre_code)
        if isinstance(noeud, ast.Call)
        and isinstance(noeud.func, ast.Name)
        and noeud.func.id == "len"
        and len(noeud.args) == 1
        and isinstance(noeud.args[0], ast.Name)
        and noeud.args[0].id == "prenom"
    ]
    assert appels_len, "Utilise len(prenom) pour compter les lettres du prénom."
    trouve = ligne(output, 1)
    assert trouve is not None, "Il manque la deuxième ligne : le nombre de lettres du prénom."
    assert trouve.strip() == "3", f"La deuxième ligne affiche « {trouve.strip()} » au lieu de « 3 »."
