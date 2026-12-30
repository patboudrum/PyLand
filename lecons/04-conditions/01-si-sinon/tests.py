# `code` : le texte du programme de l'élève ; `run([...])` : lance le programme en répondant
# à ses input() avec la liste donnée et renvoie ce qu'il a affiché (fournis par PyLand).
import ast

from pyland_plugin import simplifie

MAJEUR = "Tu es majeur."
MINEUR = "Tu es mineur."


def test_utilise_si_sinon(code):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    assert any(isinstance(noeud, ast.If) and noeud.orelse for noeud in ast.walk(arbre)), "Utilise if ... : puis else : pour choisir entre les deux messages."


def verifie(run, age, attendu, interdit):
    sortie = run([str(age)])
    affiche = sortie.strip()[:120]
    constat = f"Il affiche : « {affiche} »." if affiche else "Il n'affiche rien pour l'instant."
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond {age}. Exécute-le, réponds dans le champ de saisie et lis le message."
    assert simplifie(attendu) in simplifie(sortie), f"Pour l'âge {age}, le programme doit afficher « {attendu} ». {constat}"
    assert simplifie(interdit) not in simplifie(sortie), f"Pour l'âge {age}, le programme ne doit pas afficher « {interdit} ». {constat}"


def test_majeur_et_mineur(run):
    verifie(run, 25, MAJEUR, MINEUR)
    verifie(run, 10, MINEUR, MAJEUR)


def test_cas_limite(run):
    verifie(run, 18, MAJEUR, MINEUR)
    verifie(run, 17, MINEUR, MAJEUR)
