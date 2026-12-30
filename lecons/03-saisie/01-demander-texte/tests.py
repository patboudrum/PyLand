# `code` : le texte du programme de l'élève ; `run([...])` : lance le programme en répondant
# à ses input() avec la liste donnée et renvoie ce qu'il a affiché (fournis par PyLand).
import ast

from pyland_plugin import simplifie


def test_utilise_input(code):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    appels = [
        noeud
        for noeud in ast.walk(arbre)
        if isinstance(noeud, ast.Call) and isinstance(noeud.func, ast.Name) and noeud.func.id == "input"
    ]
    assert appels, "Utilise input(...) pour demander son prénom à l'utilisateur."


def dit_bonjour(run, prenom):
    sortie = run([prenom])
    affiche = sortie.strip()[:120]
    constat = f"Il affiche : « {affiche} »." if affiche else "Il n'affiche rien pour l'instant."
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond « {prenom} ». Exécute-le, réponds dans le champ de saisie et lis le message."
    assert simplifie(f"Bonjour, {prenom} !") in simplifie(sortie), f"Quand on répond « {prenom} », le programme doit afficher « Bonjour, {prenom} ! ». {constat}"


def test_bonjour_lea(run):
    dit_bonjour(run, "Léa")


def test_autre_prenom(run):
    dit_bonjour(run, "Tom")
