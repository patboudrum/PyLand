# `code` : le texte du programme de l'élève ; `run([...])` : lance le programme en répondant
# à ses input() avec la liste donnée et renvoie ce qu'il a affiché (fournis par PyLand).
import ast
import re


def test_utilise_for_range(code):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    boucle_range = any(
        isinstance(noeud, ast.For)
        and isinstance(noeud.iter, ast.Call)
        and isinstance(noeud.iter.func, ast.Name)
        and noeud.iter.func.id == "range"
        for noeud in ast.walk(arbre)
    )
    assert boucle_range, "Utilise une boucle for avec range : for i in range(1, 11): suivi d'une ligne décalée de 4 espaces."


def verifie(run, table):
    sortie = run([str(table)], delai=3)
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond {table}. Exécute-le, réponds dans le champ de saisie et lis le message."
    lignes = [ligne for ligne in sortie.splitlines() if ligne.strip()]
    constat = f"Il affiche : « {sortie.strip()[:120]} »." if lignes else "Il n'affiche rien pour l'instant."
    # Sur chaque ligne, on lit les trois derniers nombres : la table, le multiplicateur, le résultat.
    # (La question d'input() est collée à la première ligne, mais elle ne contient pas de nombre.)
    calculs = []
    for ligne in lignes:
        nombres = re.findall(r"-?\d+", ligne)
        if len(nombres) >= 3:
            calculs.append(tuple(int(n) for n in nombres[-3:]))
    attendu = [(table, i, table * i) for i in range(1, 11)]
    if calculs == attendu:
        return
    assert calculs, f"Chaque ligne doit montrer le calcul en entier, par exemple « {table} x 1 = {table} ». {constat}"
    assert calculs[0][1] != 0, f"La table doit commencer à {table} x 1 : range(10) commence à 0. Écris range(1, 11). {constat}"
    assert calculs[-1][1] != 9, f"La table doit aller jusqu'à {table} x 10 : range(1, 10) s'arrête avant 10 (le dernier nombre est exclu). {constat}"
    assert False, f"Pour la table de {table}, le programme doit afficher les 10 lignes, de « {table} x 1 = {table} » à « {table} x 10 = {table * 10} ». {constat}"


def test_table_de_7(run):
    verifie(run, 7)


def test_autres_tables(run):
    verifie(run, 3)
    verifie(run, 12)
