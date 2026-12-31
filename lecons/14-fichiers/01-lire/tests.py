# `code` : le texte du programme de l'élève ; `run(fichiers={...})` : lance le programme dans un
# dossier neuf qui contient ces fichiers, et renvoie ce qu'il a affiché (fournis par PyLand).
import ast
import re

LISTES = [
    ["pain", "crème", "tomates", "thé", "beurre"],
    ["café", "riz", "pâtes"],
    ["œufs"],
]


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


def lancer(run, articles):
    sortie = run(fichiers={"courses.txt": "".join(article + "\n" for article in articles)})
    if not sortie.ok:
        assert "FileNotFoundError" not in sortie.erreurs, "Python ne trouve pas le fichier : vérifie son nom, exactement « courses.txt »."
        assert "I/O operation on closed file" not in sortie.erreurs, "Le fichier est déjà refermé quand tu le lis : décale la boucle pour qu'elle soit dans le bloc with."
        assert "UnicodeDecodeError" not in sortie.erreurs, 'Les accents sont mal lus : ajoute encoding="utf-8" dans open(...).'
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    return sortie


def test_ouvre_avec_with(code):
    arbre = lire(code)
    ouvertures = [
        element
        for noeud in ast.walk(arbre)
        if isinstance(noeud, ast.With)
        for element in noeud.items
        if isinstance(element.context_expr, ast.Call) and getattr(element.context_expr.func, "id", "") == "open"
    ]
    assert ouvertures, 'Ouvre le fichier avec with open("courses.txt", encoding="utf-8") as fichier: : il sera refermé tout seul.'


def test_articles(run):
    for articles in LISTES:
        sortie = lancer(run, articles)
        assert "Ã" not in sortie and "Å" not in sortie, f'Les accents sont mal lus : ajoute encoding="utf-8" dans open(...). {constat(sortie)}'
        lignes = sortie.splitlines()
        positions = []
        for article in articles:
            trouve = [i for i, ligne in enumerate(lignes) if article in ligne]
            assert trouve, f"Quand le fichier contient {', '.join(articles)}, le programme doit afficher « {article} ». Lis bien le fichier, sans recopier les articles. {constat(sortie)}"
            positions.append(trouve[0])
        assert positions == sorted(set(positions)), f"Affiche un article par ligne, dans l'ordre du fichier. {constat(sortie)}"
        entre = lignes[positions[0] : positions[-1] + 1]
        assert all(ligne.strip() for ligne in entre), "Il y a une ligne vide entre les articles : affiche ligne.strip() pour enlever le retour à la ligne invisible."


def test_nombre(run):
    for articles in LISTES:
        sortie = lancer(run, articles)
        lignes = [ligne for ligne in sortie.splitlines() if ligne.strip()]
        nombres = re.findall(r"\d+", lignes[-1]) if lignes else []
        assert str(len(articles)) in nombres, f"Quand le fichier contient {len(articles)} article{'s' if len(articles) > 1 else ''}, la dernière ligne doit afficher {len(articles)}. {constat(sortie)}"
