# `code` : le texte du programme de l'élève ; `run([...], avant="...")` : exécute d'abord les lignes
# de `avant`, puis le programme, en répondant à ses input() avec la liste donnée ; renvoie ce qu'il
# a affiché (fournis par PyLand).
import ast
import re

# Remplace le hasard : le vrai outil est d'abord appelé (pour garder ses erreurs), puis le tirage est
# noté dans la sortie d'erreur et le secret voulu par le test est renvoyé.
HASARD = """
import random, sys
vrai_randint, vrai_randrange = random.randint, random.randrange

def randint(a, b):
    vrai_randint(a, b)
    print("TIRAGE", a, b, file=sys.stderr)
    return {secret}

def randrange(debut, fin=None):
    if fin is None:
        debut, fin = 0, debut
    vrai_randrange(debut, fin)
    print("TIRAGE", debut, fin - 1, file=sys.stderr)
    return {secret}

random.randint, random.randrange = randint, randrange
"""


def lire(code):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    return arbre


def jouer(run, secret, propositions):
    """Fait jouer une partie et renvoie ce que le programme a affiché, et les tirages qu'il a faits."""
    texte = ", ".join(str(p) for p in propositions)
    sortie = run([str(p) for p in propositions], delai=3, avant=HASARD.format(secret=secret))
    if not sortie.ok and re.search(r"name '(random|randint)' is not defined", sortie.erreurs):
        assert False, "Python ne connaît pas encore cet outil : écris import random tout en haut, puis random.randint(1, 100)."
    tirages = re.findall(r"^TIRAGE (\S+) (\S+)$", sortie.erreurs, flags=re.MULTILINE)
    assert tirages or not sortie.ok, "Le secret doit être tiré au hasard : écris secret = random.randint(1, 100), avant la boucle."
    if not sortie.ok and "EOFError" in sortie.erreurs:
        assert tirages, "Le secret doit être tiré au hasard : écris secret = random.randint(1, 100), avant la boucle."
        assert False, f"Quand le secret est {secret}, ton programme redemande un nombre alors qu'il est déjà trouvé (propositions : {texte}). Après « Bravo », il doit s'arrêter."
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on propose {texte}. Exécute-le, réponds dans le champ de saisie et lis le message."
    return texte, sortie, tirages


def test_secret_au_hasard(code, run):
    lire(code)
    _, _, tirages = jouer(run, 42, [50, 25, 42])
    assert len(tirages) == 1, f"Ton programme tire un nombre au hasard {len(tirages)} fois dans la même partie : le secret change en cours de jeu. Tire-le une seule fois, avant la boucle."
    assert tirages == [("1", "100")], f"Le secret doit aller de 1 à 100 : random.randint(1, 100). Pour l'instant, il va de {tirages[0][0]} à {tirages[0][1]}."


def verifie_reponses(run, secret, propositions):
    texte, sortie, _ = jouer(run, secret, propositions)
    attendu = ["Trop petit" if p < secret else "Trop grand" for p in propositions[:-1]] + ["Bravo"]
    trouve = [mot.capitalize() for mot in re.findall(r"trop petit|trop grand|bravo", sortie, flags=re.IGNORECASE)]
    constat = f"Il affiche : « {sortie.strip()[:200]} »." if sortie.strip() else "Il n'affiche rien pour l'instant."
    assert trouve == attendu, f"Quand le secret est {secret}, avec les propositions {texte}, le programme doit répondre : {', '.join(attendu)} (dans cet ordre, une réponse par proposition). {constat}"


def test_reponses(run):
    verifie_reponses(run, 42, [50, 25, 42])
    verifie_reponses(run, 7, [7])
    verifie_reponses(run, 100, [1, 99, 100])


def verifie_essais(run, secret, propositions):
    texte, sortie, _ = jouer(run, secret, propositions)
    nombres = re.findall(r"-?\d+", sortie[sortie.lower().rfind("bravo") :]) if "bravo" in sortie.lower() else []
    assert nombres, "Ton programme n'annonce aucun nombre d'essais. Après « Bravo », affiche combien d'essais il a fallu."
    attendu = str(len(propositions))
    assert attendu in nombres, f"Quand le secret est {secret}, avec les propositions {texte}, il faut annoncer {attendu} essai{'s' if len(propositions) > 1 else ''}, mais ton programme annonce « {nombres[-1]} »."


def test_nombre_essais(run):
    verifie_essais(run, 42, [50, 25, 42])
    verifie_essais(run, 7, [7])
    verifie_essais(run, 60, [10, 20, 30, 90, 60])
