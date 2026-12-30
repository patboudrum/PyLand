# `code` : le texte du programme de l'élève ; `run(avant="...")` : lance le programme après avoir
# exécuté ces lignes, et renvoie ce qu'il a affiché (fournis par PyLand).
import ast
import re

PRENOMS = ["Léa", "Tom", "Zoé"]

# Remplace le hasard : le vrai outil est d'abord appelé (pour garder ses erreurs), puis le tirage est
# noté dans la sortie d'erreur et le résultat voulu par le test est renvoyé.
HASARD = """
import random, sys
vrai_randint, vrai_choice = random.randint, random.choice

def randint(a, b):
    vrai_randint(a, b)
    print("TIRAGE", a, b, file=sys.stderr)
    return {de}

def choice(seq):
    vrai_choice(seq)
    print("CHOIX", list(seq), file=sys.stderr)
    return seq[{position} % len(seq)]

random.randint, random.choice = randint, choice
"""

ESSAIS = [(4, 1), (2, 2), (6, 0)]  # (nombre donné par le dé, position du prénom tiré)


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


def lancer(run, de, position):
    sortie = run(avant=HASARD.format(de=de, position=position))
    if not sortie.ok and "NameError" in sortie.erreurs and re.search(r"'(random|randint|choice)'", sortie.erreurs):
        assert False, "Python ne connaît pas encore cet outil : écris import random tout en haut, puis random.randint(...) et random.choice(...)."
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    return sortie


def test_importe(code):
    arbre = lire(code)
    importe = any(
        (isinstance(noeud, ast.Import) and any(nom.name == "random" for nom in noeud.names))
        or (isinstance(noeud, ast.ImportFrom) and noeud.module == "random")
        for noeud in ast.walk(arbre)
    )
    assert importe, "Écris import random tout en haut de ton programme."


def test_de(run):
    for de, position in ESSAIS:
        sortie = lancer(run, de, position)
        tirages = re.findall(r"^TIRAGE (\S+) (\S+)$", sortie.erreurs, flags=re.MULTILINE)
        assert tirages, "Lance le dé avec random.randint(1, 6)."
        assert ("1", "6") in tirages, f"Un dé donne un nombre de 1 à 6 : écris random.randint(1, 6). Pour l'instant, tu tires un nombre de {tirages[0][0]} à {tirages[0][1]}."
        assert str(de) in re.findall(r"\d+", sortie), f"Quand le dé tombe sur {de}, le programme doit afficher {de}. {constat(sortie)}"


def test_prenom(run):
    for de, position in ESSAIS:
        sortie = lancer(run, de, position)
        choix = re.findall(r"^CHOIX (.*)$", sortie.erreurs, flags=re.MULTILINE)
        assert choix, "Tire le prénom avec random.choice(prenoms)."
        assert str(PRENOMS) in choix, f"Le tirage doit se faire dans la liste prenoms, avec ses trois prénoms : random.choice(prenoms). Pour l'instant, il se fait dans {choix[0][:80]}."
        gagnant = PRENOMS[position]
        assert gagnant in sortie, f"Quand le sort désigne {gagnant}, le programme doit afficher {gagnant}. {constat(sortie)}"
        assert not any(p in sortie for p in PRENOMS if p != gagnant), f"Affiche seulement le prénom tiré au sort (ici {gagnant}), sans les autres. {constat(sortie)}"
