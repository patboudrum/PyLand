# `code` : le texte du programme de l'élève ; `run([...])` : lance le programme en répondant à ses
# input() avec la liste donnée et renvoie ce qu'il a affiché (fournis par PyLand).
import ast
import re

from pyland_plugin import simplifie

PAS_UN_NOMBRE = "Ce n'est pas un nombre"
LIMITES = "La note va de 0 à 20"
ENREGISTREE = "Note enregistrée"


def lire(code):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    return arbre


def constat(sortie):
    affiche = sortie.strip()
    return f"Il affiche : « {affiche[:200]} »." if affiche else "Il n'affiche rien pour l'instant."


def est_entier(reponse):
    try:
        int(reponse)
    except ValueError:
        return False
    return True


def verifie(run, reponses):
    """Donne ces réponses (la dernière est la seule bonne) et contrôle les messages, dans l'ordre."""
    texte = ", ".join(f"« {r} »" for r in reponses)
    sortie = run(reponses, delai=3)
    if not sortie.ok and re.search(r"^ValueError:", sortie.erreurs, flags=re.MULTILINE):
        assert False, f"Avec {texte}, le programme s'arrête encore sur une ValueError. Mets la question dans le bloc try, et prévois l'erreur avec except ValueError:."
    if not sortie.ok and "EOFError" in sortie.erreurs:
        assert False, f"Avec {texte}, le programme redemande encore une note après « {reponses[-1]} », qui convient pourtant. Sors de la boucle avec break. {constat(sortie)}"
    assert sortie.ok, f"Ton programme s'arrête sur une erreur avec {texte}. Exécute-le et lis le message."

    messages = [PAS_UN_NOMBRE, LIMITES, ENREGISTREE]
    motif = "|".join(simplifie(m) for m in messages)
    trouve = re.findall(motif, simplifie(sortie))
    attendu = [LIMITES if est_entier(r) else PAS_UN_NOMBRE for r in reponses[:-1]] + [ENREGISTREE]
    assert trouve == [simplifie(m) for m in attendu], f"Avec {texte}, le programme doit afficher : {', puis '.join(f'« {m} »' for m in attendu)}. {constat(sortie)}"

    fin = simplifie(sortie).rsplit(simplifie(ENREGISTREE), 1)[1]
    assert re.findall(r"\d+", fin) == [reponses[-1]], f"Avec {texte}, la note enregistrée doit être {reponses[-1]}. {constat(sortie)}"


def test_utilise_les_outils(code):
    arbre = lire(code)
    assert any(isinstance(noeud, ast.While) for noeud in ast.walk(arbre)), "Utilise une boucle while True: pour redemander la note."
    blocs = [noeud for noeud in ast.walk(arbre) if isinstance(noeud, ast.ExceptHandler)]
    assert blocs, "Mets la question dans un bloc try:, suivi de except ValueError:."
    assert all(bloc.type is not None for bloc in blocs), "Donne le nom de l'erreur prévue : except ValueError: et non except: tout seul, qui cacherait aussi tes fautes de frappe."
    noms = {noeud.id for bloc in blocs for noeud in ast.walk(bloc.type) if isinstance(noeud, ast.Name)}
    assert "ValueError" in noms, "Prévois une réponse qui n'est pas un nombre avec except ValueError:."


def test_bonne_note(run):
    for note in ("12", "0", "20"):
        verifie(run, [note])


def test_pas_un_nombre(run):
    verifie(run, ["douze", "12"])
    verifie(run, ["", "abc", "7"])


def test_hors_limites(run):
    verifie(run, ["25", "12"])
    verifie(run, ["-1", "21", "15"])
    verifie(run, ["douze", "25", "dix", "10"])
