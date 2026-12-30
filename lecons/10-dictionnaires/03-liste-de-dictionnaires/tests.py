# `code` : le texte du programme de l'élève ; `run(...)` : lance le programme et renvoie ce qu'il a
# affiché ; `run(ajout="...")` ajoute des lignes à la fin du programme avant de le lancer
# (fournis par PyLand).
import ast

from pyland_plugin import simplifie

DEPART = [{"nom": "Léa", "score": 12}, {"nom": "Tom", "score": 7}, {"nom": "Zoé", "score": 15}]
MAX = {"nom": "Max", "score": 10}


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
    if not sortie.ok and "KeyError" in sortie.erreurs:
        assert False, "Python ne trouve pas une clé : chaque joueur doit avoir exactement les clés « nom » et « score », en minuscules."
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    return sortie


def test_ajoute_max(code, run):
    lire(code)
    lignes = lancer(run, ajout="print()\nprint(joueurs)").strip().splitlines()
    try:
        joueurs = ast.literal_eval(lignes[-1])
    except (ValueError, SyntaxError, IndexError):
        joueurs = None
    assert isinstance(joueurs, list), "La variable joueurs doit rester une liste : écris joueurs.append(...) tout seul sur sa ligne, sans « joueurs = » devant."
    ajoutes = [joueur for joueur in joueurs if joueur not in DEPART]
    assert ajoutes, 'Ajoute Max avec joueurs.append({"nom": "Max", "score": 10}).'
    assert all(isinstance(joueur, dict) for joueur in ajoutes), "Max doit être un dictionnaire, entre accolades, comme les autres joueurs."
    assert ajoutes == [MAX], f'Il faut ajouter un seul joueur : {{"nom": "Max", "score": 10}} (10 est un nombre, sans guillemets). Tu as ajouté : {str(ajoutes)[1:-1]}.'
    assert len(joueurs) == 4, "Garde les trois joueurs de départ et ajoute seulement Max."


def test_boucle_et_condition(code):
    arbre = lire(code)
    boucles = [noeud for noeud in ast.walk(arbre) if isinstance(noeud, (ast.For, ast.ListComp))]
    assert boucles, "Parcours la liste avec une boucle : for joueur in joueurs: suivi des lignes décalées de 4 espaces."
    choisit = any(isinstance(n, ast.If) or (isinstance(n, ast.comprehension) and n.ifs) for b in boucles for n in ast.walk(b))
    assert choisit, 'Dans la boucle, choisis les joueurs avec if joueur["score"] >= 10:.'


def test_affichage(run):
    sortie = lancer(run)
    assert sortie.strip(), "Ton programme n'affiche rien pour l'instant : parcours la liste et affiche les joueurs qui ont au moins 10 points."
    assert "{" not in sortie, 'Affiche le nom et le score, pas le dictionnaire entier : joueur["nom"] et joueur["score"].'
    lignes = simplifie(sortie).splitlines()
    assert not any(ligne.startswith("tom") for ligne in lignes), f"Tom n'a que 7 points : il ne doit pas être affiché. {constat(sortie)}"
    assert any(ligne.startswith("max") for ligne in lignes), f"Max a 10 points et doit être affiché : ajoute-le avant la boucle, et écris >= 10 (« au moins 10 »), pas > 10. {constat(sortie)}"
    assert lignes == ["lea 12", "zoe 15", "max 10"], f"Le programme doit afficher « Léa : 12 », « Zoé : 15 » puis « Max : 10 », un joueur par ligne. {constat(sortie)}"
