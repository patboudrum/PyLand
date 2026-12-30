# `code` : le texte du programme de l'élève ; `run([...])` : lance le programme en répondant
# à ses input() avec la liste donnée et renvoie ce qu'il a affiché (fournis par PyLand).
import ast

from pyland_plugin import simplifie

MAUVAIS = "Mauvais mot de passe"
BON = "Accès autorisé"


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


def test_utilise_break(code):
    arbre = lire(code)
    boucles = [noeud for noeud in ast.walk(arbre) if isinstance(noeud, ast.While)]
    assert boucles, "Utilise une boucle while True: suivie des lignes à répéter, décalées de 4 espaces."
    sort = any(isinstance(noeud, ast.Break) for boucle in boucles for noeud in ast.walk(boucle))
    assert sort, "Sors de la boucle avec break, placé dans un if quand le mot de passe est le bon."


def essaie(run, reponses):
    texte = ", ".join(reponses)
    sortie = run(reponses, delai=3)
    if not sortie.ok and "EOFError" in sortie.erreurs:
        assert False, f"Ton programme redemande le mot de passe alors que l'utilisateur a déjà tapé « python » (réponses : {texte}). Dans ce cas, il doit sortir de la boucle avec break."
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond {texte}. Exécute-le et lis le message."
    erreurs = len(reponses) - 1
    affiche = simplifie(sortie)
    lignes = affiche.strip().splitlines()
    # La ponctuation autour du message est libre (« Accès autorisé. » convient).
    fini = bool(lignes) and simplifie(BON) in lignes[-1] and affiche.count(simplifie(BON)) == 1
    assert fini, f"Avec les réponses {texte}, le programme doit finir en affichant une fois « {BON} ». {constat(sortie)}"
    compte = affiche.count(simplifie(MAUVAIS))
    assert compte == erreurs, f"Avec les réponses {texte}, « {MAUVAIS} » doit être affiché {erreurs} fois, et ton programme l'affiche {compte} fois."


def test_premier_coup(run):
    essaie(run, ["python"])


def test_plusieurs_essais(run):
    essaie(run, ["chat", "1234", "python"])
    essaie(run, ["Python", "python"])
