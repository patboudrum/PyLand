# `code` : le texte du programme de l'élève ; `run()` : lance le programme et renvoie ce qu'il a
# affiché (fournis par PyLand). Chaque test regarde une seule ligne à corriger : le programme peut
# s'arrêter plus loin sur une erreur.
import ast

from pyland_plugin import simplifie


def lire(code):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    definies = {n.name for n in ast.walk(arbre) if isinstance(n, ast.FunctionDef)}
    for nom in ("accueillir", "prix_total", "applaudir", "deux_fois"):
        assert nom in definies, f"Garde la fonction {nom} du programme de départ : seules les trois dernières lignes sont à corriger."
    return arbre


def appels(arbre, nom):
    return [n for n in ast.walk(arbre) if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == nom]


def lignes(run):
    return simplifie(run()).splitlines()


def test_accueillir(code, run):
    arbre = lire(code)
    assert appels(arbre, "accueillir"), "La ligne accueillir nomme la fonction, mais ne la lance pas : ajoute des parenthèses."
    affichees = lignes(run)
    nombre = affichees.count("bienvenue au spectacle")
    assert nombre, "Le message « Bienvenue au spectacle ! » ne s'affiche pas : lance la fonction avec accueillir(), sans décalage."
    assert nombre == 1, "Le message « Bienvenue au spectacle ! » doit s'afficher une seule fois."
    assert "none" not in affichees, "accueillir affiche déjà son message, et ne renvoie rien : lance-la sans print autour."


def test_prix(code, run):
    arbre = lire(code)
    affichees = lignes(run)
    assert not any("function prix total" in ligne for ligne in affichees), "Ton programme affiche la fonction prix_total elle-même (<function ...>) au lieu de son résultat : il manque des parenthèses."
    assert "prix des places 20" in affichees, "Le programme doit afficher « Prix des places : 20 »."
    assert appels(arbre, "prix_total"), "Affiche le prix calculé par prix_total, au lieu d'écrire 20 toi-même."


def test_deux_fois(code, run):
    arbre = lire(code)
    essais = appels(arbre, "deux_fois")
    assert essais, "Garde la ligne qui appelle deux_fois, et donne-lui la fonction applaudir."
    for essai in essais:
        donne = essai.args[0] if essai.args else None
        assert not isinstance(donne, ast.Call), "Avec applaudir(), tu donnes à deux_fois le résultat d'applaudir, c'est-à-dire rien. Donne la fonction elle-même, sans parenthèses."
        assert donne is not None or essai.keywords, "deux_fois a besoin d'une fonction à lancer : écris son nom entre les parenthèses."
    nombre = lignes(run).count("clap clap")
    assert nombre == 2, f"« Clap clap ! » doit s'afficher deux fois, grâce à deux_fois. Pour l'instant, il s'affiche {nombre} fois."
