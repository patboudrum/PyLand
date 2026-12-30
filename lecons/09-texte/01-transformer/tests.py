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


def outils(arbre):
    """Les noms écrits après un point : lower, strip, split..."""
    return {noeud.attr for noeud in ast.walk(arbre) if isinstance(noeud, ast.Attribute)}


def constat(sortie):
    affiche = sortie.strip()
    return f"Il affiche : « {affiche[:120]} »." if affiche else "Il n'affiche rien pour l'instant."


def test_utilise_les_outils(code):
    trouves = outils(lire(code))
    manquants = [nom for nom in ("strip", "lower", "replace") if nom not in trouves]
    assert not manquants, f"Il manque : {', '.join(manquants)}. Chaque outil s'écrit après un point, par exemple pseudo = pseudo.strip()."


def transforme(run, pseudo, attendu):
    sortie = run([pseudo])
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond « {pseudo} ». Exécute-le et lis le message."
    # On garde les espaces de la fin : ce sont peut-être ceux que l'élève n'a pas retirés.
    lignes = [ligne for ligne in sortie.split("\n") if ligne.strip()]
    derniere = lignes[-1] if lignes else ""
    trouve = re.search(re.escape(attendu) + r"$", derniere)
    if trouve and not derniere[: trouve.start()].endswith("_"):
        return
    aide = ""
    if derniere.endswith("_") or (trouve and derniere[: trouve.start()].endswith("_")):
        aide = "Il reste des _ autour : retire les espaces des bords avec strip() avant d'utiliser replace. "
    elif derniere.lower().endswith(attendu):
        aide = "Il reste des majuscules : utilise lower(). "
    elif derniere.endswith(pseudo) or derniere.strip().endswith(pseudo.strip()):
        aide = "Le texte n'a pas changé : range chaque résultat dans la variable, par exemple pseudo = pseudo.strip(). "
    elif derniere.rstrip().endswith(attendu.replace("_", " ")):
        aide = 'Il reste des espaces : remplace-les avec replace(" ", "_"). '
    assert False, f"Pour « {pseudo} », la dernière ligne doit se terminer par « {attendu} ». {aide}{constat(sortie)}"


def test_super_chat(run):
    transforme(run, "  Super Chat ", "super_chat")


def test_autres_pseudos(run):
    transforme(run, "ZOÉ", "zoé")
    transforme(run, " Roi Des Ninjas  ", "roi_des_ninjas")
