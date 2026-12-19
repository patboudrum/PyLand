# `code` : le texte du programme de l'élève ; `run([...])` : lance le programme en répondant
# à ses input() avec la liste donnée et renvoie ce qu'il a affiché (fournis par PyLand).
import ast
import re

SECRET = 7
MOTS = {"petit": "Trop petit", "grand": "Trop grand", "bravo": "Bravo"}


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


def test_utilise_les_outils(code):
    arbre = lire(code)
    assert any(isinstance(noeud, ast.While) for noeud in ast.walk(arbre)), "Utilise une boucle while : le jeu continue tant que le nombre secret n'est pas trouvé."
    assert any(isinstance(noeud, ast.If) for noeud in ast.walk(arbre)), "Utilise if (et else ou elif) pour répondre « Trop petit » ou « Trop grand »."
    assert appelle(arbre, "input"), "Demande les propositions avec input(...)."
    assert appelle(arbre, "int"), "Convertis chaque proposition en nombre avec int(...), sinon on ne peut pas la comparer au secret."


def jouer(run, propositions):
    """Fait jouer une partie et renvoie ce que le programme a affiché."""
    texte = ", ".join(str(p) for p in propositions)
    sortie = run([str(p) for p in propositions], delai=3)
    if not sortie.ok and "EOFError" in sortie.erreurs:
        assert False, f"Ton programme redemande un nombre alors que le secret est déjà trouvé (propositions : {texte}). Après « Bravo », il doit s'arrêter."
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on propose {texte}. Exécute-le, réponds dans le champ de saisie et lis le message."
    return texte, sortie


def verifie_reponses(run, propositions):
    texte, sortie = jouer(run, propositions)
    attendu = [MOTS["petit"] if p < SECRET else MOTS["grand"] for p in propositions[:-1]] + [MOTS["bravo"]]
    trouve = [mot.capitalize() for mot in re.findall(r"trop petit|trop grand|bravo", sortie, flags=re.IGNORECASE)]
    attendu_normalise = [mot.capitalize() for mot in attendu]
    constat = f"Il affiche : « {sortie.strip()[:200]} »." if sortie.strip() else "Il n'affiche rien pour l'instant."
    assert trouve == attendu_normalise, f"Avec les propositions {texte}, le programme doit répondre : {', '.join(attendu)} (dans cet ordre, une réponse par proposition). {constat}"


def test_reponses(run):
    verifie_reponses(run, [7])
    verifie_reponses(run, [3, 10, 7])
    verifie_reponses(run, [9, 8, 5, 6, 7])


def verifie_essais(run, propositions):
    texte, sortie = jouer(run, propositions)
    nombres = re.findall(r"-?\d+", sortie)
    assert nombres, f"Ton programme n'annonce aucun nombre d'essais quand on propose {texte}. Après « Bravo », affiche combien d'essais il a fallu."
    attendu = len(propositions)
    assert nombres[-1] == str(attendu), f"Avec les propositions {texte}, il faut annoncer {attendu} essai{'s' if attendu > 1 else ''}, mais ton programme annonce « {nombres[-1]} »."


def test_nombre_essais(run):
    verifie_essais(run, [7])
    verifie_essais(run, [3, 10, 7])
    verifie_essais(run, [1, 2, 3, 4, 5, 6, 7])
