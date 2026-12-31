# `code` : le texte du programme de l'élève ; `run([...], avant="...")` : exécute d'abord les lignes
# de `avant`, puis le programme, en répondant à ses input() avec la liste donnée ; renvoie ce qu'il
# a affiché (fournis par PyLand).
# Projet en étapes : chaque partie se termine par le nombre secret, dès la première étape. Un
# programme qui ne pose qu'une question n'est pas gêné par les réponses en trop.
import ast
import re

SECRET = 7

# Remplace input() : après chaque réponse, un repère est affiché. On sait ainsi ce que le programme
# affiche entre une réponse et la suivante (la question suivante comprise).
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
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    return arbre


def constat(texte):
    affiche = " / ".join(ligne.strip() for ligne in texte.splitlines() if ligne.strip())
    return f"Il affiche : « {affiche[:160]} »." if affiche else "Il n'affiche rien."


def jouer(code, run, propositions):
    """Fait jouer une partie ; renvoie ce qui est affiché après chaque proposition."""
    lire(code)
    texte = ", ".join(str(p) for p in propositions)
    sortie = run([str(p) for p in propositions], delai=3, avant=REPERES)
    if not sortie.ok:
        assert "EOFError" not in sortie.erreurs, f"Ton programme redemande un nombre alors que le secret est déjà trouvé (propositions : {texte}). Après « Bravo », il doit s'arrêter."
        assert "'str' and 'int'" not in sortie.erreurs and "'int' and 'str'" not in sortie.erreurs, "Convertis chaque proposition en nombre avec int(...), sinon on ne peut pas la comparer au secret."
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on propose {texte}. Exécute-le, réponds dans le champ de saisie et lis le message."
    suites = sortie.split("@@PYLAND@@")[1:]
    assert suites, "Ton programme ne demande rien pour l'instant : demande un nombre avec int(input(...))."
    return suites


def attendue(proposition):
    if proposition == SECRET:
        return "Bravo"
    return "Trop petit" if proposition < SECRET else "Trop grand"


def verifie_reponse(suite, proposition):
    attendu = attendue(proposition)
    trouve = [mot.capitalize() for mot in re.findall(r"trop petit|trop grand|bravo", suite, flags=re.IGNORECASE)]
    assert trouve == [attendu], f"Pour la proposition {proposition}, le programme doit répondre « {attendu} », une seule fois et sans autre réponse. {constat(suite)}"


def premiere_reponse(code, run, proposition):
    partie = [proposition] if proposition == SECRET else [proposition, SECRET]
    verifie_reponse(jouer(code, run, partie)[0], proposition)


def test_trop_petit(code, run):
    premiere_reponse(code, run, 3)
    premiere_reponse(code, run, 6)


def test_trop_grand(code, run):
    premiere_reponse(code, run, 10)
    premiere_reponse(code, run, 8)


def test_bravo(code, run):
    premiere_reponse(code, run, SECRET)


def test_utilise_while(code):
    assert any(isinstance(noeud, ast.While) for noeud in ast.walk(lire(code))), "Utilise une boucle while : le jeu continue tant que le nombre secret n'est pas trouvé."


def test_partie(code, run):
    for propositions in ([3, 10, 7], [9, 8, 5, 6, 7]):
        suites = jouer(code, run, propositions)
        assert len(suites) == len(propositions), f"Le programme s'arrête trop tôt, juste après la proposition {propositions[len(suites) - 1]}. Il doit redemander un nombre jusqu'à ce qu'on trouve {SECRET}."
        for suite, proposition in zip(suites, propositions):
            verifie_reponse(suite, proposition)


def test_nombre_essais(code, run):
    for propositions in ([7], [3, 10, 7], [1, 2, 3, 4, 5, 6, 7]):
        texte = ", ".join(str(p) for p in propositions)
        suites = jouer(code, run, propositions)
        nombres = re.findall(r"-?\d+", suites[-1])
        assert nombres, f"Ton programme n'annonce aucun nombre d'essais quand on propose {texte}. Avec « Bravo », affiche combien d'essais il a fallu."
        attendu = len(propositions)
        assert nombres[-1] == str(attendu), f"Avec les propositions {texte}, il faut annoncer {attendu} essai{'s' if attendu > 1 else ''}, mais ton programme annonce « {nombres[-1]} »."
