# `fenetre(actions)` : exécute le programme sans montrer sa fenêtre, y fait les actions, puis rend
# ce que la fenêtre contient (fourni par PyLand).
from pyland_plugin import presque, simplifie


def test_ouvre(fenetre):
    assert not fenetre().fermee, "Ta fenêtre se ferme toute seule : enlève la ligne qui la ferme."


def test_titre(fenetre):
    titre = fenetre().titre
    assert titre != "tk", "Ta fenêtre n'a pas encore de titre : ajoute fenetre.title(\"Bienvenue\") avant mainloop()."
    assert not presque([titre], "Bienvenue"), presque([titre], "Bienvenue")
    assert simplifie(titre) == "bienvenue", f"Le titre de la fenêtre doit être « Bienvenue ». Pour l'instant, c'est « {titre} »."


def test_taille(code, fenetre):
    taille = fenetre().taille
    assert "geometry(" in code.replace(" ", ""), "Choisis la taille de la fenêtre : fenetre.geometry(\"300x150\")."
    assert taille != "150x300", "La largeur et la hauteur sont inversées : on donne d'abord la largeur, \"300x150\"."
    assert taille == "300x150", f"La fenêtre doit mesurer \"300x150\". Pour l'instant, elle mesure \"{taille}\"."


def chercher(f, texte):
    trouves = [e for e in f.elements if simplifie(e.texte) == simplifie(texte)]
    assert trouves or not presque(f.textes, texte), presque(f.textes, texte)
    assert trouves, f"Je ne trouve pas le texte « {texte} » dans ta fenêtre. Crée-le avec tk.Label(fenetre, text=\"{texte}\")."
    places = [e for e in trouves if e.place]
    assert places, f"Le texte « {texte} » est créé, mais pas placé : il manque sa ligne grid."
    return places[0]


def test_textes(fenetre):
    f = fenetre()
    bonjour = chercher(f, "Bonjour !")
    message = chercher(f, "Ma première fenêtre")
    if bonjour.ligne is not None and message.ligne is not None:
        assert (bonjour.ligne, bonjour.colonne) != (message.ligne, message.colonne), "Les deux textes sont dans la même case, l'un sur l'autre : place le second avec row=1."
        assert bonjour.ligne < message.ligne, "« Ma première fenêtre » doit être sous « Bonjour ! » : donne-lui un numéro de ligne (row) plus grand."
