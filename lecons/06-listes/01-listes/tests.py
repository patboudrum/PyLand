# `code` : le texte du programme de l'élève ; `run(...)` : lance le programme et renvoie ce qu'il a
# affiché ; `run(ajout="...")` ajoute des lignes à la fin du programme avant de le lancer
# (fournis par PyLand).
import ast
import re

from pyland_plugin import simplifie

FRUITS = ["pomme", "banane", "cerise", "kiwi"]


def lire(code):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    return arbre


def constat(sortie):
    affiche = sortie.strip()
    return f"Il affiche : « {affiche[:120]} »." if affiche else "Il n'affiche rien pour l'instant."


def lancer(run, **options):
    sortie = run(**options)
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    return sortie


def test_ajoute_kiwi(code, run):
    arbre = lire(code)
    append = any(
        isinstance(noeud, ast.Call) and isinstance(noeud.func, ast.Attribute) and noeud.func.attr == "append"
        for noeud in ast.walk(arbre)
    )
    assert append, 'Ajoute le kiwi avec fruits.append("kiwi") : append ajoute un élément à la fin de la liste.'
    sortie = lancer(run, ajout="print(fruits)")
    lignes = sortie.strip().splitlines()
    liste = lignes[-1] if lignes else ""
    assert simplifie(liste) == simplifie(str(FRUITS)), f"À la fin du programme, la liste fruits doit contenir {FRUITS}. Elle contient : {liste or 'rien'}."


def test_deuxieme_fruit(code, run):
    arbre = lire(code)
    assert any(isinstance(noeud, ast.Subscript) for noeud in ast.walk(arbre)), "Choisis le fruit avec son indice entre crochets : fruits[1]."
    sortie = lancer(run)
    lignes = sortie.strip().splitlines()
    premiere = lignes[0].strip() if lignes else ""
    assert simplifie(premiere) == "banane", f"Le premier affichage doit être le deuxième fruit, « banane » : l'indice commence à 0, donc le deuxième est fruits[1]. {constat(sortie)}"


def test_boucle_et_nombre(code, run):
    arbre = lire(code)
    boucle = any(isinstance(noeud, ast.For) for noeud in ast.walk(arbre))
    assert boucle, "Parcours la liste avec une boucle for : for fruit in fruits: suivi d'une ligne décalée de 4 espaces."
    longueur = any(
        isinstance(noeud, ast.Call) and isinstance(noeud.func, ast.Name) and noeud.func.id == "len"
        for noeud in ast.walk(arbre)
    )
    assert longueur, "Compte les fruits avec len(fruits) : n'écris pas le nombre à la main."
    sortie = lancer(run)
    lignes = [ligne.strip() for ligne in sortie.strip().splitlines()]
    assert [simplifie(ligne) for ligne in lignes[1:5]] == FRUITS, f"Après le deuxième fruit, la boucle doit afficher les quatre fruits, un par ligne : {', '.join(FRUITS)} (le kiwi doit déjà être ajouté). {constat(sortie)}"
    dernier = re.findall(r"-?\d+", lignes[-1])
    assert dernier == ["4"], f"La dernière ligne doit donner le nombre de fruits, 4. {constat(sortie)}"
