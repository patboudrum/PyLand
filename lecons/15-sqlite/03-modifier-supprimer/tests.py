# `code` : le texte du programme de l'élève ; `run([...])` : lance le programme dans un dossier neuf
# qui contient stock.db ; `sortie.dossier` : ce dossier (fournis par PyLand).
import ast
import os
import re
import sqlite3

STOCK = {"pommes": 5, "kiwis": 1, "poires": 3, "melons": 1}


def lire(code):
    try:
        ast.parse(code)
    except SyntaxError:
        code = None
    assert code is not None, "Ton programme contient une erreur : exécute-le pour la voir."


def vendre(run, article):
    """Lance le programme ; renvoie sa sortie et le stock enregistré dans la base."""
    sortie = run([article])
    if not sortie.ok:
        assert "syntax error" not in sortie.erreurs, "Une phrase SQL contient une faute. Modèles : UPDATE stock SET ... WHERE ... et DELETE FROM stock WHERE ..."
        assert "Incorrect number of bindings" not in sortie.erreurs and "unsupported type" not in sortie.erreurs, "Il faut une valeur pour chaque « ? », dans une liste : [article]."
        assert "closed database" not in sortie.erreurs, "La base est fermée trop tôt : connexion.close() doit être la dernière ligne qui s'en sert."
    assert sortie.ok, f"Ton programme s'arrête sur une erreur quand on répond « {article} ». Exécute-le et lis le message."
    connexion = sqlite3.connect(os.path.join(sortie.dossier, "stock.db"))
    try:
        stock = dict(connexion.execute("SELECT nom, quantite FROM stock"))
    finally:
        connexion.close()
    return sortie, stock


def montre(stock):
    return ", ".join(f"{nom} {quantite}" for nom, quantite in stock.items()) or "rien"


def test_vente(code, run):
    lire(code)
    for article in ("pommes", "poires"):
        _, stock = vendre(run, article)
        assert stock != STOCK, "Après la vente, la base n'a pas changé. As-tu écrit UPDATE stock SET quantite = quantite - 1 WHERE nom = ?, puis connexion.commit() ?"
        assert stock, "La table stock est vide : DELETE sans WHERE efface toutes les lignes."
        attendu = {**STOCK, article: STOCK[article] - 1}
        assert "kiwis" in stock and stock.get("melons") == 1, f"Seule la quantité de l'article vendu doit changer : vérifie le WHERE nom = ? de ton UPDATE. Quand on vend « {article} », il reste : {montre(stock)}."
        assert stock == attendu, f"Quand on vend « {article} », la base doit contenir : {montre(attendu)}. Elle contient : {montre(stock)}."

    _, stock = vendre(run, "bananes")
    assert stock == STOCK, f"« bananes » n'est pas dans le stock : rien ne doit changer. La base contient : {montre(stock)}."


def test_article_epuise(run):
    for article in ("kiwis", "melons"):
        _, stock = vendre(run, article)
        assert stock.get(article) != 0, f"Il n'y a plus de {article} : supprime la ligne avec DELETE FROM stock WHERE quantite = 0, après l'UPDATE et avant connexion.commit()."
        attendu = {nom: quantite for nom, quantite in STOCK.items() if nom != article}
        assert stock == attendu, f"Quand on vend le dernier article « {article} », la base doit contenir : {montre(attendu)}. Elle contient : {montre(stock)}."


def test_affiche_le_stock(run):
    for article in ("pommes", "kiwis"):
        sortie, _ = vendre(run, article)
        attendu = {**STOCK, article: STOCK[article] - 1}
        affiche = f"Il affiche : « {sortie.strip()[:160]} »." if sortie.strip() else "Il n'affiche rien pour l'instant."
        for nom, quantite in attendu.items():
            lignes = [ligne for ligne in sortie.splitlines() if nom in ligne]
            if quantite == 0:
                assert not lignes, f"Quand on vend le dernier article « {nom} », il ne doit plus être affiché : affiche le stock après la suppression. {affiche}"
                continue
            assert lignes, f"Le programme doit afficher tout le stock, dont « {nom} ». {affiche}"
            assert str(quantite) in re.findall(r"\d+", lignes[-1]), f"Quand on vend « {article} », il reste {quantite} {nom} : affiche le nom et la quantité sur la même ligne, après l'UPDATE. {affiche}"
