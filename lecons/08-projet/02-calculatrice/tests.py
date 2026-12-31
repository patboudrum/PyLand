# `run([...], avant="...")` : exécute d'abord les lignes de `avant`, puis le programme de l'élève, en
# répondant à ses input() avec la liste donnée ; renvoie ce qu'il a affiché (fourni par PyLand).
# Projet en étapes : toutes les réponses, jusqu'à « fin », sont données dès la première étape. Un
# programme qui pose moins de questions n'est pas gêné par les réponses en trop.
import re

from pyland_plugin import simplifie

ZERO, INCONNUE, FIN = "Division par zéro impossible", "Opération inconnue", "Au revoir"
ORDRE = "Pose les questions dans cet ordre : premier nombre, deuxième nombre, opération, puis (à l'étape 4) continuer ou « fin »."
NOMS = {"+": "l'addition", "-": "la soustraction", "*": "la multiplication", "/": "la division"}

# Remplace input() : après chaque réponse, un repère est affiché. On sait ainsi ce que le programme
# affiche entre une réponse et la suivante. La question n'est pas affichée : un nombre écrit dans
# une question (« Nombre 1 ? ») ne doit pas passer pour un résultat.
REPERES = """
import builtins
vrai_input = builtins.input

def input(question=""):
    reponse = vrai_input()
    print("@@PYLAND@@")
    return reponse

builtins.input = input
"""


def cite(reponses):
    return ", ".join(f"« {r} »" if r else "Entrée" for r in reponses)


def utiliser(run, reponses):
    """Utilise la calculatrice ; renvoie la liste de ce qui est affiché après chaque réponse."""
    sortie = run(reponses, delai=3, avant=REPERES)
    erreurs = sortie.erreurs
    if not sortie.ok:
        assert not re.search(r"^(SyntaxError|IndentationError|TabError)", erreurs, flags=re.MULTILINE), "Ton programme contient une erreur : exécute-le pour la voir."
        assert "EOFError" not in erreurs, f"Avec les réponses {cite(reponses)}, le programme attend encore une réponse après « fin », alors qu'il devrait être arrêté. {ORDRE}"
        assert "ZeroDivisionError" not in erreurs, "Ton programme s'arrête sur une ZeroDivisionError : vérifie que le deuxième nombre n'est pas 0 avant de faire la division."
        assert "invalid literal for int" not in erreurs or "." not in "".join(reponses), "int(...) refuse les nombres à virgule comme 2.5 : convertis les deux nombres avec float(...)."
        assert "could not convert string to float" not in erreurs and "invalid literal for int" not in erreurs, f"Ton programme essaie de convertir en nombre une réponse qui n'en est pas un. {ORDRE}"
    assert sortie.ok, f"Ton programme s'arrête sur une erreur avec les réponses {cite(reponses)}. Exécute-le et lis le message."
    suites = sortie.split("@@PYLAND@@")[1:]
    assert len(suites) >= 2, "Ton programme doit demander deux nombres, avec un input(...) pour chacun."
    return suites


def constat(texte):
    affiche = " / ".join(ligne.strip() for ligne in texte.splitlines() if ligne.strip())
    return f"Il affiche : « {affiche[:160]} »." if affiche else "Il n'affiche rien."


def contient(texte, message):
    return simplifie(message) in simplifie(texte)


def affiche_nombre(texte, attendu):
    return any(abs(float(n) - attendu) < 0.005 for n in re.findall(r"-?\d+(?:\.\d+)?", texte))


def resultats(a, b):
    return {"+": a + b, "-": a - b, "*": a * b, "/": a / b if b else None}


def ecrit(nombre):
    return f"{nombre:g}"


def additionne(run, a, b):
    suites = utiliser(run, [a, b, "+", "fin"])
    # À l'étape 1, la somme suit le deuxième nombre ; ensuite, elle suit le choix de l'opération.
    texte = "".join(suites[1:3])
    somme = float(a) + float(b)
    assert a + b not in texte, f"Avec {a} et {b}, ton programme affiche « {a + b} » : il colle deux textes au lieu d'additionner. Convertis chaque réponse avec float(...)."
    assert affiche_nombre(texte, somme), f"Avec {a} et {b}, l'addition doit donner {ecrit(somme)}. {constat(texte)}"


def test_addition(run):
    additionne(run, "12", "30")
    additionne(run, "7", "2")


def test_addition_virgule(run):
    additionne(run, "2.5", "1.25")


