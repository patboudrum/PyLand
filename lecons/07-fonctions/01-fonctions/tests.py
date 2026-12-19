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


def fonction_carre(arbre):
    for noeud in ast.walk(arbre):
        if isinstance(noeud, ast.FunctionDef) and noeud.name == "carre":
            return noeud
    return None


def test_definit_carre(code):
    arbre = lire(code)
    fonction = fonction_carre(arbre)
    assert fonction is not None, "Définis la fonction avec def carre(nombre): puis, décalé de 4 espaces, le calcul à renvoyer."
    assert len(fonction.args.args) == 1, "La fonction carre reçoit un seul paramètre : le nombre. Écris def carre(nombre):"
    renvoie = any(isinstance(noeud, ast.Return) and noeud.value is not None for noeud in ast.walk(fonction))
    assert renvoie, "La fonction doit renvoyer son résultat avec return (par exemple return nombre * nombre)."


ESSAIS = [(5, 25), (12, 144), (-3, 9), (0, 0)]
REPERE = "=== essais de PyLand ==="


def test_carre_renvoie(code, run):
    lire(code)
    # PyLand ajoute ces lignes à la fin du programme : elles affichent ce que renvoie carre.
    # Le repère les sépare de ce que le programme de l'élève affiche lui-même.
    ajout = f'print("{REPERE}")\n' + "\n".join(f"print(carre({n}))" for n, _ in ESSAIS)
    sortie = run(ajout=ajout)
    if not sortie.ok:
        detail = sortie.erreurs.strip().splitlines()[-1] if sortie.erreurs.strip() else ""
        assert False, f"Python s'est arrêté sur une erreur quand PyLand a essayé ta fonction. {detail}".strip()
    assert REPERE in sortie, "Ton programme s'est arrêté avant la fin : PyLand n'a pas pu essayer ta fonction."
    obtenus = [ligne.strip() for ligne in sortie.split(REPERE, 1)[1].strip().splitlines()]
    assert "None" not in obtenus, "Ta fonction ne renvoie rien (None) : utilise return pour renvoyer le résultat, et non print pour l'afficher."
    attendus = [str(resultat) for _, resultat in ESSAIS]
    assert len(obtenus) == len(attendus), "Ta fonction ne doit rien afficher elle-même : elle renvoie son résultat avec return, et c'est print(carre(...)) qui l'affiche."
    for (n, resultat), obtenu in zip(ESSAIS, obtenus):
        assert obtenu == str(resultat), f"carre({n}) doit renvoyer {resultat}, mais ta fonction donne « {obtenu} »."


def test_affiche_carre_de_8(code, run):
    arbre = lire(code)
    appels = [
        noeud
        for noeud in ast.walk(arbre)
        if isinstance(noeud, ast.Call) and isinstance(noeud.func, ast.Name) and noeud.func.id == "carre"
    ]
    assert appels, "Appelle ta fonction dans le programme : carre(8) (écrit sans décalage, après la définition)."
    sortie = run()
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    lignes = sortie.strip().splitlines()
    assert lignes and lignes[-1].strip() == "64", f"Le programme doit afficher le carré de 8, soit 64. {constat(sortie)}"
