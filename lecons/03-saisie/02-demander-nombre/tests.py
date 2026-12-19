# `code` : le texte du programme de l'élève ; `run([...])` : lance le programme en répondant
# à ses input() avec la liste donnée et renvoie ce qu'il a affiché (fournis par PyLand).
import ast
import re


def appels(code, nom):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        return None
    return [
        noeud
        for noeud in ast.walk(arbre)
        if isinstance(noeud, ast.Call) and isinstance(noeud.func, ast.Name) and noeud.func.id == nom
    ]


def test_demande_deux_nombres(code):
    appels_input = appels(code, "input")
    assert appels_input is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    assert len(appels_input) >= 2, "Demande les deux nombres avec input(...) : une question pour chacun."
    assert appels(code, "int"), "Convertis chaque réponse en nombre entier avec int(...) : sinon + colle les textes au lieu d'additionner."


def somme_juste(run, a, b):
    sortie = run([str(a), str(b)])
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond {a} puis {b}. Exécute-le, réponds dans le champ de saisie et lis le message."
    nombres = re.findall(r"-?\d+(?:\.\d+)?", sortie)
    assert nombres, f"Ton programme n'affiche aucun nombre quand on répond {a} puis {b}."
    dernier = nombres[-1]
    attendu = str(a + b)
    colle = f"{a}{b}"
    assert not (dernier == colle and colle != attendu), f"Ton programme affiche {dernier} : les réponses de input() sont des textes, qui se collent au lieu de s'additionner. Convertis-les avec int()."
    assert dernier == attendu, f"Pour {a} et {b}, le dernier nombre affiché est « {dernier} » au lieu de « {attendu} »."


def test_somme_3_et_4(run):
    somme_juste(run, 3, 4)


def test_autres_nombres(run):
    somme_juste(run, 10, 25)
    somme_juste(run, -5, 2)