def verifie_calcul(texte, a, b, operation):
    """Le résultat de l'opération est affiché, et celui des trois autres ne l'est pas."""
    calcul = f"{a} {operation} {b}"
    valeurs = resultats(float(a), float(b))
    attendu = valeurs[operation]
    if not affiche_nombre(texte, attendu):
        envers = resultats(float(b), float(a))[operation]
        assert not affiche_nombre(texte, envers), f"Pour {calcul}, ton programme calcule {b} {operation} {a} : mets le premier nombre en premier."
        assert operation != "/" or not affiche_nombre(texte, float(a) // float(b)), f"Pour {calcul}, il faut afficher {ecrit(attendu)}. Utilise / et non //, qui enlève les chiffres après la virgule."
        assert False, f"Pour {calcul}, le programme doit afficher {ecrit(attendu)}. {constat(texte)}"
    for autre, valeur in valeurs.items():
        assert autre == operation or not affiche_nombre(texte, valeur), f"Pour {calcul}, ton programme affiche aussi le résultat de {NOMS[autre]}. Affiche seulement celui de l'opération choisie, avec if et elif. {constat(texte)}"


def calcule(run, operation):
    for a, b in (("12", "4"), ("7", "2")):
        suites = utiliser(run, [a, b, operation, "fin"])
        assert len(suites) >= 3, "Après les deux nombres, demande l'opération avec un troisième input(...)."
        verifie_calcul("".join(suites[1:3]), a, b, operation)


def test_soustraction(run):
    calcule(run, "-")


def test_multiplication(run):
    calcule(run, "*")


def test_division(run):
    calcule(run, "/")


def apres_operation(run, a, b, operation):
    suites = utiliser(run, [a, b, operation, "fin"])
    assert len(suites) >= 3, "Après les deux nombres, demande l'opération avec un troisième input(...)."
    return suites[2]


def test_division_par_zero(run):
    texte = apres_operation(run, "5", "0", "/")
    assert contient(texte, ZERO), f"Pour 5 / 0, le programme doit afficher « {ZERO} ». {constat(texte)}"
    assert not contient(texte, INCONNUE), f"La division existe : pour 5 / 0, affiche seulement « {ZERO} ». {constat(texte)}"
    for a, b, operation in (("5", "0", "+"), ("5", "0", "*"), ("0", "5", "/"), ("12", "4", "/")):
        texte = apres_operation(run, a, b, operation)
        assert not contient(texte, ZERO), f"Le calcul {a} {operation} {b} est possible : « {ZERO} » ne doit apparaître que si l'opération est / et que le deuxième nombre est 0."


def test_operation_inconnue(run):
    for operation in ("^", "plus"):
        texte = apres_operation(run, "12", "4", operation)
        assert contient(texte, INCONNUE), f"Quand on choisit l'opération « {operation} », le programme doit afficher « {INCONNUE} ». {constat(texte)}"
        assert not any(affiche_nombre(texte, valeur) for valeur in resultats(12, 4).values()), f"L'opération « {operation} » n'existe pas : le programme ne doit afficher aucun résultat. {constat(texte)}"
    for operation in NOMS:
        texte = apres_operation(run, "12", "4", operation)
        assert not contient(texte, INCONNUE), f"L'opération « {operation} » existe, mais le programme affiche aussi « {INCONNUE} ». Utilise un seul if, puis elif pour les autres opérations, et else à la fin."


def enchaine(run, calculs):
    """Fait plusieurs calculs de suite ; renvoie ce qui est affiché après chaque choix d'opération."""
    reponses = []
    for numero, (a, b, operation) in enumerate(calculs):
        # Pour continuer : Entrée seule, puis un mot quelconque.
        reponses += [a, b, operation, "fin" if numero == len(calculs) - 1 else ("", "oui")[numero % 2]]
    suites = utiliser(run, reponses)
    assert len(suites) > 3, "Après le calcul, demande s'il faut continuer, avec un nouvel input(...)."
    if len(suites) < len(reponses):
        derniere = reponses[len(suites) - 1]
        assert False, f"Avec les réponses {cite(reponses)}, le programme s'arrête trop tôt, juste après la réponse {cite([derniere])}. Il doit recommencer jusqu'à « fin »."
    assert not contient("".join(suites[:-1]), FIN), f"« {FIN} » ne doit s'afficher qu'une fois, après la réponse « fin »."
    return suites[2::4]


def test_enchainer(run):
    calculs = [("12", "30", "+"), ("7", "2", "*"), ("9", "4", "/")]
    for texte, (a, b, operation) in zip(enchaine(run, calculs), calculs):
        verifie_calcul(texte, a, b, operation)


def test_continuer_apres_erreur(run):
    zero, inconnue, produit = enchaine(run, [("5", "0", "/"), ("12", "4", "^"), ("7", "2", "*")])
    assert contient(zero, ZERO), f"Pour 5 / 0, le programme doit afficher « {ZERO} ». {constat(zero)}"
    assert contient(inconnue, INCONNUE), f"Quand on choisit l'opération « ^ », le programme doit afficher « {INCONNUE} ». {constat(inconnue)}"
    verifie_calcul(produit, "7", "2", "*")


def test_fin(run):
    suites = utiliser(run, ["12", "30", "+", "fin"])
    assert len(suites) == 4, "Après le calcul, demande s'il faut continuer, avec un nouvel input(...)."
    assert contient(suites[3], FIN), f"Après la réponse « fin », le programme doit afficher « {FIN} ». {constat(suites[3])}"
