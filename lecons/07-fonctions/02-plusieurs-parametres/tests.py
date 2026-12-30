# `code` : le texte du programme de l'élève ; `run(...)` : lance le programme et renvoie ce qu'il a
# affiché ; `run(ajout="...")` ajoute des lignes à la fin du programme avant de le lancer
# (fournis par PyLand).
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


def appelle(arbre, nom):
    return any(
        isinstance(noeud, ast.Call) and isinstance(noeud.func, ast.Name) and noeud.func.id == nom
        for noeud in ast.walk(arbre)
    )


def memes_messages(lignes, attendus):
    return [simplifie(ligne) for ligne in lignes] == [simplifie(attendu) for attendu in attendus]


def test_definit_saluer(code):
    arbre = lire(code)
    fonctions = [n for n in ast.walk(arbre) if isinstance(n, ast.FunctionDef) and n.name == "saluer"]
    assert fonctions, "Définis la fonction avec def saluer(...): puis, décalée de 4 espaces, la ligne qui affiche le message."
    parametres = fonctions[0].args
    assert len(parametres.args) == 2, "La fonction saluer reçoit deux paramètres, séparés par une virgule : le prénom, puis le salut."
    defauts = parametres.defaults
    assert defauts, 'Donne une valeur par défaut au second paramètre : salut="Bonjour".'
    assert len(defauts) == 1, "Seul le salut a une valeur par défaut : le prénom doit toujours être donné."
    assert isinstance(defauts[0], ast.Constant) and defauts[0].value == "Bonjour", 'La valeur par défaut du salut doit être "Bonjour".'


def test_affichage(code, run):
    assert appelle(lire(code), "saluer"), 'Appelle ta fonction, sans décalage, après sa définition : saluer("Léa").'
    sortie = run()
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    lignes = [ligne.strip() for ligne in sortie.strip().splitlines()]
    assert "None" not in lignes, "Ton programme affiche None : saluer affiche déjà le message elle-même, appelle-la sans print autour."
    assert memes_messages(lignes, ["Bonjour, Léa !", "Coucou, Tom !"]), f"Le programme doit afficher « Bonjour, Léa ! » puis « Coucou, Tom ! », chacun sur sa ligne. {constat(sortie)}"


REPERE = "=== essais de PyLand ==="


def test_autres_saluts(code, run):
    lire(code)
    # Le repère sépare les essais de PyLand de ce que le programme affiche lui-même.
    sortie = run(ajout=f'print("{REPERE}")\nsaluer("Zoé")\nsaluer("Max", "Bonsoir")')
    if not sortie.ok:
        detail = sortie.erreurs.strip().splitlines()[-1] if sortie.erreurs.strip() else ""
        assert False, f"Python s'est arrêté sur une erreur quand PyLand a essayé ta fonction. {detail}".strip()
    assert REPERE in sortie, "Ton programme s'est arrêté avant la fin : PyLand n'a pas pu essayer ta fonction."
    essais = sortie.split(REPERE, 1)[1]
    lignes = [ligne.strip() for ligne in essais.strip().splitlines()]
    assert lignes, "Ta fonction n'affiche rien quand on l'appelle : ici, c'est elle qui doit faire le print."
    assert memes_messages(lignes, ["Bonjour, Zoé !", "Bonsoir, Max !"]), f'PyLand a essayé saluer("Zoé") puis saluer("Max", "Bonsoir"). Ta fonction doit afficher « Bonjour, Zoé ! » puis « Bonsoir, Max ! ». {constat(essais)}'
