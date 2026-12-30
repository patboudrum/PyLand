# `code` : le texte du programme de l'élève ; `output` : ce qu'il a affiché (fournis par PyLand).
import ast

from pyland_plugin import simplifie


def arbre(code):
    try:
        return ast.parse(code)
    except SyntaxError:
        return None


def test_variable_creee(code):
    arbre_code = arbre(code)
    assert arbre_code is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    creations = [
        noeud
        for noeud in ast.walk(arbre_code)
        if isinstance(noeud, ast.Assign)
        and any(isinstance(cible, ast.Name) and cible.id == "ville" for cible in noeud.targets)
    ]
    assert creations, "Crée la variable avec = : par exemple ville = \"Paris\" (le nom doit être exactement ville)."


def test_variable_affichee(code):
    arbre_code = arbre(code)
    assert arbre_code is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    affichages = [
        noeud
        for noeud in ast.walk(arbre_code)
        if isinstance(noeud, ast.Call)
        and isinstance(noeud.func, ast.Name)
        and noeud.func.id == "print"
        and len(noeud.args) == 1
        and isinstance(noeud.args[0], ast.Name)
        and noeud.args[0].id == "ville"
    ]
    assert len(affichages) >= 2, "Affiche la variable avec print(ville), sans guillemets, deux fois : avant puis après le changement de valeur."


def test_affichage(output):
    assert simplifie(output).splitlines() == ["paris", "lyon"], "Le programme doit afficher « Paris » puis « Lyon », chacun sur sa ligne."
