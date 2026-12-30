# `code` : le texte du programme de l'élève ; `run(...)` : lance le programme et renvoie ce qu'il a
# affiché ; `run(ajout="...")` ajoute des lignes à la fin du programme avant de le lancer
# (fournis par PyLand).
import ast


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


def test_entree_et_sortie(code):
    arbre = lire(code)
    fonctions = [n for n in ast.walk(arbre) if isinstance(n, ast.FunctionDef) and n.name == "ajouter_points"]
    assert fonctions, "Garde la fonction ajouter_points : c'est elle qu'il faut corriger."
    fonction = fonctions[0]
    assert len(fonction.args.args) == 2, "La fonction doit recevoir deux paramètres : def ajouter_points(score, points):"
    renvoie = any(isinstance(n, ast.Return) and n.value is not None for n in ast.walk(fonction))
    assert renvoie, "La fonction doit renvoyer le nouveau score avec return."


REPERE = "=== essais de PyLand ==="
ESSAIS = [(20, 30, 50), (0, 7, 7), (12, -4, 8)]


def test_autres_scores(code, run):
    lire(code)
    # Le repère sépare les essais de PyLand de ce que le programme affiche lui-même.
    ajout = f'print("{REPERE}")\n' + "\n".join(f"print(ajouter_points({a}, {b}))" for a, b, _ in ESSAIS)
    sortie = run(ajout=ajout)
    if not sortie.ok:
        detail = sortie.erreurs.strip().splitlines()[-1] if sortie.erreurs.strip() else ""
        assert False, f"Python s'est arrêté sur une erreur quand PyLand a essayé ta fonction. {detail}".strip()
    assert REPERE in sortie, "Ton programme s'est arrêté avant la fin : PyLand n'a pas pu essayer ta fonction."
    obtenus = [ligne.strip() for ligne in sortie.split(REPERE, 1)[1].strip().splitlines()]
    assert "None" not in obtenus, "Ta fonction ne renvoie rien (None) : utilise return pour renvoyer le nouveau score."
    assert len(obtenus) == len(ESSAIS), "La fonction ne doit rien afficher elle-même : elle renvoie le nouveau score avec return."
    for (a, b, attendu), obtenu in zip(ESSAIS, obtenus):
        assert obtenu == str(attendu), f"ajouter_points({a}, {b}) doit renvoyer {attendu}, mais ta fonction donne « {obtenu} »."


def test_affiche_15(code, run):
    arbre = lire(code)
    sortie = run()
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    lignes = sortie.strip().splitlines()
    derniere = lignes[-1].strip() if lignes else ""
    assert derniere != "10", "Le programme affiche encore 10 : range le résultat de la fonction dans score, avec score = ajouter_points(score, 5)."
    assert derniere.split()[-1:] == ["15"], f"Le programme doit afficher le nouveau score, 15. {constat(sortie)}"
    range_resultat = any(
        isinstance(n, ast.Assign)
        and any(isinstance(c, ast.Name) and c.id == "score" for c in n.targets)
        and any(
            isinstance(a, ast.Call) and isinstance(a.func, ast.Name) and a.func.id == "ajouter_points"
            for a in ast.walk(n.value)
        )
        for n in ast.walk(arbre)
    )
    assert range_resultat, "Range le résultat de la fonction dans la variable score : score = ajouter_points(score, 5)."
