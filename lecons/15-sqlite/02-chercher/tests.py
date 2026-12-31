# `code` : le texte du programme de l'élève ; `run([...], avant="...")` : exécute d'abord les lignes
# de `avant`, puis le programme, dans un dossier neuf qui contient films.db (fournis par PyLand).
import ast

from pyland_plugin import simplifie

FILMS = {
    "Le Voyage de Chihiro": 2001,
    "Toy Story": 1995,
    "Vice-versa": 2015,
    "Le Roi lion": 1994,
    "Mon voisin Totoro": 1988,
    "Kirikou et la Sorcière": 1998,
}
AJOUTS = {"Coco": 2017, "Bambi": 1942}
# Deux films de plus, inconnus de l'élève : une liste recopiée dans le programme ne suffit pas.
AJOUTER = f"""
import sqlite3
connexion = sqlite3.connect("films.db")
connexion.executemany("INSERT INTO films VALUES (?, ?)", {list(AJOUTS.items())!r})
connexion.commit()
connexion.close()
"""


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


def lancer(run, annee):
    """Renvoie ce que le programme affiche, et les films attendus dans l'ordre."""
    sortie = run([str(annee)], avant=AJOUTER)
    if not sortie.ok:
        assert "syntax error" not in sortie.erreurs, "La phrase SQL contient une faute. Vérifie l'ordre des morceaux : SELECT, FROM, WHERE, ORDER BY."
        assert "Incorrect number of bindings" not in sortie.erreurs, "Il faut une valeur pour chaque « ? », dans une liste : [annee_minimum]."
        assert "unsupported type" not in sortie.erreurs, "La valeur du « ? » doit être dans une liste, même s'il n'y en a qu'une : [annee_minimum]."
        assert "closed database" not in sortie.erreurs, "La base est fermée trop tôt : interroge-la avant connexion.close()."
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond {annee}. Exécute-le et lis le message."
    tous = {**FILMS, **AJOUTS}
    return sortie, sorted((titre for titre in tous if tous[titre] >= annee), key=tous.get), tous


def test_phrase_sql(code):
    textes = " ".join(
        noeud.value for noeud in ast.walk(lire(code)) if isinstance(noeud, ast.Constant) and isinstance(noeud.value, str)
    )
    phrase = " ".join(textes.upper().split())
    assert "SELECT" in phrase, "Interroge la base avec une phrase SQL qui commence par SELECT."
    assert "WHERE" in phrase, "Laisse la base choisir les films : ajoute WHERE annee >= ? dans la phrase SQL."
    assert "ORDER BY" in phrase, "Laisse la base ranger les films : termine la phrase SQL par ORDER BY annee."


def test_bons_films(run):
    for annee in (2000, 1995, 1900):
        sortie, attendus, tous = lancer(run, annee)
        for titre in tous:
            lignes = [ligne for ligne in sortie.splitlines() if titre in ligne]
            if titre not in attendus:
                assert not lignes, f"Avec la réponse {annee}, « {titre} » ({tous[titre]}) ne doit pas être affiché. {constat(sortie)}"
                continue
            assert lignes, f"Avec la réponse {annee}, le programme doit afficher « {titre} » ({tous[titre]}), qui est dans la base. {constat(sortie)}"
            assert str(tous[titre]) in lignes[0], f"Affiche l'année à côté du titre, sur la même ligne : {titre} : {tous[titre]}. {constat(sortie)}"
        assert "aucun film" not in simplifie(sortie), f"Avec la réponse {annee}, il y a des films : le programme ne doit pas afficher « Aucun film ». {constat(sortie)}"


def test_ordre(run):
    sortie, attendus, _ = lancer(run, 1900)
    positions = {titre: sortie.find(titre) for titre in attendus}
    assert min(positions.values()) >= 0, f"Avec la réponse 1900, tous les films de la base doivent être affichés. {constat(sortie)}"
    assert sorted(attendus, key=positions.get) == attendus, f"Range les films du plus ancien au plus récent, avec ORDER BY annee. {constat(sortie)}"


def test_aucun_film(run):
    sortie, _, tous = lancer(run, 2030)
    assert "aucun film" in simplifie(sortie), f"Avec la réponse 2030, aucun film ne convient : le programme doit afficher « Aucun film ». {constat(sortie)}"
    assert not any(titre in sortie for titre in tous), f"Avec la réponse 2030, aucun titre ne doit être affiché. {constat(sortie)}"
