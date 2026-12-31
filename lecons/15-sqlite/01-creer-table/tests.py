# `code` : le texte du programme de l'élève ; `run([...], avant="...")` : exécute d'abord les lignes
# de `avant`, puis le programme, dans un dossier neuf ; `sortie.dossier` : ce dossier (fournis par
# PyLand).
import ast
import os
import sqlite3

TOTORO = ("Mon voisin Totoro", 1988)
CHIENS = ("L'Île aux chiens", 2018)


def lire(code):
    try:
        ast.parse(code)
    except SyntaxError:
        code = None
    assert code is not None, "Ton programme contient une erreur : exécute-le pour la voir."


def ajouter(run, film, base=None):
    """Lance le programme pour un film, avec une base déjà remplie si `base` est donnée."""
    avant = f"import shutil\nshutil.copy({base!r}, 'films.db')" if base else None
    sortie = run([film[0], str(film[1])], avant=avant)
    if not sortie.ok:
        assert "already exists" not in sortie.erreurs, "À la deuxième exécution, la table existe déjà : écris CREATE TABLE IF NOT EXISTS."
        assert "no such table" not in sortie.erreurs, "La table films n'existe pas encore quand tu ajoutes le film : crée-la d'abord."
        assert "Incorrect number of bindings" not in sortie.erreurs, "Il faut autant de valeurs que de « ? » : deux « ? », puis la liste [titre, annee]."
        assert "closed database" not in sortie.erreurs, "La base est fermée trop tôt : connexion.close() doit être la dernière ligne qui s'en sert."
        assert "'" not in film[0] or "sqlite3.OperationalError" not in sortie.erreurs, f"Le titre « {film[0]} » casse la phrase SQL à cause de son apostrophe. Écris des « ? » dans la phrase, et donne les valeurs dans une liste : [titre, annee]."
    assert sortie.ok, "Ton programme s'arrête sur une erreur. Exécute-le et lis le message."
    chemin = os.path.join(sortie.dossier, "films.db")
    noms = ", ".join(sorted(os.listdir(sortie.dossier))) or "aucun"
    assert os.path.exists(chemin), f"Le programme doit utiliser la base « films.db ». Fichiers trouvés à la fin : {noms}."
    return chemin


def interroger(chemin, phrase):
    connexion = sqlite3.connect(chemin)
    try:
        return connexion.execute(phrase).fetchall()
    finally:
        connexion.close()


def films(chemin):
    colonnes = [ligne[1].lower() for ligne in interroger(chemin, "PRAGMA table_info(films)")]
    assert colonnes, "La base ne contient pas de table « films » : crée-la avec CREATE TABLE IF NOT EXISTS films (...)."
    assert sorted(colonnes) == ["annee", "titre"], f"La table films doit avoir deux colonnes, titre et annee. Elle a : {', '.join(colonnes)}."
    return interroger(chemin, "SELECT titre, annee FROM films")


def montre(lignes):
    return ", ".join(f"{titre} ({annee})" for titre, annee in lignes)


def verifie_un_film(run, film):
    lignes = films(ajouter(run, film))
    assert lignes, "La table films est vide à la fin. As-tu ajouté le film avec INSERT INTO, puis enregistré avec connexion.commit() (avec les parenthèses) ?"
    assert lignes == [film], f"La table doit contenir une seule ligne, {montre([film])}. Elle contient : {montre(lignes)}."


def test_table(code, run):
    lire(code)
    films(ajouter(run, TOTORO))


def test_film_enregistre(run):
    verifie_un_film(run, TOTORO)


def test_apostrophe(run):
    verifie_un_film(run, CHIENS)


def test_garde_les_films(run):
    lignes = films(ajouter(run, CHIENS, ajouter(run, TOTORO)))
    assert sorted(lignes) == sorted([TOTORO, CHIENS]), f"Après deux exécutions, la table doit contenir les deux films. Elle contient : {montre(lignes) or 'rien'}."
