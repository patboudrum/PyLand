# `code` : le texte du programme de l'élève ; `run([...], avant="...")` : exécute d'abord les lignes
# de `avant`, puis le programme, en répondant à ses input() avec la liste donnée ; renvoie ce qu'il
# a affiché (fournis par PyLand).
# Projet en étapes : ces tests décrivent le carnet terminé ; ceux d'une étape n'utilisent que les
# choix déjà écrits à ce moment-là.
import ast
import re

from pyland_plugin import simplifie

LEA, TOM = "06 12 34 56 78", "07 98 76 54 32"
AJOUTER_LEA = ["1", "Léa", LEA]
AJOUTER_TOM = ["1", "Tom", TOM]
VIDE, INTROUVABLE, INCONNU, FIN = "Le carnet est vide", "Contact introuvable", "Choix inconnu", "Au revoir"

# Remplace input() : après chaque réponse, un repère est affiché. On sait ainsi ce que le programme
# affiche entre une réponse et la suivante.
REPERES = """
import builtins
vrai_input = builtins.input

def input(question=""):
    print(question)
    reponse = vrai_input()
    print("@@PYLAND@@")
    return reponse

builtins.input = input
"""


def lire(code):
    try:
        ast.parse(code)
    except SyntaxError:
        code = None
    assert code is not None, "Ton programme contient une erreur : exécute-le pour la voir."


def cite(reponses):
    return ", ".join(f"« {r} »" for r in reponses)


def utiliser(run, reponses):
    """Utilise le carnet ; renvoie la liste de ce qui est affiché après chaque réponse."""
    sortie = run(reponses, delai=3, avant=REPERES)
    suites = sortie.split("@@PYLAND@@")[1:]
    if not sortie.ok and "EOFError" in sortie.erreurs:
        assert False, f"Avec les réponses {cite(reponses)}, le programme attend encore une réponse après le dernier « 4 », alors qu'il devrait s'arrêter. Le choix 4 fait-il un break ? Les questions sont-elles posées dans l'ordre de la consigne ?"
    if not sortie.ok and "KeyError" in sortie.erreurs:
        assert False, "Ton programme s'arrête sur une KeyError : ce nom n'est pas dans le carnet. Vérifie avant avec if nom in contacts:."
    if not sortie.ok and re.search(r"^ValueError: invalid literal for int", sortie.erreurs, flags=re.MULTILINE):
        assert False, "Ton programme s'arrête sur une ValueError : garde le choix et le téléphone en texte, sans int(...)."
    assert sortie.ok, f"Ton programme s'arrête sur une erreur avec les réponses {cite(reponses)}. Exécute-le et lis le message."
    assert suites, "Ton programme ne demande rien pour l'instant : affiche le menu et demande le choix avec input(...)."
    assert len(suites) == len(reponses), f"Le programme s'arrête trop tôt, juste après la réponse « {reponses[len(suites) - 1]} ». Après chaque action, le menu doit revenir, jusqu'au choix 4."
    return suites


def constat(suite):
    affiche = suite.strip()
    return f"À ce moment-là, il affiche : « {affiche[:160]} »." if affiche else "À ce moment-là, il n'affiche rien."


def contient(suite, message):
    return simplifie(message) in simplifie(suite)


def verifie_connu(suites, positions):
    """Après un choix valable, « Choix inconnu » ne doit pas apparaître."""
    for position, choix in positions:
        assert not contient(suites[position], INCONNU), f"Le choix {choix} existe, mais le programme affiche aussi « {INCONNU} ». Utilise un seul if, puis elif pour les autres choix, et else à la fin."


def verifie_fin(suite):
    assert contient(suite, FIN), f"Au choix 4, le programme doit afficher « {FIN} ». {constat(suite)}"


def test_quitter(code, run):
    lire(code)
    suites = utiliser(run, ["4"])
    verifie_fin(suites[0])
    verifie_connu(suites, [(0, "4")])


def test_choix_inconnu(run):
    suites = utiliser(run, ["9", "bonjour", "4"])
    for position, choix in enumerate(("9", "bonjour")):
        assert contient(suites[position], INCONNU), f"Quand on choisit « {choix} », le programme doit afficher « {INCONNU} ». {constat(suites[position])}"
    verifie_fin(suites[2])


def verifie_liste(suite, attendus):
    assert "{" not in suite, "Affiche les contacts un par ligne, avec une boucle, et non le dictionnaire entier."
    for nom, telephone in attendus.items():
        lignes = [ligne for ligne in suite.splitlines() if telephone in ligne]
        assert lignes, f"Après avoir ajouté {nom} ({telephone}), le choix 3 doit afficher ce numéro. {constat(suite)}"
        assert len(lignes) == 1, f"Le choix 3 affiche plusieurs fois le contact {nom} : une seule ligne par contact. {constat(suite)}"
        assert nom in lignes[0], f"Affiche le nom et le numéro sur la même ligne, par exemple « {nom} : {telephone} ». {constat(suite)}"
        autres = [autre for autre in attendus if autre != nom and autre in lignes[0]]
        assert not autres, f"Affiche un seul contact par ligne. {constat(suite)}"
    assert not contient(suite, VIDE), f"Le carnet contient des contacts : le programme ne doit pas afficher « {VIDE} ». {constat(suite)}"


def test_ajouter_et_afficher(run):
    suites = utiliser(run, [*AJOUTER_LEA, *AJOUTER_TOM, "3", "4"])
    verifie_liste(suites[6], {"Léa": LEA, "Tom": TOM})
    verifie_connu(suites, [(2, "1"), (6, "3")])

    suites = utiliser(run, [*AJOUTER_LEA, "1", "Léa", TOM, "3", "4"])
    assert LEA not in suites[6], f"Quand on ajoute deux fois Léa, le nouveau numéro doit remplacer l'ancien : contacts[nom] = telephone. {constat(suites[6])}"
    verifie_liste(suites[6], {"Léa": TOM})


def test_carnet_vide(run):
    suites = utiliser(run, ["3", "4"])
    assert contient(suites[0], VIDE), f"Quand il n'y a aucun contact, le choix 3 doit afficher « {VIDE} ». {constat(suites[0])}"
    verifie_connu(suites, [(0, "3")])


def test_chercher(run):
    suites = utiliser(run, [*AJOUTER_LEA, *AJOUTER_TOM, "2", "Tom", "2", "Max", "2", "Léa", "4"])
    for position, nom, telephone, autre in ((7, "Tom", TOM, LEA), (11, "Léa", LEA, TOM)):
        suite = suites[position]
        assert telephone in suite, f"Quand on cherche {nom}, le programme doit afficher son numéro, {telephone}. {constat(suite)}"
        assert autre not in suite, f"Quand on cherche {nom}, affiche seulement son numéro. {constat(suite)}"
        assert not contient(suite, INTROUVABLE), f"{nom} est dans le carnet : le programme ne doit pas afficher « {INTROUVABLE} ». {constat(suite)}"
    absent = suites[9]
    assert contient(absent, INTROUVABLE), f"Quand on cherche Max, qui n'est pas dans le carnet, le programme doit afficher « {INTROUVABLE} ». {constat(absent)}"
    assert LEA not in absent and TOM not in absent, f"Max n'est pas dans le carnet : n'affiche aucun numéro. {constat(absent)}"
    verifie_connu(suites, [(7, "2"), (9, "2")])
