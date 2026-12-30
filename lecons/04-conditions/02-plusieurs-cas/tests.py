# `code` : le texte du programme de l'élève ; `run([...])` : lance le programme en répondant
# à ses input() avec la liste donnée et renvoie ce qu'il a affiché (fournis par PyLand).
import ast

from pyland_plugin import simplifie

INVALIDE = "Note invalide"
# « Très bien » avant « Bien » : une ligne qui finit par « très bien » finit aussi par « bien ».
MENTIONS = ["Très bien", "Bien", "Passable", "Insuffisant", INVALIDE]


def mention_attendue(note):
    if note < 0 or note > 20:
        return INVALIDE
    if note >= 16:
        return "Très bien"
    if note >= 12:
        return "Bien"
    if note >= 10:
        return "Passable"
    return "Insuffisant"


def test_utilise_elif(code):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    # Un elif est un if placé dans le « sinon » d'un autre if.
    elif_present = any(
        isinstance(noeud, ast.If)
        and len(noeud.orelse) == 1
        and isinstance(noeud.orelse[0], ast.If)
        for noeud in ast.walk(arbre)
    )
    assert elif_present, "Utilise elif pour enchaîner les cas : if ... elif ... elif ... else."


def mention_finale(ligne):
    """La mention sur laquelle se termine la ligne, ou None."""
    return next((m for m in MENTIONS if simplifie(ligne).endswith(simplifie(m))), None)


def verifie(run, note):
    attendu = mention_attendue(note)
    sortie = run([str(note)])
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond {note}. Exécute-le, réponds dans le champ de saisie et lis le message."
    lignes = sortie.strip().splitlines()
    derniere = lignes[-1] if lignes else ""
    constat = f"Il affiche : « {sortie.strip()[:120]} »." if lignes else "Il n'affiche rien pour l'instant."
    # La question posée par input() se retrouve devant la mention : on regarde la fin de la ligne.
    assert mention_finale(derniere) == attendu, f"Pour la note {note}, le programme doit afficher « {attendu} ». {constat}"
    # Une seule mention : aucune autre ne doit apparaître.
    autres = [ligne for ligne in lignes[:-1] if mention_finale(ligne)]
    assert not autres, f"Pour la note {note}, le programme doit afficher une seule mention (« {attendu} »). {constat}"


def test_mentions(run):
    for note in (20, 16, 15, 12, 11, 10, 9, 0):
        verifie(run, note)


def test_note_invalide(run):
    for note in (21, 25, -1, -10):
        verifie(run, note)
