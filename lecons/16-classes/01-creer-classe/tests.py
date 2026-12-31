# `code` : le texte du programme de l'élève ; `run(ajout="...")` : lance le programme, puis ces
# lignes, et renvoie ce qu'il a affiché (fournis par PyLand).
import ast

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


def essayer(run, ajout=None):
    sortie = run(ajout=ajout)
    erreurs = sortie.erreurs
    if not sortie.ok:
        assert "name 'Livre' is not defined" not in erreurs, "Python ne trouve pas la classe Livre : écris class Livre: (avec une majuscule), avant les lignes qui s'en servent."
        assert "Livre() takes no arguments" not in erreurs, "Python ne trouve pas __init__ dans ta classe : vérifie les deux tirets bas de chaque côté, et le décalage de 4 espaces."
        assert "name 'self' is not defined" not in erreurs, "self n'est connu que dans une fonction qui le reçoit : écris def __init__(self, titre, pages): et décale bien les lignes qui suivent."
        assert "Livre.__init__()" not in erreurs, "Livre(...) et __init__ ne vont pas ensemble : écris def __init__(self, titre, pages): et donne deux valeurs, comme Livre(\"Matilda\", 240)."
        for nom in ("titre", "pages"):
            assert f"has no attribute '{nom}'" not in erreurs, f"Un livre n'a pas d'attribut {nom} : dans __init__, écris self.{nom} = {nom}."
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    return sortie


def test_definit_livre(code):
    classes = [noeud for noeud in ast.walk(lire(code)) if isinstance(noeud, ast.ClassDef)]
    livre = next((classe for classe in classes if classe.name == "Livre"), None)
    if livre is None and classes:
        assert False, f"Ta classe s'appelle {classes[0].name} : nomme-la exactement Livre, avec une majuscule."
    assert livre is not None, "Définis la classe avec class Livre: puis, décalé de 4 espaces, def __init__(self, titre, pages):"
    fonctions = {noeud.name: noeud for noeud in livre.body if isinstance(noeud, ast.FunctionDef)}
    presque = [nom for nom in fonctions if nom != "__init__" and nom.strip("_") == "init"]
    assert "__init__" in fonctions or not presque, f"Tu as écrit {(presque or [''])[0]} : il faut deux tirets bas de chaque côté, __init__."
    assert "__init__" in fonctions, "Dans la classe, décalé de 4 espaces, écris def __init__(self, titre, pages):"
    arguments = fonctions["__init__"].args
    noms = [argument.arg for argument in arguments.posonlyargs + arguments.args]
    assert noms and noms[0] not in ("titre", "pages"), "Le premier paramètre de __init__ doit être self : def __init__(self, titre, pages):"
    assert len(noms) == 3, "__init__ reçoit self, puis le titre et les pages : def __init__(self, titre, pages):"


ESSAI = """
_a = Livre("Le Lion", 12)
_b = Livre("Zoo", 345)
print()
print("@@", repr([_a.titre, _a.pages, _b.titre, _b.pages]))
"""


def test_attributs(code, run):
    lire(code)
    valeurs = essayer(run, ESSAI).rsplit("@@", 1)[1].strip()
    assert valeurs != repr(["Zoo", 345, "Zoo", 345]), "Tous les livres ont les mêmes informations. Range-les dans l'objet, avec self.titre et self.pages, et non dans la classe."
    assert valeurs != repr([12, "Le Lion", 345, "Zoo"]), "Le titre et les pages sont inversés : Livre reçoit d'abord le titre, puis les pages."
    assert valeurs == repr(["Le Lion", 12, "Zoo", 345]), f"Avec Livre(\"Le Lion\", 12) et Livre(\"Zoo\", 345), les attributs doivent valoir 'Le Lion', 12, 'Zoo' et 345. Ils valent : {valeurs[1:-1]}. Range les valeurs reçues : self.titre = titre et self.pages = pages."


def creations(arbre):
    return [n for n in ast.walk(arbre) if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "Livre"]


def test_cree_deux_livres(code):
    arbre = lire(code)
    nombre = len(creations(arbre))
    boucles = [n for n in ast.walk(arbre) if isinstance(n, (ast.For, ast.While, ast.ListComp))]
    en_boucle = any(creations(boucle) for boucle in boucles)
    assert nombre, "Crée un livre avec la classe, sans décalage, après sa définition : premier = Livre(\"Matilda\", 240)."
    assert nombre >= 2 or en_boucle, "Il manque le second livre : crée-le de la même façon, avec Livre(\"Momo\", 320)."


def test_affichage(code, run):
    lus = {n.attr for n in ast.walk(lire(code)) if isinstance(n, ast.Attribute) and isinstance(n.ctx, ast.Load)}
    sortie = essayer(run)
    assert sortie.strip(), "Ton programme n'affiche rien pour l'instant : affiche le titre et les pages de chaque livre."
    assert " object at 0x" not in sortie, "Tu affiches l'objet entier. Affiche ses attributs : premier.titre et premier.pages."
    lignes = simplifie(sortie).splitlines()
    assert lignes == ["matilda 240 pages", "momo 320 pages"], f"Le programme doit afficher « Matilda : 240 pages » puis « Momo : 320 pages ». {constat(sortie)}"
    assert {"titre", "pages"} <= lus, "Affiche les informations en les lisant dans les objets, par exemple premier.titre et premier.pages, au lieu de les réécrire."
