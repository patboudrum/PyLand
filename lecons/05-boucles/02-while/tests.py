# `code` : le texte du programme de l'élève ; `run([...])` : lance le programme en répondant
# à ses input() avec la liste donnée et renvoie ce qu'il a affiché (fournis par PyLand).
import ast
import re


def test_utilise_while(code):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    assert any(isinstance(noeud, ast.While) for noeud in ast.walk(arbre)), "Utilise une boucle while : while nombre != 0: suivi des lignes à répéter, décalées de 4 espaces."


def verifie(run, reponses):
    texte = ", ".join(str(r) for r in reponses)
    sortie = run([str(r) for r in reponses], delai=3)
    if not sortie.ok and "EOFError" in sortie.erreurs:
        assert False, f"Ton programme redemande un nombre alors que l'utilisateur a déjà tapé 0 (réponses : {texte}). Quand le nombre vaut 0, la boucle doit s'arrêter."
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond {texte}. Exécute-le, réponds dans le champ de saisie et lis le message."
    nombres = re.findall(r"-?\d+", sortie)
    assert nombres, f"Ton programme n'affiche aucun nombre quand on répond {texte} : affiche le total après la boucle."
    attendu = sum(reponses)
    assert nombres[-1] == str(attendu), f"Pour les réponses {texte}, le dernier nombre affiché est « {nombres[-1]} » au lieu de « {attendu} »."


def test_total_3_4_5(run):
    verifie(run, [3, 4, 5, 0])


def test_autres_series(run):
    verifie(run, [0])
    verifie(run, [10, -2, 0])
    verifie(run, [-5, 2, 0])
    verifie(run, [1, 2, 3, 4, 5, 6, 7, 8, 0])
