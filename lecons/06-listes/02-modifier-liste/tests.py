# `code` : le texte du programme de l'élève ; `run(...)` : lance le programme et renvoie ce qu'il a
# affiché ; `run(ajout="...")` ajoute des lignes à la fin du programme avant de le lancer
# (fournis par PyLand).
import ast
import re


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


def appelle(arbre, nom):
    return any(
        isinstance(noeud, ast.Call) and isinstance(noeud.func, ast.Name) and noeud.func.id == nom
        for noeud in ast.walk(arbre)
    )


def lancer(run, **options):
    sortie = run(**options)
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    return sortie


def test_remplace_et_retire(code, run):
    arbre = lire(code)
    remplace = any(
        isinstance(noeud, ast.Assign) and any(isinstance(cible, ast.Subscript) for cible in noeud.targets)
        for noeud in ast.walk(arbre)
    )
    assert remplace, "Remplace la première note avec notes[0] = 14 : garde la liste de départ et modifie-la."
    retire = any(
        isinstance(noeud, ast.Delete) or (isinstance(noeud, ast.Attribute) and noeud.attr in ("remove", "pop"))
        for noeud in ast.walk(arbre)
    )
    assert retire, "Retire la note 7 avec notes.remove(7)."
    lignes = lancer(run, ajout="print()\nprint(notes)").strip().splitlines()
    liste = lignes[-1]
    assert liste != "None", "La variable notes ne contient plus de liste (None) : écris notes.sort() tout seul sur sa ligne, sans « notes = » devant."
    nombres = sorted(int(n) for n in re.findall(r"-?\d+", liste))
    assert nombres == [10, 14, 15], f"À la fin, la liste notes doit contenir 10, 14 et 15. Elle contient : {liste}."


def test_triee_et_affichee(run):
    lignes = lancer(run).strip().splitlines()
    premiere = lignes[0].strip() if lignes else ""
    assert premiere != "None", "sort() trie la liste sur place et ne renvoie rien : écris d'abord notes.sort() tout seul sur sa ligne, puis print(notes)."
    assert premiere == "[10, 14, 15]", f"Le premier affichage doit être la liste triée : [10, 14, 15]. Ton programme affiche d'abord : « {premiere or 'rien'} »."


def test_meilleure_et_moyenne(code, run):
    arbre = lire(code)
    assert appelle(arbre, "max"), "Trouve la meilleure note avec max(notes) : n'écris pas le nombre à la main."
    assert appelle(arbre, "sum") and appelle(arbre, "len"), "Calcule la moyenne avec sum(notes) / len(notes)."
    sortie = lancer(run)
    nombres = [re.findall(r"-?\d+(?:\.\d+)?", ligne) for ligne in sortie.strip().splitlines()]
    assert len(nombres) >= 3, f"Après la liste, affiche la meilleure note, puis la moyenne, chacune sur sa ligne. {constat(sortie)}"
    assert nombres[-2][-1:] == ["15"], f"L'avant-dernière ligne doit donner la meilleure note, 15. {constat(sortie)}"
    assert nombres[-1] and float(nombres[-1][-1]) == 13, f"La dernière ligne doit donner la moyenne, 13.0 : la somme des notes divisée par leur nombre, une fois la liste modifiée. {constat(sortie)}"
