# `code` : le texte du programme de l'élève ; `run([...])` : lance le programme en répondant
# à ses input() avec la liste donnée et renvoie ce qu'il a affiché (fournis par PyLand).
import ast
import re


def lire(code):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    return arbre


def appelle(arbre, nom):
    return any(
        isinstance(noeud, ast.Call) and isinstance(noeud.func, ast.Name) and noeud.func.id == nom
        for noeud in ast.walk(arbre)
    )


def test_utilise_float(code):
    arbre = lire(code)
    assert appelle(arbre, "input"), "Demande le prix et la quantité avec input(...)."
    assert appelle(arbre, "float"), "Convertis le prix avec float(...) : int(...) refuse les nombres à virgule."


def total_juste(run, prix, quantite, attendu):
    sortie = run([prix, quantite])
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond {prix} puis {quantite}. Demande d'abord le prix (avec float), puis la quantité (avec int)."
    nombres = re.findall(r"-?\d+(?:\.\d+)?", sortie)
    assert nombres, f"Ton programme n'affiche aucun nombre quand on répond {prix} puis {quantite}."
    dernier = nombres[-1]
    if dernier != attendu and abs(float(dernier) - float(attendu)) < 0.005:
        assert False, f"Le calcul est bon, mais ton programme affiche {dernier} au lieu de {attendu}. Pour avoir deux chiffres après la virgule, écris :.2f dans les accolades : {{total:.2f}}."
    assert dernier == attendu, f"Pour un prix de {prix} et une quantité de {quantite}, le dernier nombre affiché est « {dernier} » au lieu de « {attendu} »."


def test_total_simple(run):
    total_juste(run, "2.5", "3", "7.50")


def test_autres_totaux(run):
    total_juste(run, "19.99", "2", "39.98")
    total_juste(run, "0.1", "3", "0.30")
    total_juste(run, "4", "2", "8.00")
