# `code` : le texte du programme de l'élève ; `run([...], ajout="...")` : lance le programme dans un
# dossier neuf, puis ces lignes, et renvoie ce qu'il a affiché ; `sortie.dossier` : ce dossier
# (fournis par PyLand).
import ast
import os
import sqlite3

SCORES = [("Léa", 12), ("Tom", 30), ("Zoé", 7), ("L'as", 25)]

# Une autre base, en mémoire, pour essayer les fonctions sans dépendre du reste du programme.
PREPARER = """
import sqlite3 as _sqlite3
_base = _sqlite3.connect(":memory:")
_base.execute("CREATE TABLE scores (nom TEXT, points INTEGER)")
"""
REMPLIR = f"_base.executemany('INSERT INTO scores VALUES (?, ?)', {SCORES!r})\n"


def lire(code):
    try:
        ast.parse(code)
    except SyntaxError:
        code = None
    assert code is not None, "Ton programme contient une erreur : exécute-le pour la voir."


def essayer(run, ajout=""):
    """Lance le programme (Max, 5 points), puis les lignes de `ajout`."""
    sortie = run(["Max", "5"], ajout=PREPARER + ajout if ajout else None)
    if not sortie.ok:
        for nom in ("ajouter", "classement", "record"):
            assert f"name '{nom}' is not defined" not in sortie.erreurs, f"La fonction {nom} a disparu : garde son nom exact."
        assert "closed database" not in sortie.erreurs, "Une fonction utilise une base déjà fermée. Sers-toi du paramètre connexion, et laisse connexion.close() à la fin du programme."
        assert "'NoneType' object is not subscriptable" not in sortie.erreurs, "Quand la table est vide, fetchone() donne None : vérifie if ligne is None: avant d'écrire ligne[0]."
        assert "'NoneType' object is not iterable" not in sortie.erreurs, "classement ne renvoie rien : termine-la par return, avec la liste donnée par fetchall()."
        assert "Incorrect number of bindings" not in sortie.erreurs, "Il faut autant de valeurs que de « ? » : [nom, points]."
        assert "positional argument" not in sortie.erreurs, "Garde les paramètres de départ : ajouter(connexion, nom, points), classement(connexion) et record(connexion)."
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    return sortie


def valeur(sortie):
    """La valeur affichée par la dernière ligne de `ajout`."""
    texte = sortie.rsplit("@@", 1)[1].strip()
    try:
        return ast.literal_eval(texte)
    except (ValueError, SyntaxError):
        return texte


def montre(lignes):
    return ", ".join(" ".join(str(valeur) for valeur in ligne) for ligne in lignes) or "rien"


def test_ajouter(code, run):
    lire(code)
    sortie = essayer(run)
    connexion = sqlite3.connect(os.path.join(sortie.dossier, "scores.db"))
    try:
        lignes = connexion.execute("SELECT nom, points FROM scores").fetchall()
    finally:
        connexion.close()
    assert lignes, "Après ajouter(connexion, \"Max\", 5), la table scores est vide. Écris l'INSERT INTO, puis connexion.commit() pour enregistrer."
    assert lignes == [("Max", 5)], f"Après ajouter(connexion, \"Max\", 5), la table doit contenir : Max 5. Elle contient : {montre(lignes)}."

    ajout = "".join(f"ajouter(_base, {nom!r}, {points})\n" for nom, points in SCORES)
    lignes = valeur(essayer(run, ajout + "print('@@', _base.execute('SELECT nom, points FROM scores').fetchall())"))
    assert lignes == SCORES, f"Avec une autre base, ajouter doit ranger les scores dans celle qu'elle reçoit (le paramètre connexion). Résultat : {montre(lignes)}."


def test_classement(run):
    lignes = valeur(essayer(run, REMPLIR + "_r = classement(_base)\nprint('@@', None if _r is None else [tuple(_l) for _l in _r])"))
    assert lignes is not None, "classement ne renvoie rien : termine-la par return, avec la liste donnée par fetchall()."
    attendu = sorted(SCORES, key=lambda score: -score[1])
    assert lignes, "classement renvoie une liste vide, alors que la table contient des scores : cherche-les avec SELECT nom, points FROM scores."
    assert sorted(lignes, key=str) == sorted(attendu, key=str), f"classement doit renvoyer le nom et les points de tous les scores : {montre(attendu)}. Elle renvoie : {montre(lignes)}."
    assert lignes == attendu, f"Range du meilleur score au moins bon, avec ORDER BY points DESC. classement renvoie : {montre(lignes)}."


def test_record(run):
    resultat = valeur(essayer(run, REMPLIR + "print('@@', repr(record(_base)))"))
    assert resultat is not None, "record ne renvoie rien : termine-la par return."
    assert resultat != (30,), "record renvoie toute la ligne. Prends sa première valeur : ligne[0]."
    assert resultat == 30, f"Avec les scores {montre(SCORES)}, record doit renvoyer 30. Elle renvoie : {resultat}."
    vide = valeur(essayer(run, "print('@@', repr(record(_base)))"))
    assert vide == 0, f"Quand la table est vide, record doit renvoyer 0. Elle renvoie : {vide}."
