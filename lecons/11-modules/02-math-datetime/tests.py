# `code` : le texte du programme de l'élève ; `run([...])` : lance le programme en répondant à ses
# input() avec la liste donnée et renvoie ce qu'il a affiché (fournis par PyLand).
import ast
import re

JOURS = 14


def lire(code):
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
    assert arbre is not None, "Ton programme contient une erreur : exécute-le pour la voir."
    return arbre


def constat(sortie):
    affiche = sortie.strip()
    return f"Il affiche : « {affiche[:160]} »." if affiche else "Il n'affiche rien pour l'instant."


def lancer(run, surface):
    sortie = run([surface])
    if not sortie.ok and "NameError" in sortie.erreurs:
        for nom, ligne in (("math", "import math"), ("ceil", "import math, puis math.ceil(...)"), ("date", "from datetime import date"), ("datetime", "from datetime import date")):
            assert f"name '{nom}' is not defined" not in sortie.erreurs, f"Python ne connaît pas {nom} : écris {ligne} (l'import se place tout en haut)."
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond « {surface} ». Exécute-le et lis le message."
    return sortie


def nombres(sortie):
    return re.findall(r"-?\d+(?:\.\d+)?", sortie)


def utilise(arbre, nom):
    """Vrai si le programme écrit `nom` ou `module.nom` (ailleurs que dans une ligne d'import)."""
    return any(
        (isinstance(noeud, ast.Name) and noeud.id == nom) or (isinstance(noeud, ast.Attribute) and noeud.attr == nom)
        for noeud in ast.walk(arbre)
    )


def test_utilise_les_modules(code):
    arbre = lire(code)
    assert utilise(arbre, "ceil"), "Arrondis au-dessus avec math.ceil(...), après avoir écrit import math en haut."
    assert utilise(arbre, "date") or utilise(arbre, "datetime"), "Crée les deux dates avec date(année, mois, jour), après avoir écrit from datetime import date en haut."
    assert utilise(arbre, "days"), "Soustrais les deux dates, puis prends le nombre de jours du résultat avec .days : Python fait le calcul pour toi."


def test_pots(run):
    for surface, pots in (("47", 5), ("40", 4), ("101", 11)):
        sortie = lancer(run, surface)
        trouves = nombres(sortie)
        assert trouves, "Ton programme n'affiche aucun nombre pour l'instant : affiche le nombre de pots."
        assert str(pots) in trouves, f"Pour {surface} m², il faut {pots} pots de 10 m² : le résultat de math.ceil(surface / 10). {constat(sortie)}"


def test_jours(run):
    sortie = lancer(run, "47")
    trouves = nombres(sortie)
    assert f"-{JOURS}" not in trouves, "Le nombre de jours est négatif : soustrais dans l'autre sens, la date la plus récente d'abord."
    assert "0:00:00" not in sortie, f"C'est la bonne idée, mais tu affiches toute la durée. Ajoute .days pour n'avoir que le nombre de jours. {constat(sortie)}"
    assert str(JOURS) in trouves, f"Il y a {JOURS} jours entre le 20 décembre 2026 et le 3 janvier 2027. Vérifie tes deux dates : date(année, mois, jour). {constat(sortie)}"
