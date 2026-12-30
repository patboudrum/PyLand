# `code` : le texte du programme de l'élève ; `run(...)` : lance le programme et renvoie ce qu'il a
# affiché ; `run(ajout="...")` ajoute des lignes à la fin du programme avant de le lancer
# (fournis par PyLand).
import ast
import re

from pyland_plugin import simplifie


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


STOCK = {"pommes": 5, "poires": 4, "kiwis": 8}


def test_stock_modifie(code, run):
    lire(code)
    sortie = run(["pommes"], ajout="print()\nprint(stock)")
    assert sortie.ok, "Ton programme s'arrête sur une erreur quand on répond « pommes ». Exécute-le et lis le message."
    try:
        stock = ast.literal_eval(sortie.strip().splitlines()[-1])
    except (ValueError, SyntaxError, IndexError):
        stock = None
    assert isinstance(stock, dict), "La variable stock doit rester un dictionnaire : modifie-la avec stock[\"kiwis\"] = 8."
    assert "kiwis" in stock, f'Ajoute les kiwis avec stock["kiwis"] = 8. Pour l\'instant, le stock contient : {stock}.'
    assert stock["kiwis"] == 8, f"Il faut 8 kiwis, et ton stock en contient : {stock['kiwis']!r}."
    assert stock.get("poires") == 4, f'Il doit rester 4 poires : écris stock["poires"] = 4. Pour l\'instant, le stock contient : {stock}.'
    assert stock == STOCK, f"Le stock doit contenir seulement les pommes (5), les poires (4) et les kiwis (8). Il contient : {stock}."


def test_fruit_connu(run):
    for fruit, quantite in STOCK.items():
        sortie = run([fruit])
        if not sortie.ok and "KeyError" in sortie.erreurs:
            assert False, f"Python ne trouve pas une clé quand on répond « {fruit} ». As-tu bien écrit stock[fruit], sans guillemets autour de fruit, après avoir ajouté les kiwis ?"
        assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond « {fruit} ». Exécute-le et lis le message."
        nombres = re.findall(r"-?\d+", sortie)
        assert nombres and nombres[-1] == str(quantite), f"Pour « {fruit} », le programme doit afficher {quantite}. {constat(sortie)}"
        assert "inconnu" not in simplifie(sortie), f"Le programme répond « Inconnu » pour « {fruit} », qui est pourtant dans le stock. {constat(sortie)}"


def test_fruit_inconnu(run):
    for fruit in ("bananes", "cerises"):
        sortie = run([fruit])
        if not sortie.ok and "KeyError" in sortie.erreurs:
            assert False, f"Quand on répond « {fruit} », Python s'arrête sur une KeyError : cette clé n'existe pas. Vérifie avant avec if fruit in stock:."
        assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond « {fruit} ». Exécute-le et lis le message."
        assert "inconnu" in simplifie(sortie), f"Pour « {fruit} », qui n'est pas dans le stock, le programme doit afficher « Inconnu ». {constat(sortie)}"
